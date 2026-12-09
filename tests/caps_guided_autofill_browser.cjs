const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname!=='localhost'||!u.pathname.startsWith('/Word-to-Table/'))return r.abort();
   const f=path.resolve(root,decodeURIComponent(u.pathname.slice('/Word-to-Table/'.length))||'index.html');
   return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({body:fs.readFileSync(f),
     contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html'}):r.fulfill({status:404});
  });
  await page.goto('http://localhost/Word-to-Table/');
  assert.deepEqual(await page.locator('.xy-tabs .xy-tab').allTextContents(),
    ['Tables','CAPS','Word/HTML diff','Docx to CAPS conversion']);
  await page.getByRole('button',{name:'Docx to CAPS conversion'}).click();
  await page.getByRole('button',{name:'Open advanced mapping'}).click();
  assert.equal(await page.locator('#conversion-source-checkpoint').textContent(),'No source audited');
  const visibleSteps=()=>page.locator('.conversion-step:visible').count();
  assert.equal(await visibleSteps(),1);
  assert.equal(await page.locator('#conversion-source').isVisible(),true);
  await page.locator('a[href="#conversion-map"]').click();
  assert.equal(await visibleSteps(),1);
  assert.equal(await page.locator('#conversion-map').isVisible(),true);


  const zipWord=async (header,extra='')=>await page.evaluate(async ({header,extra})=>{
   const zip=new JSZip(), cell=s=>'<w:tc><w:p><w:r><w:t>'+s+'</w:t></w:r></w:p></w:tc>',
     row=(...v)=>'<w:tr>'+v.map(cell).join('')+'</w:tr>',tab=(...v)=>'<w:tbl>'+v.join('')+'</w:tbl>';
   const h=()=>[row('Class no.','T100'),row('Revision letter','L'),row('ASME rating','Class 150')];
   const base=tab(...h(),...(header?[row('Corrosion allowance',header)]:[]));
   const other=extra?tab(...h(),row('Corrosion allowance',extra)):'';
   zip.file('word/document.xml','<w:document xmlns:w="'+XYInventory.W+'"><w:body>'+base+other+
     tab(row('MESC prefix','25'),row('0123456','031'))+'</w:body></w:document>');
   return zip.generateAsync({type:'base64'});
  },{header,extra});
  const load=async(name,raw)=>{
   const pick=page.waitForEvent('filechooser');
   await page.getByRole('button',{name:'Choose DOCX and load tables'}).click();
   await(await pick).setFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(raw,'base64')});
   await page.getByText(name+':',{exact:false}).filter({hasText:'tables ready'}).waitFor();
   await page.locator('#caps-matrix-presets').getByRole('button',{name:'DN columns',exact:true}).click();
  };
  const map=async()=>{
   await page.locator('#caps-map-convert').click();
   await page.waitForFunction(()=>!!CapsMappingUI.get());
  };
  const c=page.locator('#conversion-recommended'), ca=page.locator('#caps-word-ca');
  const scopeLink=page.locator('a[href="#conversion-map"]'), resolveLink=page.locator('a[href="#conversion-resolve"]');
  const resolveStep=page.locator('#conversion-resolve');

  const field=async col=>page.evaluate(c=>CapsMappingUI.get().records[0].fields.find(f=>f.column===c),col);
  const active=()=>page.evaluate(()=>document.activeElement.id);
  await load('blank.docx',await zipWord(''));
  await map();
  assert.equal(await page.locator('#conversion-source-checkpoint').textContent(),'Word audited');
  assert.equal(await page.locator('#conversion-map-checkpoint').textContent(),'1 candidate');
  assert.equal(await ca.inputValue(),'');
  assert.equal((await field('Class number')).value,'T100');
  assert.equal((await field('Rev.')).value,'L');
  assert.equal((await field('Rating')).value,150);
  assert.equal((await field('Class number')).sources[0].raw,'T100');
  assert.equal((await field('Ca (mm)')).status,'unmapped');
  assert.match(await c.textContent(),/Confirm corrosion allowance/);
  await c.click();assert.equal(await active(),'caps-word-ca');
  assert.equal(await resolveLink.getAttribute('aria-current'),'step');
  assert.equal(await visibleSteps(),1);
  assert.equal(await resolveStep.isVisible(),true);
  assert.equal(await page.locator('#conversion-map').isVisible(),false);

  assert.equal(await resolveStep.locator('#caps-word-ca').count(),1);
  assert.equal(await resolveStep.locator('#caps-map-db').count(),1);
  assert.equal(await page.locator('#conversion-map #caps-map-db').count(),0);
  const mappedScope=await page.evaluate(()=>JSON.stringify(CapsMappingUI.get().selection));
  await scopeLink.click();
  assert.equal(await scopeLink.getAttribute('aria-current'),'step');
  await resolveLink.click();
  assert.equal(await page.evaluate(()=>JSON.stringify(CapsMappingUI.get().selection)),mappedScope);
  await resolveStep.locator('#conversion-data-details summary').first().click();
  const caException=resolveStep.getByText('Ca (mm): 1 row.',{exact:true});
  await caException.click();
  assert.match(await caException.locator('..').textContent(),/No source or binding established: 1 row/);
  await page.locator('#conversion-show-all').click();
  assert.equal(await visibleSteps(),5);


  // Record an explicit manual zero; the other unit must resolve exactly.
  await ca.fill('0');await map();
  assert.equal((await field('Ca (mm)')).evidence.origin,'user entry');
  assert.equal((await field('Ca (in)')).value,0);
  assert.match(await c.textContent(),/Load approved catalogue/);
  await c.click();assert.equal(await active(),'caps-map-db');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1366,height:900});
  await page.locator('#conversion-export-next').click();
  const exportNext=page.locator('#conversion-export-action');
  assert.match(await exportNext.textContent(),/matching export preset/);
  await exportNext.click();assert.equal(await active(),'caps-export-layout-30');
  await page.locator('#caps-export-layout-28').click();
  await page.locator('#caps-policy-authority').fill('Browser fixture');
  await page.locator('#caps-policy-version').fill('1');
  await page.locator('#caps-policy-confirm').check();
  await page.locator('#caps-typed-prepare').click();
  assert.match(await page.locator('#caps-typed-state').textContent(),/does not match/);
  await exportNext.click();assert.equal(await active(),'caps-export-layout-30');
  await page.locator('#caps-export-layout-30').click();
  await page.locator('#caps-policy-confirm').check();
  await exportNext.click();assert.equal(await active(),'caps-typed-prepare');
  await page.locator('#caps-typed-prepare').click();
  await page.waitForFunction(()=>!document.getElementById('caps-typed-audit').disabled);
  assert.equal(await page.locator('#conversion-export-checkpoint').textContent(),'0 exportable · 1 rejected');
  await exportNext.click();assert.equal(await active(),'caps-map-db');
  assert.match(await page.locator('#conversion-export-guide').textContent(),/^0 of 1 checked rows.*No component catalogue/);
  await page.locator('#conversion-export-secondary').click();
  assert.equal(await page.locator('a[href="#conversion-trace"]').getAttribute('aria-current'),'step');
  const receiptDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-receipt').click();
  const zeroReceipt=JSON.parse(fs.readFileSync(await(await receiptDownload).path(),'utf8'));
  assert.deepEqual(zeroReceipt.outputs,{});
  assert.equal(zeroReceipt.counts.eligible,0);
  assert.equal(zeroReceipt.counts.rejected,1);
  const yellowDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-word-review').click();
  const yellowFile=await yellowDownload;
  assert.match(yellowFile.suggestedFilename(),/-CAPS-transfer-review\.docx$/);
  const yellowCounts=await page.evaluate(async b=>{
    const z=await JSZip.loadAsync(b,{base64:true});
    const xml=new DOMParser().parseFromString(await z.file('word/document.xml').async('string'),'text/xml');
    const colors=[...xml.getElementsByTagNameNS(XYInventory.W,'highlight')].map(el=>el.getAttributeNS(XYInventory.W,'val'));
    return {yellow:colors.filter(c=>c==='yellow').length,green:colors.filter(c=>c==='green').length};
  },fs.readFileSync(await yellowFile.path()).toString('base64'));
  assert.ok(yellowCounts.yellow>0);
  assert.equal(yellowCounts.green,0);
  assert.equal(await page.locator('#caps-typed-xlsx').isDisabled(),true);

  const auditDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-audit').click();
  assert.equal(zeroReceipt.audits.export.digest,require('node:crypto').createHash('sha256').update(fs.readFileSync(await(await auditDownload).path())).digest('hex'));

  const makeCatalog=async (revision,duplicate=false)=>await page.evaluate(({revision,duplicate})=>{
    const p=CapsMappingUI.get(), r=p.records[0], columns=CapsExplicit.profiles['caps-30'];
    const row={mesc:r.mesc,kind:r.kind,family:r.family,dn:r.dn,branchDn:r.branchDn,pipeDn:r.pipeDn,
      variant:r.variant,component:r.component,values:{}};
    for(const col of columns)if(!['MESC number','Class number','Rev.','Size 1 (DN)','Ca (mm)','Ca (in)','Rating'].includes(col))
      row.values[col]=null;
    row.values['Short name']='TEST';
    return {schema:'caps-db/v2',classId:'T100',revision,version:'T1',authority:'Browser fixture',rows:duplicate?[row,row]:[row]};
  },{revision,duplicate});
  // Contextual catalog records require a named family.
  await page.locator('#caps-matrix-settings').evaluate(el=>el.open=true);
  await page.locator('[name=family]').fill('Test family');await map();
  const attachRaw=async (buffer)=>page.locator('#caps-map-db').setInputFiles({name:'catalog.json',mimeType:'application/json',buffer});
  const pick=async spec=>attachRaw(Buffer.from(JSON.stringify(spec)));
  const attach=async spec=>{
    await pick(spec);
    await page.waitForFunction(()=>document.getElementById('caps-catalog-import-status').textContent.startsWith('Loaded Browser fixture'));
  };
  await attachRaw(Buffer.from('{'));
  await page.waitForFunction(()=>document.getElementById('caps-catalog-import-status').textContent.startsWith('Catalogue not loaded.'));
  assert.equal((await field('Short name')).status,'unmapped');
  await pick(await makeCatalog('K'));
  await page.waitForFunction(()=>document.getElementById('caps-catalog-import-status').textContent.includes('Load one for T100 Rev L'));
  assert.equal((await field('Short name')).status,'unmapped');
  const recheck=page.locator('#caps-map-recheck');
  await attach(await makeCatalog('L',true));
  assert.equal(await page.evaluate(()=>CapsMappingUI.get()),null);
  assert.equal(await recheck.isVisible(),true);
  assert.equal(await page.locator('#caps-typed-audit').isDisabled(),true);
  await exportNext.click();assert.equal(await active(),'caps-map-recheck');
  await recheck.click();
  assert.equal((await field('Short name')).status,'ambiguous-db-key');
  await attach(await makeCatalog('L'));await recheck.click();
  await page.locator('#caps-policy-confirm').uncheck();
  assert.equal((await field('Short name')).value,'TEST');
  assert.equal((await field('Short name')).evidence.version,'T1');
  assert.match(await c.textContent(),/Set up export profile/);
  await c.click();assert.equal(await active(),'caps-policy-authority');
  await page.locator('#caps-export-layout-30').click();
  await page.locator('#caps-policy-authority').fill('Browser fixture');
  await page.locator('#caps-policy-version').fill('1');
  await page.locator('#caps-policy-confirm').check();
  assert.match(await c.textContent(),/Go to export check/);
  await c.click();assert.equal(await active(),'caps-typed-prepare');
  await page.locator('#caps-typed-prepare').click();
  await page.waitForFunction(()=>!document.getElementById('caps-typed-csv').disabled);
  assert.match(await c.textContent(),/CSV \/ XLSX/);
  await exportNext.click();assert.equal(await active(),'caps-typed-xlsx');
  const download=page.waitForEvent('download');
  await page.locator('#caps-typed-csv').click();
  const csvBytes=fs.readFileSync(await(await download).path());
  const [columns,values]=csvBytes.toString('utf8').trim().split(/\r?\n/).map(line=>line.split(',').map(v=>v.replace(/^"|"$/g,'')));
  assert.equal(values.length,30);
  for(const [column,value] of Object.entries({'Class number':'T100','Rev.':'L','Ca (mm)':'0','Ca (in)':'0',Rating:'150','Short name':'TEST','MESC number':'0123456031'}))
    assert.equal(values[columns.indexOf(column)],value,column);

  assert.equal(await page.locator('#conversion-export-checkpoint').textContent(),'1 row downloaded');
  await exportNext.click();assert.equal(await active(),'caps-typed-word-review');
  const xlsxDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-xlsx').click();
  const book=fs.readFileSync(await(await xlsxDownload).path()).toString('base64');
  const cells=await page.evaluate(async b=>{
    const workbook=await JSZip.loadAsync(b,{base64:true});
    const xml=new DOMParser().parseFromString(await workbook.file('xl/worksheets/sheet1.xml').async('string'),'text/xml');
    return [...xml.querySelectorAll('row')].map(row=>[...row.querySelectorAll('c')].map(c=>c.textContent));
  },book);
  for(const [column,value] of Object.entries({'Class number':'T100','Rev.':'L','Ca (mm)':'0','Ca (in)':'0',Rating:'150','Short name':'TEST','MESC number':'0123456031'}))
    assert.equal(cells[1][cells[0].indexOf(column)],value,column+' XLSX');

  const wordDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-word-review').click();
  const wordBytes=fs.readFileSync(await(await wordDownload).path());
  const finalReceiptDownload=page.waitForEvent('download');
  await page.locator('#caps-typed-receipt').click();
  const receipt=JSON.parse(fs.readFileSync(await(await finalReceiptDownload).path(),'utf8'));
  const digest=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  assert.equal(receipt.outputs.csv.digest,digest(csvBytes));
  assert.equal(receipt.outputs.xlsx.digest,digest(Buffer.from(book,'base64')));
  assert.equal(receipt.wordReview.digest,digest(wordBytes));
  assert.ok(receipt.wordReview.counts.green>0);
  assert.equal(receipt.counts.eligible,1);
  assert.equal(await page.locator('#conversion-trace-checkpoint').textContent(),'Word review downloaded');

  await load('inch.docx',await zipWord('0.125 in'));await map();
  assert.equal(await page.locator('#conversion-export-checkpoint').textContent(),'Not checked');
  assert.equal(await page.locator('#caps-typed-receipt').isDisabled(),true);
  assert.equal(await ca.inputValue(),'0.125');
  assert.equal(await page.locator('#caps-word-ca-unit').inputValue(),'in');
  assert.equal((await field('Ca (mm)')).value,3.175);
  assert.equal((await field('Ca (in)')).sources[0].raw,'0.125 in');
  assert.equal((await field('Ca (mm)')).sources,undefined);
  await ca.fill('');await map();assert.equal((await field('Ca (in)')).status,'unmapped');

  await load('conflict.docx',await zipWord('3 mm','4 mm'));await map();
  assert.equal(await ca.inputValue(),'');
  assert.match(await page.locator('#caps-word-ca-origin').textContent(),/3 mm \/ 4 mm/);
  assert.equal((await field('Ca (mm)')).status,'unmapped');
  await ca.fill('3');await map();
  assert.equal((await field('Ca (in)')).status,'profile-precision-required');
  await c.click();assert.equal(await active(),'caps-word-ca-places');
  await page.locator('#caps-word-ca-places').fill('4');await map();
  assert.equal((await field('Ca (in)')).value,0.1181);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Two disjoint reviewed selections survive a valid new catalogue, and are rechecked together.
  const two=await page.evaluate(async()=>{
   const zip=new JSZip(), cell=s=>'<w:tc><w:p><w:r><w:t>'+s+'</w:t></w:r></w:p></w:tc>',
     row=(...v)=>'<w:tr>'+v.map(cell).join('')+'</w:tr>', tab=(...v)=>'<w:tbl>'+v.join('')+'</w:tbl>';
   zip.file('word/document.xml','<w:document xmlns:w="'+XYInventory.W+'"><w:body>'+
     tab(row('Class no.','T100'),row('Revision letter','L'),row('ASME rating','Class 150'),row('Corrosion allowance','0 mm'))+
     tab(row('MESC prefix','25'),row('0123456','031'),row('1123456','032'))+'</w:body></w:document>');
   return zip.generateAsync({type:'base64'});
  });
  await load('two.docx',two);
  await page.locator('#caps-matrix-settings').evaluate(el=>el.open=true);
  await page.locator('[name=family]').fill('Test family');
  await page.locator('[name=lastRow]').fill('2');await map();
  await page.locator('#caps-map-add').click();
  await page.locator('[name=lastRow]').fill('3');
  await page.locator('[name=firstRow]').fill('3');await map();
  const second=(await makeCatalog('L')).rows[0];
  await page.locator('#caps-map-add').click();
  await page.locator('#caps-map-combine').click();
  const codes=()=>page.evaluate(()=>CapsMappingUI.get().records.map(r=>r.mesc));
  assert.deepEqual(await codes(),['0123456031','1123456032']);
  const selection=(await makeCatalog('L')).rows[0];
  selection.values['Short name']='NEW-1';
  second.values['Short name']='NEW-2';
  await attachRaw(Buffer.from('{'));
  await page.waitForFunction(()=>document.getElementById('caps-catalog-import-status').textContent.startsWith('Catalogue not loaded.'));
  assert.deepEqual(await codes(),['0123456031','1123456032']);
  await attach({schema:'caps-db/v2',classId:'T100',revision:'L',version:'T2',authority:'Browser fixture',rows:[selection,second]});
  assert.match(await page.locator('#caps-map-saved').textContent(),/^2 reviewed selections/);
  await scopeLink.click();
  assert.match(await page.locator('#caps-map-saved').textContent(),/^2 reviewed selections/);
  await resolveLink.click();
  assert.equal(await page.locator('#conversion-resolve-checkpoint').textContent(),'Recheck needed');

  assert.equal(await page.evaluate(()=>CapsMappingUI.get()),null);
  await recheck.click();
  assert.deepEqual(await codes(),['0123456031','1123456032']);
  assert.deepEqual(await page.evaluate(()=>CapsMappingUI.get().records.map(r=>r.fields.find(f=>f.column==='Short name').value)),['NEW-1','NEW-2']);
  assert.equal(await active(),'conversion-data-heading');
  await attachRaw(Buffer.from('{'));
  await page.waitForFunction(()=>document.getElementById('caps-catalog-import-status').textContent.startsWith('Catalogue not loaded.'));
  assert.deepEqual(await codes(),['0123456031','1123456032']);
  await page.locator('#xy-tab-caps').click();
  assert.equal(await page.locator('#caps-map-form #caps-map-db').count(),1);
  await page.locator('#xy-tab-docx-caps').click();
  assert.equal(await page.locator('#conversion-resolve #caps-map-db').count(),1);
  assert.deepEqual(await codes(),['0123456031','1123456032']);
  assert.deepEqual(errors,[]);
  console.log('Guided CAPS: checked source identity, no invented zero, manual and Word allowance, scope mismatch, duplicate catalog, typed CSV, conflicts, rounding, and mobile focus.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
