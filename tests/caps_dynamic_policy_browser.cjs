/* Private-data-free native DOCX controls for the exact remembered definition. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});
 try{
  const page=await browser.newPage({acceptDownloads:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),base='/Word-to-Table/';
   if(u.hostname!=='localhost'||!u.pathname.startsWith(base))return r.abort();
   const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');
   return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  const url='http://localhost/Word-to-Table/', schema='caps-component-policy/v2';
  await page.goto(url);
  const fixture=opts=>page.evaluate(async opts=>{
   const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
   const c=x=>typeof x==='string'?'<w:tc><w:p><w:r><w:t>'+esc(x)+'</w:t></w:r></w:p></w:tc>':
    '<w:tc><w:tcPr><w:gridSpan w:val="'+x.span+'"/></w:tcPr><w:p><w:r><w:t>'+esc(x.text)+'</w:t></w:r></w:p></w:tc>';
   const row=(...xs)=>'<w:tr>'+xs.map(c).join('')+'</w:tr>',table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>';
   const title=x=>row({text:x,span:4}), header=()=>table(row('',{text:'Nominal pipe size',span:3}),row('','','15','20'),row('Item description','MESC','',''));
   const all=[
    table(row('Test alloy','Plant'),row('Class no.','11000R1'),row('Revision letter',opts.rev||'01'),row('ASME rating','Class 150'),row('Corrosion allowance','1 mm')),
    table(row('DN','Schedule'),row('15','80'),row('20','40'),row('40','30'),row('50','30')),
    table(title('Pipe'),row('','','',''),row('PIPE','Pipe','DN 15-20','ASTM A106-B')),
    table(title('Valves'),row('','','',''),row('VTEST','Flanged test valve','DN 15-20','Body: Grade A')),
    table(title('Miscellaneous'),row('','','',''),row('ORFS','Orifice flange set','DN 15-20','Stable Alloy'),
       row('NEWZ','New component example',opts.range||'DN 15-20',opts.material||'Test alloy A'),
       ...(opts.trim?[row('','','',opts.trim)]:[])),
    table(title('Reducing fittings'),row('','','',''),row('BN3T','Branch fitting thrd','DN 20-50','Stable Alloy'),
       row('NEWB','New branch example',opts.branchRange||'DN 20-50',opts.branchMaterial||'Branch alloy A')),
    header(), table(title('Pipe'),row('Pipe','123456','0001','0002')),
    header(), table(title('Valves'),row('Flanged test valve','770500','0007','0011')),
    table(title('Miscellaneous'),row('Orifice flange set','766691','0007','0011'),row('New component example','987654','0001','0002')),
    table(row('Branch','Run','','pipe','BN3T','NEWB'),row('15','40','-','40','1234567801','1234567802'),row('20','50','-','50','','1234567803'))
   ];
   const z=new JSZip();z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+all.join('')+'<w:p><w:r><w:t>'+esc(opts.note||'baseline')+'</w:t></w:r></w:p></w:body></w:document>');
   return z.generateAsync({type:'base64'});
  },opts);
  const open=async opts=>{
   await page.goto(url);
   await page.getByRole('button',{name:'Docx to CAPS conversion'}).click();
   await page.getByRole('button',{name:'MESC-first (parallel)'}).click();
   await page.getByRole('button',{name:'1. DOCX → HTML',exact:true}).click();
   await page.locator('#fileInput').setInputFiles({name:'dynamic.docx',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture(opts),'base64')});
   await page.locator('#family-convert').click();
   await page.locator('#family-next:enabled').waitFor();
   await page.locator('#family-next').click();
   await page.locator('#mesc-first-precision').selectOption('4');
   await page.locator('[data-mesc-family=all]').click();
   await page.locator('#mesc-first-batch-run').click();
   await page.waitForFunction(()=>!document.querySelector('#mesc-first-export').disabled);
  };
  const audit=async()=>{
   const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
   return JSON.parse(fs.readFileSync(await d.path(),'utf8'));
  };
  const rows=async code=>{
   const a=await audit();
   return a.families.flatMap(f=>f.rows).filter(r=>r.dynamicProposal?.component===code||r.dynamicRule&&JSON.parse(r.dynamicRule.key)[3]===code);
  };
  const check=async(code,status)=>{const list=await rows(code);assert.equal(list.length,2,code);assert(list.every(r=>r.status===status),JSON.stringify(list.map(r=>[r.status,r.reason])));return list;};
  const review=async(code,button)=>{
   await page.getByRole('button',{name:new RegExp('^Review '+code+' · 2 occurrences')}).click();
   const dialog=page.getByRole('dialog',{name:'Review new component '+code});
   assert(await dialog.isVisible());
   await dialog.getByLabel('Schedule applicability').selectOption('none');
   await dialog.getByRole('button',{name:button,exact:true}).click();
   await page.waitForFunction(()=>!document.querySelector('#mesc-first-export').disabled);
  };
  // Legacy v1 entry is deliberately retained but not accepted under v2.
  const oldkey=JSON.stringify(['caps-component-policy/v1','misc','split-misc/v1','NEWZ','New component example']);
  await page.evaluate(({oldkey})=>localStorage.setItem('caps-component-policy/v1',JSON.stringify({schema:'caps-component-policy/v1',policies:{[oldkey]:{schema:'caps-component-policy/v1',scope:'remember',key:oldkey,schedule:'none'}}})),{oldkey});
  await open({});
  let fresh=await check('NEWZ','held');await check('NEWB','held');
  const firstKey=fresh[0].dynamicProposal.key;
  await review('NEWZ','Cancel');await check('NEWZ','held');
  await review('NEWZ','Confirm & remember');await check('NEWZ','ready');
  await review('NEWB','Confirm & remember');await check('NEWB','ready');
  const saved=await page.evaluate(s=>localStorage.getItem(s),schema);
  assert(saved.includes(firstKey.replace(/"/g,'\\"'))||Object.keys(JSON.parse(saved).policies).includes(firstKey));
  assert(!saved.includes('Test alloy A')&&!saved.includes('Branch alloy A')&&!saved.includes('DN 15-20'));
  assert.equal(Object.keys(JSON.parse(saved).policies).length,2);
  // New DOCX hash, replacement file-local facts, same definition.
  await open({note:'different physical source bytes',rev:'02'});await check('NEWZ','ready');await check('NEWB','ready');
  await open({material:'Test alloy B',note:'changed material'});await check('NEWZ','held');await check('NEWB','ready');
  await review('NEWZ','Confirm for this file');await check('NEWZ','ready');
  await open({material:'Test alloy B',note:'material B another Word file'});await check('NEWZ','held');
  await open({range:'DN 10-25',note:'changed range'});await check('NEWZ','held');
  await open({trim:'Trim addition',note:'changed continuation'});await check('NEWZ','held');
  await open({branchMaterial:'Branch alloy B',note:'changed branch material'});await check('NEWB','held');await check('NEWZ','ready');
  await open({branchRange:'DN 15-60',note:'changed branch range'});await check('NEWB','held');
  await open({note:'original definition again'});await check('NEWB','ready');await check('NEWZ','ready');
  assert.deepEqual(errors,[]);
  console.log('R39 native DOCX/browser: legacy v1 rejected; cancel, exact same definition across files, changed material/range/continuation, file-only expiry, reducing material/range, return to original, no raw material persisted, downloads, no browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
