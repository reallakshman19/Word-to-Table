const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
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
 const mapping=page.locator('[data-word-master-draft=variant]');
 await mapping.getByRole('columnheader',{name:/K .* Comp Description bolts/}).waitFor();
 await mapping.getByRole('columnheader',{name:/H .* Short name bolts/}).waitFor();
 assert.equal(await mapping.getByRole('columnheader').count(),3);
 await mapping.getByRole('columnheader',{name:'Remarks',exact:true}).waitFor();
 await mapping.getByRole('button',{name:'Skip Std boltset orifice flg'}).click();
 assert.match(await mapping.innerText(),/2 Word rows skipped/);
 await mapping.getByRole('button',{name:'Reopen Std boltset orifice flg'}).click();
 const ambiguous=mapping.getByLabel('Suggested K mapping for Std boltset monoflg.');
 assert.equal(await ambiguous.locator('option').count(),3);
 await ambiguous.selectOption('Std boltset monoflg. ball');
 await mapping.getByRole('button',{name:'Confirm for this file'}).click();
 const newK=mapping.locator('[data-draft-row]').filter({hasText:'Std boltset monoflg. ball'});
 await newK.waitFor();
 assert.ok(await newK.locator('input[aria-label^="CAPS variant"]').isHidden());
 assert.deepEqual(await newK.locator('td select option').evaluateAll(xs=>xs.map(x=>x.value)),['','@catalog','@manual']);

 const options={schema:'caps-bolt-short-name-reference/v1',entries:[
   {classId:'11999',revision:'P',referenceRevision:'N',family:'standard',title:'Std boltset orifice flg',code:'TREF',count:1,reference:'Isolated benchmark example'},
   {classId:'12000',revision:'P',referenceRevision:'P',family:'standard',title:'Std boltset orifice flg',code:'TALT',count:2,reference:'Different class'},
   {classId:'12000',revision:'P',referenceRevision:'P',family:'standard',title:'Std boltset monoflg. ball',code:'TCOM',count:2,reference:'One benchmark'},
   {classId:'12001',revision:'P',referenceRevision:'P',family:'standard',title:'Std boltset monoflg. ball',code:'TCOM',count:2,reference:'Another benchmark'}
 ]};
 await mapping.getByLabel('Short-name reference catalog').setInputFiles({
   name:'references.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(options))
 });
 const orifice=mapping.locator('[data-draft-row]').filter({hasText:'Std boltset orifice flg'});
 const list=orifice.getByLabel('Short-name suggestions for Std boltset orifice flg');
 assert.ok(await orifice.locator('input[aria-label^="CAPS variant"]').isHidden());
 assert.equal(await list.inputValue(),'');
 assert.equal(await list.locator('option').first().textContent(),'Suggested: TREF');
 assert.match(await orifice.locator('td').last().innerText(),/Alternates: TALT \(12000 P\/P\)/);
 await orifice.getByText('Reference sources',{exact:true}).click();
 assert.match(await orifice.locator('td').last().innerText(),/TREF .*11999 P\/N .* Word\/CAPS|TREF .*11999 P\/N \(Word\/CAPS\)/);
 const common=newK.locator('td select');
 assert.equal(await common.locator('option').count(),3);
 assert.equal(await common.locator('option').first().textContent(),'Suggested: TCOM');
 assert.ok(await newK.locator('input[aria-label^="CAPS variant"]').isHidden());
 await list.selectOption('TREF');
 assert.equal(await list.inputValue(),'TREF');
 assert.ok(await orifice.locator('input[aria-label^="CAPS variant"]').isHidden());
 assert.equal(await orifice.locator('input[data-draft-reference]').inputValue(),'');
 await mapping.getByRole('button',{name:'Review completed draft rows'}).click();
 assert.ok(await mapping.getByRole('button',{name:'Apply reviewed rows to this Word file'}).isDisabled());
 // Save a separately reviewed assembly without promoting or dropping a file-only mapping.
 const sb=mapping.getByRole('button',{name:'Save reviewed rows and apply'});
 const rb=mapping.getByRole('button',{name:'Review completed draft rows'});
 const store=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('caps-bolt-variant-master/v1')||'null'));
 await orifice.locator('input[data-draft-reference]').fill('Test-only authority for orifice');
 await rb.click();
 assert.ok(!await sb.isDisabled());
 await page.locator('[data-mesc-family=coated]').click();
 assert.ok(await sb.isDisabled());
 assert.ok(await mapping.getByRole('button',{name:'Apply reviewed rows to this Word file'}).isDisabled());
 await page.locator('[data-mesc-family=standard]').click();
 assert.ok(await sb.isDisabled());
 assert.equal(await list.inputValue(),'TREF');
 assert.equal(await orifice.locator('input[data-draft-reference]').inputValue(),'Test-only authority for orifice');
 await rb.click();
 await mapping.getByRole('button',{name:'Apply reviewed rows to this Word file'}).click();
 assert.equal(await store(),null);
 await mapping.getByRole('button',{name:'Skip Std boltset orifice flg'}).click();
 await newK.locator('td select').selectOption('@manual');
 await newK.getByRole('textbox',{name:/CAPS variant/}).fill('TREF');
 await newK.locator('input[data-draft-reference]').fill('Test-only authority for monoflange');
 await rb.click(); await sb.click();
 await mapping.getByText(/CAPS code assigned to two assemblies/).waitFor();
 assert.equal(await store(),null);
 await newK.getByRole('textbox',{name:/CAPS variant/}).fill('TBALL');
 await newK.locator('input[data-draft-reference]').fill('Test-only authority for monoflange');
 await rb.click(); await sb.click();
 let disk=await store();
 assert.match(disk.csv,/TBALL/);
 assert.doesNotMatch(disk.csv,/TREF/);
 const vm=page.locator('#mesc-variant-master');
 await vm.getByText('2 master rows active for this class/revision.',{exact:true}).waitFor();
 await mapping.getByRole('button',{name:'Reopen Std boltset orifice flg'}).click();
 await vm.getByText('2 master rows active for this class/revision.',{exact:true}).waitFor();
 assert.deepEqual(await store(),disk);
 assert.deepEqual(errors,[]);
 console.log('PASS instrument boltsets: 4 vs 8 count isolation, supplied dimensions, missing and ambiguous evidence, separate variants, shared CSV and stale export invalidation');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
