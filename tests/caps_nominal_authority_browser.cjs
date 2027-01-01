/* Synthetic, disposable real browser profile: saved nominal authority migration. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});
let release;
try{
 const page=await browser.newPage({acceptDownloads:true,serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url='http://localhost/Word-to-Table/',store=rev=>'caps-bolt-mapping-table/v1/'+JSON.stringify(['11999',rev]);
 let mode='normal',db400='15¾',delayed;
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url()),base='/Word-to-Table/';
  if(u.origin!=='http://localhost'||!u.pathname.startsWith(base))return route.abort();
  if(u.pathname.endsWith('/data/caps-bolt-mappings.json')){
   if(mode==='delay'){delayed=true;await new Promise(resolve=>{release=resolve;});}
   if(mode==='timeout'){
    await new Promise(resolve=>setTimeout(resolve,6500));
    try{return await route.fulfill({status:503,body:'Response arrived after the real catalogue deadline'});}catch{return;}
   }
   if(mode==='fail')return route.fulfill({status:503,body:'Unreachable catalogue'});
   const pairs={'160':'6½',...(db400===null?{}:{400:db400})};
   return route.fulfill({contentType:'application/json',body:JSON.stringify({schema:'caps-bolt-mappings/v1',options:[],mappings:[],
      nominalInches:pairs,nominalSourceRows:{160:12,400:36}})});
  }
  const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');
  return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.fulfill({status:404});
 });
 // A route-held response is deliberately controlled by the test, rather than
 // wall-clock speed of a busy CI machine. Only this disposable pending-state
 // scenario extends the 6s fetch deadline; the genuine timeout is tested below.
 await page.addInitScript(()=>{
  if(sessionStorage.getItem('caps-r40-pending-control')==='true'){
   const native=AbortSignal.timeout.bind(AbortSignal);
   AbortSignal.timeout=ms=>native(ms===6000?60000:ms);
  }
 });
 await page.goto(url);
 const fixture=rev=>page.evaluate(async rev=>{
  const z=new JSZip(),row=(...xs)=>'<w:tr>'+xs.map(x=>'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>').join('')+'</w:tr>',
   table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>',heading=row('DN','nr','inch','x','mm','MESC number');
  const d=[table(row('Carbon steel','Plant'),row('Class no.','11999'),row('Revision letter',rev),row('ASME rating','Class 150'),row('Corrosion allowance','3 mm')),
   table(row('Miscellaneous')),table(row('STBT','Studbolt with nuts','-','TEST ALLOY'),row('STBC','Studbolt with nuts','-','TEST ALLOY Zn-Ni')),
   table(row('BOLTING')),table(row('Std boltset orifice flg','')),table(heading),table(row('50','8','¾','x','400','8000000101'),row('80','8','⅞','x','160','8000000103')),
   table(row('Coated boltset blind/spc','')),table(heading),table(row('50','8','¾','x','400','8000000102'),row('80','8','⅞','x','160','8000000104'))].join('');
  z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+d+'</w:body></w:document>');
  return z.generateAsync({type:'base64'});
 },rev);
 const docs={P:await fixture('P'),Q:await fixture('Q')};
 const seed=async(rev,lengths)=>page.evaluate(({rev,lengths,key})=>{
  const rows=[['standard','Std boltset orifice flg','TREF','STBT'],['coated','Coated boltset blind/spc','TCOAT','STBC']]
    .map(([f,title,variantCode,wordCode])=>[CapsFamily.variantMasterKey('11999',rev,f,title),{variantCode,wordCode,reference:'Synthetic prior variant approval'}]);
  localStorage.setItem(key,JSON.stringify({schema:'caps-bolt-mapping-table/v1',rows,lengths}));
 },{rev,lengths,key:store(rev)});
 const readStore=rev=>page.evaluate(key=>localStorage.getItem(key),store(rev));
 const open=async rev=>{
  await page.goto(url);
  await page.getByRole('button',{name:'Docx to CAPS conversion'}).click();
  await page.getByRole('button',{name:'MESC-first (parallel)'}).click();
  await page.getByRole('button',{name:'1. DOCX → HTML',exact:true}).click();
  await page.locator('#fileInput').setInputFiles({name:'nominal-authority-'+rev+'.docx',mimeType:'application/octet-stream',buffer:Buffer.from(docs[rev],'base64')});
  await page.locator('#family-convert').click();await page.locator('#family-next:enabled').waitFor();
  await page.locator('#family-next').click();await page.locator('#mesc-first-precision').selectOption('4');
  await page.locator('[data-mesc-family=all]').click();await page.locator('#mesc-first-batch-run').click();
  await page.locator('#mesc-first-audit:enabled').waitFor();
 };
 const dl=async which=>{const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-'+which).click()]);return fs.readFileSync(await d.path(),'utf8');};
 const audit=async()=>JSON.parse(await dl('audit'));
 const rows=(a,mm)=>a.families.flatMap(f=>f.rows).filter(r=>r.kind==='bolt'&&String(r.lengthMm)===mm);
 const check=(a,mm,status,value=null)=>{
  const r=rows(a,mm);assert.equal(r.length,2,JSON.stringify(r.map(x=>[x.family,x.status,x.reason])));
  assert(r.every(x=>x.status===status),JSON.stringify(r.map(x=>[x.family,x.status,x.reason])));
  if(status==='ready')assert(r.every(x=>x.cells[23]===+mm&&x.cells[24]===value));
  return r;
 };
 const dialog=()=>page.getByRole('dialog',{name:'Nominal bolt length conflict review'});
 const pop=async()=>{await page.getByRole('button',{name:'Review / override nominal values',exact:true}).click();await dialog().waitFor({state:'visible'});return dialog();};
 const choose=async(which,ref='')=>{const d=await pop();assert.equal(await d.getByRole('combobox').inputValue(),'');await d.getByRole('combobox').selectOption(which);
  if(which==='override'){assert(await d.getByRole('button',{name:'Confirm nominal selections'}).isDisabled());await d.getByRole('textbox',{name:'Nominal override engineering reference'}).fill(ref);}
  await d.getByRole('button',{name:'Confirm nominal selections'}).click();await page.locator('#mesc-first-audit:enabled').waitFor();
 };
 await seed('P',[]);await seed('Q',[]);
 await open('P');const baseline=await audit();check(baseline,'400','ready','15¾');check(baseline,'160','ready','6½');
 const baseCsv=await dl('export');
 await seed('P',[['400','16']]);const legacy=await readStore('P');
 await page.evaluate(()=>sessionStorage.setItem('caps-r40-pending-control','true'));
 mode='delay';await open('P');assert(delayed);
 const waiting=await audit();const waitRows=check(waiting,'400','held');
 assert(waitRows.every(r=>r.nominalConflict.dbStatus==='loading'),JSON.stringify(waitRows.map(r=>r.nominalConflict)));
 assert.equal(await readStore('P'),legacy);
 await page.evaluate(()=>sessionStorage.removeItem('caps-r40-pending-control'));release();mode='normal';
 await page.waitForFunction(()=>document.querySelector('[data-nominal-mapping-review]')?.textContent.includes('15¾'));
 const after=await audit();check(after,'400','ready','15¾');check(after,'160','ready','6½');
 assert(rows(after,'400').every(r=>r.nominalReview?.choice==='db-default'&&r.nominalReview.savedValue==='16'));
 assert.equal(await dl('export'),baseCsv);assert.equal(await page.locator('[data-review-group=nominal]').count(),0);
 assert.equal(await dialog().isVisible(),false);
 assert.match(await page.locator('[data-nominal-mapping-review] > summary').innerText(),/1 DB default applied \(optional review\)/);
 assert.equal(await page.getByRole('textbox',{name:'Nominal bolt length (in) for 400 mm'}).inputValue(),'15¾');
 const d=await pop();
 assert.equal(await d.locator('tbody tr').count(),1);assert.match(await d.innerText(),/2 physical Word uses/);
 assert.match(await d.innerText(),/16 in \(saved browser edit\)/);assert.match(await d.innerText(),/15¾ in \(DB\)/);
 assert.equal(await d.getByRole('combobox').inputValue(),'');await d.getByRole('combobox').selectOption('db');
 await d.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.equal(await readStore('P'),legacy);check(await audit(),'400','ready','15¾');assert.equal(await dl('export'),baseCsv);
 await choose('db');const corrected=await audit();check(corrected,'400','ready','15¾');assert.equal(await dl('export'),baseCsv);
 assert(rows(corrected,'400').every(r=>r.nominalReview?.choice==='db'&&r.nominalReview.previousValue==='16'));
 await open('P');check(await audit(),'400','ready','15¾');
 await seed('P',[['400','15 3/4']]);await open('P');check(await audit(),'400','ready','15¾');assert.equal(await page.getByRole('button',{name:'Review / override nominal values',exact:true}).count(),0);
 await seed('P',[['400','16']]);await open('P');check(await audit(),'400','ready','15¾');
 await choose('override','Synthetic source document ENG-001');const override=await audit();check(override,'400','ready','16');
 assert(rows(override,'400').every(r=>r.nominalReview?.choice==='override'));
 await open('P');check(await audit(),'400','ready','16');
 db400='15½';await open('P');check(await audit(),'400','ready','15½');assert(rows(await audit(),'400').every(r=>r.nominalReview?.choice==='db-default'));await choose('db');check(await audit(),'400','ready','15½');
 await open('Q');check(await audit(),'400','ready','15½'); // no P's saved value applied
 await seed('P',[['400','']]);await open('P');check(await audit(),'400','held');assert.equal(await page.getByRole('button',{name:'Review / override nominal values',exact:true}).count(),0);
 db400=null;await seed('P',[['400','16']]);await open('P');const missing=check(await audit(),'400','held');assert(missing.every(r=>r.nominalConflict.dbStatus==='available'&&r.nominalConflict.dbValue===null));
 const noPair=await pop();assert(await noPair.locator('option[value=db]').isDisabled());await noPair.getByRole('button',{name:'Cancel'}).click();await choose('blank');check(await audit(),'400','held');
 mode='fail';await seed('P',[['400','16']]);await open('P');const failed=check(await audit(),'400','held');assert(failed.every(r=>r.nominalConflict.dbStatus==='unavailable'));
 const unavailable=await pop();assert(await unavailable.locator('option[value=db]').isDisabled());assert(await unavailable.locator('option[value=override]').isDisabled());
 await unavailable.getByRole('button',{name:'Cancel'}).click();
 // Genuine production 6s timeout remains in force for this case.
 mode='timeout';await open('P');
 await page.waitForFunction(()=>document.querySelector('[data-nominal-mapping-review]')?.textContent.includes('DB unavailable'),null,{timeout:20000});
 const timedOut=check(await audit(),'400','held');assert(timedOut.every(r=>r.nominalConflict.dbStatus==='unavailable'));
 assert.deepEqual(errors,[]);
 console.log('Nominal authority Chromium: exact DB automatic default, optional override, pending, genuine timeout, failed, missing DB, same pair spelling, two physical uses, cancel/storage, exact DB output restoration, referenced override/reload, changed DB, revision and explicit blank passed.');
}finally{if(release)release();await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
