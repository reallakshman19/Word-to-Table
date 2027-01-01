const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM,args:['--no-sandbox']}:{channel:'chrome'});
try{const p=await browser.newPage({acceptDownloads:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',r=>{const u=new URL(r.request().url()),base='/Word-to-Table/';if(u.hostname!=='localhost'||!u.pathname.startsWith(base))return r.abort();const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});});
await p.goto('http://localhost/Word-to-Table/');await p.getByRole('button',{name:'Docx to CAPS conversion'}).click();
async function load(mode){
 const b64=await p.evaluate(async mode=>{
  const cell=x=>typeof x==='string'?'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>':'<w:tc><w:tcPr><w:gridSpan w:val="'+x.span+'"/></w:tcPr><w:p><w:r><w:t>'+x.text+'</w:t></w:r></w:p></w:tc>';
  const row=(...x)=>'<w:tr>'+x.map(cell).join('')+'</w:tr>',table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>',title=x=>row({span:4,text:x});
  const generic=row('TWGEN','Thermowell flgd DN 50',mode==='wrong-dn'?'DN 50-65':'DN 50-50','Generic alloy');
  const parts=[
   table(row('Test alloy','Plant'),row('Class no.','11000R1'),row('Revision letter','01'),row('ASME rating','Class 150'),row('Corrosion allowance','1 mm')),
   table(title('Instruments'),row('','','',''),generic,...(mode==='duplicate-def'?[row('TWALT','Thermowell flgd DN 50','DN 50-50','Other alloy')]:[]),...(mode==='named-priority'?[row('TWNAM','Thermowell flgd DN 50 L=230 mm','-','Named alloy')]:[])),
   table(title('Thermowell flgd DN 50'),row('Length (mm)','MESC number'),row('230','9000000001'),row('305',mode==='duplicate-mesc'?'9000000001':'9000000002'))
  ];
  const z=new JSZip();z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+parts.join('')+'</w:body></w:document>');
  return z.generateAsync({type:'base64'});
 },mode);
 await p.locator('[data-family-page=source]').click();await p.locator('#fileInput').setInputFiles({name:'generic-thermowell-'+mode+'.docx',mimeType:'application/octet-stream',buffer:Buffer.from(b64,'base64')});
 await p.locator('#family-convert').click();await p.locator('#family-next:enabled').waitFor();await p.locator('#family-next').click();await p.locator('#mesc-first-precision').selectOption('4');await p.locator('[data-mesc-family=thermowell]').click();
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#mesc-first-audit').click()]);return JSON.parse(fs.readFileSync(await dl.path()));
}
const counts={};
for(const mode of ['generic-only','named-priority','duplicate-def','duplicate-mesc','wrong-dn']){
 const a=await load(mode),ready=a.rows.filter(r=>r.status==='ready');counts[mode]={ready:ready.length,held:a.rows.filter(r=>r.status==='held').length};
 console.log(mode,JSON.stringify(counts[mode]),ready.map(r=>[r.wordCode,r.cells[6],r.cells[28]]));
 if(mode==='generic-only'){assert.equal(ready.length,2);assert.deepEqual(ready.map(r=>[r.cells[6],r.cells[28]]),[['TWGEN','Generic alloy'],['TWGEN','Generic alloy']]);assert(ready.every(r=>r.fields.find(f=>f.index===6).review?.authority==='automatic-exact-source-rule/v1'));}
 else if(mode==='named-priority'){assert.deepEqual(ready.map(r=>[r.cells[6],r.cells[28]]),[['TWNAM','Named alloy'],['TWGEN','Generic alloy']]);}
 else assert.equal(ready.length,0,mode+' must remain held');
}
assert.deepEqual(errors,[]);console.log('PASS generic-only exact DN, named priority, competing generic definitions, duplicate identity and invalid range');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
