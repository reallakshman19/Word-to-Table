const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});
 try {
  const page=await browser.newPage({acceptDownloads:true}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()), base='/Word-to-Table/';
   if(u.hostname!=='localhost'||!u.pathname.startsWith(base))return r.abort();
   const rel=decodeURIComponent(u.pathname.slice(base.length))||'index.html', f=path.resolve(root,rel);
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});
   return r.fulfill({path:f});
  });
  // Previously supplied nominal pairs can still prefill optional instrument drafts.
  await page.addInitScript(()=>localStorage.setItem('caps-nominal-reference-pairs/v1',JSON.stringify({
    label:'Existing instrument reference',
    csv:'Bolt length (mm),Bolt length (in)\n120,4 3/4\n'
  })));
  await page.goto('http://localhost/Word-to-Table/');
  await page.getByRole('button',{name:'Docx to CAPS conversion'}).click();
  await page.getByRole('button',{name:'MESC-first (parallel)'}).click();
  assert.match(await page.locator('#mesc-first-status').innerText(),/Load and convert Word/);
  await page.getByRole('button',{name:'1. DOCX → HTML',exact:true}).click();
  await page.locator('#fileInput').setInputFiles('R5.docx');
  await page.locator('#family-convert').click();
  await page.waitForFunction(()=>!document.querySelector('#family-next').disabled,null,{timeout:90000});
  await page.locator('#family-next').click();
  assert.equal(await page.locator('#family-mesc').isVisible(),true);
  assert.equal(await page.locator('[data-family-page=caps]').isVisible(),false);
  const mescPrecision=page.locator('#mesc-first-precision');
  assert.equal(await mescPrecision.inputValue(),'');
  assert.equal(await mescPrecision.getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#mesc-first-export').isDisabled(),true);
  const preview=page.getByRole('button',{name:'Table preview',exact:true});
  const modal=page.getByRole('dialog');
  assert.ok(await preview.isDisabled());
  await mescPrecision.selectOption('4');
  assert.equal(await mescPrecision.getAttribute('aria-invalid'),'false');
  assert.match(await page.locator('#mesc-precision-status').innerText(),/Word: .* mm → CAPS: .* in/);
  const pipe=page.locator('#mesc-first-results').getByRole('row').filter({hasText:'7430030181'});
  await pipe.first().waitFor();
  assert.equal(await pipe.count(),1);
  assert.equal(await pipe.getByRole('cell').nth(1).innerText(),'15');
  assert.match(await pipe.getByRole('cell').nth(6).innerText(),/Table 15 \/ row 2 \/ col 3/);
  const [audit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const a=JSON.parse(fs.readFileSync(await audit.path(),'utf8'));
  assert.equal(a.family,'pipe'); assert.equal(a.rows.length,13);
  assert.equal(a.rows.some(x=>x.at.dn===20),false);
  assert.equal(a.rows.find(x=>x.mesc==='7430030181').cells?.[16],'80');
  const sourceFact=a.rows.find(x=>x.mesc==='7430030181').evidence.mesc;
  assert.match(await page.locator('#mesc-first-status').innerText(),/Search filters this source list only/);
  const sourceButton=pipe.getByRole('button',{name:'Open source',exact:true});
  const sourceDialog=page.getByRole('dialog',{name:'Word source preview'});
  const stateBefore=await page.locator('#mesc-first-status').innerText();
  await sourceButton.click();
  assert.equal(await sourceDialog.isVisible(),true);
  assert.equal(await page.locator('#family-mesc').isVisible(),true);
  const highlight=sourceDialog.locator('[data-source-highlight]');
  assert.equal(await highlight.count(),1);
  assert.equal(await highlight.getAttribute('data-source-highlight'),sourceFact.id);
  const raw=await page.evaluate(id=>{
    const d=new DOMParser().parseFromString(WordPreservationUI.get().converted.html,'text/html');
    const e=[...d.querySelectorAll('[data-source-id]')].find(e=>e.dataset.sourceId===id);
    return {cell:(e.closest('td')??e).textContent,rows:e.closest('table').rows.length};
  },sourceFact.id);
  assert.equal(await highlight.textContent(),raw.cell);
  assert.ok(raw.rows>1);
  assert.equal(await sourceDialog.locator('.word-source-content table').first().evaluate(e=>e.rows.length),raw.rows);
  await page.keyboard.press('Escape');await sourceDialog.waitFor({state:'detached'});
  assert.equal(await page.locator('#mesc-first-status').innerText(),stateBefore);
  assert.ok(await sourceButton.evaluate(e=>document.activeElement===e));
  await sourceButton.click();
  await sourceDialog.getByRole('button',{name:'Technical audit details'}).click();
  await sourceDialog.waitFor({state:'detached'});
  assert.equal(await page.locator('#family-source').isVisible(),true);
  assert.ok((await page.locator('#word-preserve-search').inputValue()).includes('/tbl['));
  await page.locator('#family-next').click();
  assert.equal(await page.locator('#family-mesc').isVisible(),true);
  assert.equal(await page.locator('#mesc-first-status').innerText(),stateBefore);

  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-export').click()]);
  const csv=fs.readFileSync(await download.path(),'utf8');
  await page.locator('#mesc-first-query').fill('no matching MESC');
  await preview.click();
  assert.ok(await modal.isVisible());
  const matrix=await modal.locator('tr').evaluateAll(rows=>rows.map(row=>Array.from(row.cells,c=>c.textContent)));
  // Record values from the actual downloaded fixture, including quoted fields and blank cells.
  const parse=line=>Array.from(line.matchAll(/(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g)).slice(0,30)
    .map(m=>m[1]!==undefined?m[1].replace(/""/g,'"'):m[2]);
  assert.deepEqual(matrix,csv.replace(/^\uFEFF/,'').trimEnd().split('\r\n').map(parse));
  await page.keyboard.press('Escape');
  assert.ok(!await modal.isVisible());
  assert.ok(await preview.evaluate(b=>b===document.activeElement));
  await page.locator('#mesc-first-query').fill('');
  assert.match(csv,/7430030181/);assert.match(download.suggestedFilename(),/MESC-first.*\.csv$/);

  // A same-class workbook is an observer, not an export input. Only its field
  // differences are counted; its revision never changes the generated CSV.
  const candidate=matrix[1];
  async function benchmark(revision,change){
   const xlsx=await page.evaluate(async ({columns,candidate,revision,change})=>{
    const z=new JSZip(), cellRef=i=>i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i);
    const xml=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const row=candidate.slice();row[5]=revision;if(change)row[16]='999';
    z.file('xl/workbook.xml','<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet r:id="rId1"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
    z.file('xl/worksheets/sheet1.xml','<worksheet><sheetData>'+[columns,row].map((r,y)=>'<row r="'+(y+1)+'">'+r.map((v,i)=>'<c r="'+cellRef(i)+(y+1)+'" t="inlineStr"><is><t>'+xml(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>');
    return z.generateAsync({type:'base64'});
   },{columns:matrix[0],candidate,revision,change});
   const name='benchmark-'+revision+(change?'-changed':'')+'.xlsx';
   await page.getByLabel('MESC CAPS benchmark workbook').setInputFiles({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(xlsx,'base64')});
   await page.getByText(name+' · comparison only',{exact:true}).waitFor();
   const section=page.locator('#mesc-first-results details').filter({has:page.getByText('Compare CAPS benchmark (read-only)',{exact:true})});
   assert.match(await section.innerText(),new RegExp('1 matched row identities.*'+(change?1:0)+' conflicts'));
   if(revision!==candidate[5])assert.match(await section.innerText(),/ignored for field comparison/);
   const [f]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-export').click()]);
   assert.equal(fs.readFileSync(await f.path(),'utf8'),csv);
  }
  await benchmark(candidate[5],false);
  await benchmark('ZZ',false);
  await benchmark('ZZ',true);
  await page.getByRole('button',{name:'Clear benchmark',exact:true}).click();
  await page.locator('[data-mesc-family=reducing]').click();
  assert.match(await page.locator('#mesc-first-results').innerText(),/Run DN[\s\S]*Branch DN/);
  const [reducingAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const reducing=JSON.parse(fs.readFileSync(await reducingAudit.path(),'utf8'));
  const pair=reducing.rows.find(r=>r.mesc==='7630662351');
  assert.deepEqual([pair.at.dn,pair.at.branchDn],[80,50]);
  const runRanges=reducing.rows.filter(r=>r.mesc==='7680310381'&&r.runRange);
  assert.ok(runRanges.length>0&&runRanges.every(r=>r.expandedRun&&r.evidence.size?.id&&r.at.dn>=80&&r.at.dn<=200));
  assert.deepEqual(runRanges[0].runRange,[80,200]);assert.ok(runRanges.some(r=>r.status==='ready'));
  await page.locator('[data-mesc-family=standard]').click();
  await page.locator('#mesc-first-query').fill('8138662741');
  const [boltAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const bolts=JSON.parse(fs.readFileSync(await boltAudit.path(),'utf8'));
  const uses=bolts.rows.filter(r=>r.mesc==='8138662741'&&r.at.dn===50);
  assert.ok(uses.length>=3);
  assert.equal(new Set(uses.map(r=>r.variant)).size,uses.length);
  const instrument=bolts.rows.filter(r=>r.kind==='instrument-bolt'&&r.mesc==='8138662761');
  assert.deepEqual(instrument.map(r=>r.at.table),[39,40]);
  assert.ok(instrument.every(r=>r.status==='held'));
  await page.locator('#mesc-bolt-special-tools > summary').click();
  assert.equal(await page.locator('#mesc-nominal-master').count(),0);
  assert.equal(await page.locator('[data-bolt-mapping-table] input[type=file]').count(),0);
  const instrumentMaster=page.locator('#mesc-instrument-master');
  await instrumentMaster.locator(':scope > details > summary').click();
  const instrumentDraft=instrumentMaster.locator('[data-word-master-draft=instrument]');
  await instrumentDraft.locator(':scope > summary').click();
  const first=instrumentDraft.locator('[data-draft-row="1"]');
  await first.getByText(/MESC 8138662761/).waitFor();
  const nominal=instrumentDraft.getByLabel('Nominal length in (Y) row 1',{exact:true});
  assert.equal(await nominal.inputValue(),'4\u00be');
  assert.equal(await instrumentDraft.getByLabel('Use as row 1',{exact:true}).inputValue(),'reference-only');
  await nominal.fill('4 1/2');
  assert.match(await first.innerText(),/Edited by operator/);
  assert.equal(await first.locator('input[data-draft-reference]').inputValue(),'');
  assert.equal(await instrumentDraft.getByRole('button',{name:'Apply reviewed rows to this Word file'}).isEnabled(),false);
  await page.locator('[data-mesc-family=thermowell]').click();
  assert.match(await page.locator('#mesc-first-results').innerText(),/Stem length \(mm\)/);
  const [thermoDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const thermo=JSON.parse(fs.readFileSync(await thermoDownload.path(),'utf8'));
  assert.equal(thermo.rows.length,6);
  assert.equal(thermo.rows.find(r=>r.mesc==='7683378211').lengthMm,230);
  assert.equal(thermo.rows.find(r=>r.mesc==='7683378231').status,'ready');
  assert.equal(thermo.rows.find(r=>r.mesc==='7683378231').cells[6],'TWND');
  assert.equal(thermo.rows.find(r=>r.mesc==='7683378231').fields.find(f=>f.index===6).review.authority,'automatic-exact-source-rule/v1');
  await page.setViewportSize({width:390,height:844});
  await preview.click();
  const readyThermo=thermo.rows.filter(r=>r.status==='ready');
  assert.ok(readyThermo.length>0);
  assert.equal(await modal.locator('tbody tr').count(),readyThermo.length);
  assert.match(await modal.innerText(),/7683378231/);
  const layout=await modal.locator('#mesc-table-scroll').evaluate(e=>({
    body:e.clientWidth, table:e.scrollWidth, dialog:e.closest('dialog').getBoundingClientRect().width,
    viewport:document.documentElement.clientWidth
  }));
  assert.ok(layout.dialog<=layout.viewport&&layout.table>layout.body);
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  await page.setViewportSize({width:1280,height:900});

  await page.locator('[data-mesc-family=lap]').click();
  const [lapDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const lap=JSON.parse(fs.readFileSync(await lapDownload.path(),'utf8'));
  const sharedLap=lap.rows.filter(r=>r.mesc==='7662202181');
  assert.deepEqual(sharedLap.map(r=>r.at.table),[39,40]);
  assert.ok(sharedLap.every(r=>r.status==='held'));
  assert.equal(await page.locator('#mesc-first-export').isDisabled(),true);
  await page.locator('[data-mesc-family=all]').click();
  assert.equal(await page.locator('#mesc-first-export').isDisabled(),true);
  await page.getByRole('button',{name:'Review all families',exact:true}).click();
  await preview.click();
  assert.equal(await modal.locator('tbody tr').count(),50);
  assert.match(await modal.getByRole('status').innerText(),/Rows 1.50 of /);
  await modal.getByRole('button',{name:'Next',exact:true}).click();
  assert.match(await modal.getByRole('status').innerText(),/Rows 51.100 of /);
  assert.match(await modal.locator('#mesc-table-note').innerText(),/Partial export/);
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  const [preflight]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const checked=JSON.parse(fs.readFileSync(await preflight.path(),'utf8'));
  assert.equal(checked.schema,'caps-mesc-first-batch/v1');
  assert.equal(checked.inputs.selections.reducing.mescExpandRanges,true,'Consolidated default expansion must be on');
  assert.equal(checked.download,null);
  assert.equal(checked.inputs.exportPolicy.nominalMaster,null);
  assert.equal(checked.families.length,10);
  assert.ok(checked.totals.ready>200&&checked.totals.held>0);
  assert.equal(checked.csvRecords.length,checked.totals.ready+checked.totals.incomplete);
  assert.equal(checked.totals.incomplete,120); // actual R5 physical boltsets omitted by the old blank-H gate
  const unfinished=checked.families.flatMap(f=>f.rows).filter(r=>r.status==='incomplete');
  assert.equal(unfinished.length,120);
  for(const row of unfinished){
   assert.equal(row.kind,'bolt');assert.equal(row.cells.length,30);assert.equal(row.cells[7],null);
   assert.equal(row.cells[20],row.at.dn);assert.equal(String(row.cells[26]),row.mesc);
   assert.equal(Number(row.cells[23]),Number(row.lengthMm));assert.equal(Number(row.cells[25]),Number(row.count));
   assert.equal(row.cells[10],row.variant);assert.equal(row.fields.find(f=>f.index===7).basis,'unresolved');
  }
  assert.ok(checked.csvRecords.some(r=>r.family==='pipe'&&r.mesc==='7430030181'));
  assert.equal(checked.csvRecords.some(r=>r.mesc==='7683378231'),true);
  for(const family of checked.families)for(const row of family.rows)
   if(!['ready','incomplete'].includes(row.status))assert.equal(row.csvRecord,undefined);
  const [combinedCsv]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-export').click()]);
  const combined=fs.readFileSync(await combinedCsv.path());
  assert.match(combinedCsv.suggestedFilename(),/consolidated-MESC-first-incomplete\.csv$/);
  assert.match(combined.toString('utf8'),/7430030181/);
  const [finalAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const done=JSON.parse(fs.readFileSync(await finalAudit.path(),'utf8'));
  assert.equal(done.download.rows,done.csvRecords.length);
  assert.equal(done.download.sha256,require('node:crypto').createHash('sha256').update(combined).digest('hex'));
  assert.deepEqual(done.csvRecords,checked.csvRecords);
  await page.locator('[data-mesc-family=reducing]').click();
  const rangeToggle=page.locator('#mesc-first-range');
  assert.equal(await rangeToggle.isChecked(),true,'Fresh MESC-first default expansion must be on');
  const [defaultRangeAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const defaultRange=JSON.parse(fs.readFileSync(await defaultRangeAudit.path(),'utf8'));
  assert.equal(defaultRange.inputs.selection.mescExpandRanges,true);
  await page.getByRole('button',{name:'Undo expansion',exact:true}).click();
  assert.equal(await rangeToggle.isChecked(),false);
  const [offAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const offRange=JSON.parse(fs.readFileSync(await offAudit.path(),'utf8')).rows.find(r=>r.mesc==='7680310381');
  assert.deepEqual(offRange.runRange,[80,200]);assert.equal(offRange.status,'held');assert.equal(offRange.rangePending,true);
  const expand=page.getByRole('button',{name:/^Expand [1-9][0-9]* Word ranges?$/});
  const msg=await expand.textContent();
  const count=Number(msg.match(/\d+/)[0]);
  await page.getByText('View '+count+' Word '+(count===1?'range':'ranges'),{exact:true}).click();
  const disclosure=page.locator('#mesc-first-results > details').filter({has:page.getByText(/^View \d+ Word ranges?$/)});
  assert.equal(await disclosure.locator('tbody tr').count(),count);
  await expand.click();
  assert.equal(await rangeToggle.isChecked(),true);
  const [optAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const opt=JSON.parse(fs.readFileSync(await optAudit.path(),'utf8'));
  assert.equal(opt.inputs.selection.mescExpandRanges,true);
  assert.deepEqual(opt.rows,defaultRange.rows,'Re-enabling exact ranges restores fresh default rows');
  const expanded=opt.rows.filter(r=>r.expandedRun);
  assert.ok(expanded.length>0);
  assert.ok(expanded.every(r=>r.evidence.size?.id&&r.runRange[0]<=r.at.dn&&r.at.dn<=r.runRange[1]));
  const ready=expanded.filter(r=>r.status==='ready'),held=expanded.filter(r=>r.status==='held');
  assert.deepEqual([ready.length,held.length],[23,8]);
  assert.match(await page.locator('#mesc-range-action').innerText(),new RegExp(ready.length+' ready .* '+held.length+' held run/branch rows'));
  await page.getByText(/^View \d+ Word ranges?$/).click();
  assert.equal(await disclosure.getByRole('columnheader',{name:'Ready run DNs',exact:true}).count(),1);
  assert.equal(await disclosure.getByRole('columnheader',{name:'Held run DNs',exact:true}).count(),1);
  const summary=await disclosure.locator('tbody tr').evaluateAll(rows=>rows.map(r=>[
    r.cells[0].textContent.match(/\d{10}/)?.[0],r.cells[1].textContent,
    r.cells[3].textContent.match(/\d+/g)?.map(Number)??[],r.cells[4].textContent.match(/\d+/g)?.map(Number)??[],
    r.cells[5].textContent.match(/Table (\d+) \/ row (\d+) \/ col (\d+)/)?.slice(1).map(Number)]));
  for(const [mesc,branch,readyDn,heldDn,physical] of summary){
    assert.ok(physical,'range disclosure must identify its exact physical Word cell');
    const sizes=(group)=>group.filter(r=>r.at.table===physical[0]&&r.at.row===physical[1]&&r.at.column===physical[2]&&r.mesc===mesc&&String(r.at.branchDn)===branch).map(r=>r.at.dn).sort((a,b)=>a-b);
    assert.deepEqual(readyDn.sort((a,b)=>a-b),sizes(ready));
    assert.deepEqual(heldDn.sort((a,b)=>a-b),sizes(held));
  }
  await page.getByRole('button',{name:'Undo expansion',exact:true}).click();
  assert.equal(await expand.textContent(),msg);
  assert.equal(await rangeToggle.isChecked(),false);
  assert.equal(await page.locator('[data-family-page=caps]').isVisible(),false);
  await page.locator('#family-advanced summary').click();
  await page.getByRole('button',{name:'Classic HTML → CAPS',exact:true}).click();
  await page.getByRole('button',{name:'Continue to Pipe mapping',exact:true}).click();
  assert.equal(await page.locator('#family-precision').inputValue(),'4');
  assert.equal(await page.getByRole('button',{name:'Run classic batch'}).isVisible(),true);
  await page.getByRole('button',{name:/1\. DOCX.*HTML/}).click();
  // The browser may suppress change for the identical file. Explicitly clear first.
  await page.locator('#fileInput').setInputFiles([]);
  await page.locator('#fileInput').setInputFiles('R5.docx');
  await page.locator('#family-convert').click();
  await page.locator('#family-next').click({timeout:90000});
  await page.locator('[data-mesc-family=standard]').click();
  assert.equal(await rangeToggle.isChecked(),true,'New Word file restores the default');
  assert.equal(await page.locator('#mesc-nominal-master').count(),0);
  assert.equal(await page.locator('[data-bolt-mapping-table]').isVisible(),true);

  await page.locator('#mesc-first-precision').selectOption('4');
  await page.locator('[data-mesc-family=valves]').click();
  async function valveCsv(){
   const [f]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-export').click()]);
   return fs.readFileSync(await f.path(),'utf8');
  }
  const valveBaseline=await valveCsv();
  const valveReview=page.getByRole('dialog',{name:'Review valve identifiers'});
  const valveStart=page.getByRole('button',{name:'Review valve identifiers',exact:true});
  await valveStart.click();
  assert.equal(await valveReview.locator('input[type=checkbox]').count(),9);
  const firstAlpha=valveReview.getByRole('checkbox',{name:'Include 77PSET B059 DN 50'});
  assert.equal(await valveReview.locator('[data-valve-identifier-row]').count(),9);
  assert.equal(await valveReview.getByRole('columnheader',{name:'CAPS MESC'}).count(),1);
  assert.equal(await firstAlpha.isChecked(),false);
  await valveReview.getByRole('button',{name:'Include all',exact:true}).click();
  assert(await firstAlpha.isChecked());
  assert.equal(await valveReview.locator('input[type=checkbox]:disabled:checked').count(),0);
  await valveReview.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await valveCsv(),valveBaseline);
  await valveStart.click();
  await firstAlpha.check();
  await valveReview.getByRole('button',{name:'Apply valve selections to this Word file'}).click();
  const revised=await valveCsv();
  assert.match(revised,/77PSETB059/);assert.doesNotMatch(revised,/77PSET B059/);
  const [alphaAudit]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
  const alphaRow=JSON.parse(fs.readFileSync(await alphaAudit.path(),'utf8')).rows.find(r=>r.wordCode==='77PSET B059');
  assert.equal(alphaRow.cells[26],'77PSETB059');
  assert.equal(alphaRow.valveAlphaNormalization.wordCode,'77PSET B059');
  assert.equal(alphaRow.valveAlphaNormalization.capsCode,'77PSETB059');
  assert.deepEqual(alphaRow.fields.find(f=>f.index===26).sources.map(s=>s.raw),['77PSET','B059']);
  assert.doesNotMatch(revised,/77NDET ?B059/);
  const lines=revised.split('\r\n');
  assert.equal(lines.filter(x=>!x.includes('77PSETB059')).join('\r\n'),valveBaseline);
  await valveStart.click();
  await firstAlpha.uncheck();
  await valveReview.getByRole('button',{name:'Apply valve selections to this Word file'}).click();
  assert.equal(await valveCsv(),valveBaseline);
  assert.deepEqual(errors,[]);
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
