const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});try{
 const page=await browser.newPage({serviceWorkers:'block'}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()), base='/Word-to-Table/';
  if(u.origin!=='http://localhost'||route.request().method()!=='GET'||!u.pathname.startsWith(base))return route.abort();
  const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');
  return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.fulfill({status:404});
 });
 await page.goto('http://localhost/Word-to-Table/');
 await page.getByRole('button',{name:'Docx to CAPS conversion',exact:true}).click();

 const fixture=await page.evaluate(async()=>{
  const z=new JSZip(), row=(...xs)=>'<w:tr>'+xs.map(x=>'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>').join('')+'</w:tr>',
    table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>', desc='LAP JOINT FLANGE CL 150',
    assembly=(dn,bolt,count)=>[table(row('Temp instr conn DN '+dn+' Fig.H DN 150-600','')),table(row('Branch: according to branch table','')),
      table(row(desc,'1','7000000011'),row('Studbolt with nuts',String(count),bolt))];
  const doc=[
   table(row('Carbon steel','Plant'),row('Class no.','11999'),row('Revision letter','P'),row('ASME rating','Class 150'),row('Corrosion allowance','3 mm')),
   table(row('Flanges')),table(row('LJAAA',desc,'-','ASTM A105')),
   table(row('Miscellaneous')),table(row('STBT','Studbolt with nuts','-','TEST ALLOY'),row('STBC','Studbolt with nuts','-','TEST ALLOY Zn-Ni')),
   table(row('BOLTING')),table(row('Std boltset orifice flg','')),table(row('DN','nr','inch','x','mm','MESC number')),
   table(row('50','8','7/8','x','160','8000000050'),row('80','8','⅞','x','160','8000000050')),
   table(row('Std boltset monoflg.','')),table(row('DN','nr','inch','x','mm','MESC number')),
   table(row('50','4','7/8','x','160','8000000051')),
   ...assembly(50,'8000000050',4),...assembly(50,'8000000050',4),...assembly(40,'8000000040',4),
   ...assembly(25,'8000000025',4),...assembly(25,'8000000025',8),
   table(row('Inspection Notes')),table(row(desc,'1','7000000011'),row('Studbolt with nuts','4','8000000011'))
  ].join('');
  z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+doc+'</w:body></w:document>');
  return Array.from(await z.generateAsync({type:'uint8array'}));
 });
 await page.locator('#fileInput').setInputFiles({name:'instrument-falsifiers.docx',mimeType:'application/octet-stream',buffer:Buffer.from(fixture)});
 await page.locator('#family-convert').click();await page.locator('#family-next').click();
 if(!await page.locator('[data-family-page=caps]').isVisible())await page.locator('#family-advanced summary').click();
 await page.locator('[data-family-page=caps]').click();
 await page.getByRole('button',{name:'Continue to Pipe mapping',exact:true}).click();
 await page.getByLabel('Corrosion allowance in inches').selectOption('2');
 await page.locator('[data-caps-family=standard]').evaluate(el=>{el.parentElement.open=true;});await page.locator('[data-caps-family=standard]').click();
 const editor=page.locator('#family-editor'), forms=editor.locator('[data-resolve=instrument-boltsets] .family-instrument-bolt');
 await editor.getByText('Instrument assembly boltsets (3 to check)',{exact:true}).click();
 const a=forms.nth(0),b=forms.nth(1),c=forms.nth(2);
 assert.match(await a.innerText(),/DN 50 · 8000000050 · 4 studs/);assert.equal(await a.getByText(/4 studs · Temp/).count(),2);
 assert.equal(await a.getByLabel('Bolt diameter (in)').inputValue(),'⅞');
 assert.equal(await a.getByLabel('Bolt length (mm)').inputValue(),'160');
 assert.equal(await b.getByLabel('Bolt length (mm)').inputValue(),'');
 assert.match(await c.innerText(),/ambiguous count/);assert.equal(await c.getByRole('button',{name:'Confirm instrument boltset'}).count(),0);
 await a.getByRole('button',{name:'Confirm instrument boltset'}).click();
 assert.match(await a.getByRole('status').innerText(),/Provide pipe DN/);
 await editor.getByRole('button',{name:'Review mapped rows',exact:true}).click();
 const individual=()=>editor.getByRole('button',{name:/^Download (?:partial )?Standard Boltsets CSV$/});
 assert(await individual().isDisabled());
 await a.getByLabel('CAPS instrument boltset code').fill('ITEST');
 assert.equal(await a.getByLabel('Word studbolt definition').locator('option').count(),2);
 await a.getByLabel('Word studbolt definition').selectOption({index:1});
 await a.getByLabel('Source reference for confirmation').fill('Test authority: dimensions only, count from assembly');
 await a.getByRole('button',{name:'Confirm instrument boltset'}).click();
 async function dl(button){const [x]=await Promise.all([page.waitForEvent('download'),button.click()]);return fs.readFileSync(await x.path(),'utf8');}
 const csv=await dl(individual());
 assert.match(csv,/,"⅞",160,,4,"8000000050"/);
 assert.doesNotMatch(csv,/8000000040|8000000025|8000000011/);
 await page.locator('#family-batch-run').click();
 const batch=await dl(page.getByRole('button',{name:'Download partial CSV',exact:true}));
 assert(batch.includes(csv.trimEnd().split(/\r?\n/)[1]));
 const audit=JSON.parse(await dl(page.getByRole('button',{name:'Download batch audit'})));
 const proof=audit.combined.accepted.find(r=>r.derived.instrument);
 assert.equal(proof.derived.assemblyUses.length,2);assert.equal(proof.derived.dimensionalEvidence.length,2);
 assert.deepEqual(proof.derived.dimensionalEvidence.map(x=>x.count),['8','8']);
 assert.equal(proof.fields.find(x=>x.index===25).sources.length,2);
 const resolver=page.getByRole('region',{name:'Resolve and export'});
 await resolver.getByText(/Instrument boltsets .*2 findings/).click();
 await resolver.getByRole('button',{name:'Open instrument boltsets'}).click();
 assert.match(await page.evaluate(()=>document.activeElement.textContent),/Instrument assembly boltsets/);
 await a.getByLabel('Bolt length (mm)').fill('161');
 assert.equal(await page.getByRole('button',{name:'Download partial CSV',exact:true}).count(),0);
 assert.equal(await individual().count(),0);

 await page.getByRole('button',{name:'MESC-first (parallel)',exact:true}).click();
 await page.locator('[data-mesc-family=standard]').click();
 const mapping=page.locator('[data-bolt-mapping-table]');
 await mapping.getByRole('columnheader',{name:/^K .* Word boltset heading/}).waitFor();
 await mapping.getByRole('columnheader',{name:/^H .* CAPS short name/}).waitFor();
 const orifice=mapping.getByLabel('CAPS short name for Std boltset orifice flg',{exact:true});
 const btn=mapping.getByRole('button',{name:'Re-extract CAPS data',exact:true});
 assert.equal(await mapping.locator('select').count(),1);
 assert.equal(await mapping.locator('input[type=file]').count(),0);
 assert.equal(await mapping.locator('table').count(),1);
 assert.equal(await page.locator('#mesc-nominal-master').count(),0);
 assert.equal(await mapping.getByText(/Ambiguous Word heading/).count(),1);
 const out=page.locator('#mesc-first-export'), status=page.locator('#mesc-first-status');
 assert.equal(await out.isDisabled(),false);
 assert.match(await status.innerText(),/^0 ready · 2 incomplete/);
 const blank=await dl(out);assert.match(blank,/8000000050/);assert.doesNotMatch(blank,/TREF/);
 const blankAudit=JSON.parse(await dl(page.locator('#mesc-first-audit')));
 const incomplete=blankAudit.rows.filter(r=>r.status==='incomplete');
 // Both literal ASCII 7/8 and Unicode ⅞ now normalize exactly. Distinct physical
 // DN50 and DN80 bolt rows with the same MESC must not be silently collapsed.
 assert.deepEqual(incomplete.map(r=>[r.cells[20],r.cells[22],r.cells[7],r.cells[26]]),[
  [50,'⅞',null,'8000000050'],[80,'⅞',null,'8000000050']]);
 assert.deepEqual(incomplete.map(r=>r.fields.find(f=>f.index===22).sources[0].raw),['7/8','⅞']);
 await orifice.selectOption(JSON.stringify(['@new','STBT']));
 await mapping.getByLabel('Edit CAPS short name for Std boltset orifice flg').fill('TREF');
 assert.equal(await out.isDisabled(),false);
 await page.locator('[data-mesc-family=coated]').click();
 await btn.click();
 await page.locator('[data-mesc-family=standard]').click();
 assert.equal(await out.isDisabled(),false);
 await btn.click();
 assert.match(await status.innerText(),/^2 ready/);
 const mapped=await dl(out);assert.match(mapped,/[,"]TREF[,"]/);assert.doesNotMatch(mapped,/8000000051/);
 const mappedAudit=JSON.parse(await dl(page.locator('#mesc-first-audit')));
 assert.deepEqual(mappedAudit.rows.filter(r=>r.status==='ready').map(r=>[r.cells[20],r.cells[22],r.cells[7],r.cells[26]]),
  [[50,'⅞','TREF','8000000050'],[80,'⅞','TREF','8000000050']]);
 await page.locator('#mesc-first-query').fill('no match');
 assert.match(await status.innerText(),/^2 ready/);assert.equal(await dl(out),mapped);
 await page.locator('#mesc-first-query').fill('');
 await page.locator('[data-mesc-family=coated]').click();
 assert.equal(await out.isDisabled(),true);
 await page.locator('[data-mesc-family=standard]').click();
 assert.match(await status.innerText(),/^2 ready/);assert.equal(await dl(out),mapped);
 assert.equal(await orifice.inputValue(),JSON.stringify(['TREF','STBT']));
 const length=mapping.getByRole('textbox',{name:'Nominal bolt length (in) for 160 mm'});
 assert.equal(await length.inputValue(),'6½');
 const withY=(value)=>mapped.replaceAll('160,"6½",8','160,"'+value+'",8');
 assert.notEqual(withY('6¼'),mapped);
 await length.fill('6 1/4');
 assert.equal(await dl(out),mapped);
 await page.locator('[data-mesc-family=coated]').click();
 await btn.click();
 await page.locator('[data-mesc-family=standard]').click();
 assert.equal(await length.inputValue(),'6 1/4');
 assert.equal(await dl(out),mapped);
 await btn.click();
 const reconcileOverride=async()=>{
  assert.equal(await out.isDisabled(),false);
  assert.equal(await dl(out),mapped);
  const held=JSON.parse(await dl(page.locator('#mesc-first-audit')));
  const affected=held.rows.filter(r=>r.kind==='bolt'&&String(r.lengthMm)==='160');
  assert.equal(affected.length,2);assert(affected.every(r=>r.status==='ready'&&r.cells[24]==='6½'&&r.nominalReview?.choice==='db-default'));
  await mapping.getByRole('button',{name:'Review / override nominal values',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Nominal bolt length conflict review'});
  const select=dialog.getByRole('combobox');
  assert.equal(await select.inputValue(),'');
  await select.selectOption('override');
  assert(await dialog.getByRole('button',{name:'Confirm nominal selections'}).isDisabled());
  await dialog.getByRole('textbox',{name:'Nominal override engineering reference'}).fill('Disposable test engineering authority for exact edit');
  await dialog.getByRole('button',{name:'Confirm nominal selections'}).click();
 };
 await reconcileOverride();
 assert.equal(await dl(out),withY('6¼'));
 const editedAudit=JSON.parse(await dl(page.locator('#mesc-first-audit')));
 assert.match(editedAudit.rows.find(r=>r.status==='ready').fields.find(f=>f.index===24).reference,/Browser edit/);
 await length.fill('6 1/3');
 await btn.click();
 assert.equal(await length.getAttribute('aria-invalid'),'true');
 assert.equal(await dl(out),withY('6¼'));
 await length.fill('');
 await btn.click();
 assert.equal(await out.isDisabled(),true);
 assert.match(await status.innerText(),/^0 ready/);
 assert.match(await page.locator('#mesc-first-results').innerText(),/Nominal bolt length cleared in Boltset mapping/);
 assert.equal(await length.inputValue(),'');
 await length.fill('6 1/4');
 await btn.click();
 await reconcileOverride();
 assert.equal(await dl(out),withY('6¼'));

 // Screenshot regression: a valid coated heading with no coated Word definition
 // still has repo short-name choices. Clicking re-extract must not manufacture Word G/material.
 const withoutCoated=await page.evaluate(async bytes=>{
  const z=await JSZip.loadAsync(new Uint8Array(bytes));
  let xml=await z.file('word/document.xml').async('string');
  xml=xml.replace(/<w:tr>(?:(?!<w:tr>)[\s\S])*?<w:t>STBC<\/w:t>(?:(?!<w:tr>)[\s\S])*?<\/w:tr>/,'');
  const R=(...xs)=>'<w:tr>'+xs.map(x=>'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>').join('')+'</w:tr>';
  const T=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>';
  xml=xml.replace('</w:body>',T(R('Coated boltset blind/spc',''))+
      T(R('DN','nr','inch','x','mm','MESC number'),R('50','8','⅞','x','160','8000000099'))+'</w:body>');
  z.file('word/document.xml',xml);
  return Array.from(await z.generateAsync({type:'uint8array'}));
 },fixture);
 await page.getByRole('button',{name:'1. DOCX → HTML',exact:true}).click();
 await page.locator('#fileInput').setInputFiles({name:'missing-coated-definition.docx',mimeType:'application/octet-stream',buffer:Buffer.from(withoutCoated)});
 await page.locator('#family-convert').click();await page.locator('#family-next').click();
 await page.locator('#mesc-first-precision').selectOption('2');
 await page.locator('[data-mesc-family=coated]').click();
 const emptyWord=mapping.getByRole('combobox',{name:'CAPS short name for Coated boltset blind/spc',exact:true});
 assert.equal(await emptyWord.inputValue(),'');
 assert.match(await mapping.innerText(),/No matching Word studbolt definition/);
 await btn.click();
 assert.match(await status.innerText(),/^0 ready · 1 incomplete/);
 assert.equal(await out.isDisabled(),false);
 const noDef=JSON.parse(await dl(page.locator('#mesc-first-audit'))).rows.find(r=>r.status==='incomplete');
 assert.equal(noDef.cells[6],null);assert.equal(noDef.cells[7],null);assert.equal(noDef.cells[28],null);
 assert.deepEqual(errors,[]);
 console.log('PASS instrument boltsets: 4 vs 8 count isolation, supplied dimensions, missing and ambiguous evidence, separate variants, shared CSV and stale export invalidation');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
