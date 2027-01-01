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
    table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>', title=x=>table(row(x,'')),
    desc='LAP JOINT FLANGE CL 150', assembly=(code)=>table(row('MESC number','Quantity','Item Description'),row(code,'1',desc));
  const doc=[
   table(row('Carbon steel','Plant'),row('Class no.','11999'),row('Revision letter','P'),row('ASME rating','Class 150'),row('Corrosion allowance','3 mm')),
   table(row('Flanges')),table(row('Short name','Material','Size 1 DN','Component description'),
      row('LJAAA','ASTM A105','-',desc),row('SPCR','ASTM A105','50','Spacer for '+desc)),
   title('Temp instr conn DN 50 Fig.HL DN 150-600'),title('Branch: according to branch table'),assembly('0011111111'),
   title('Temp instr conn DN 50 Fig.HS DN 80-100'),assembly('0011111111'),
   title('Temp instr conn DN 40 Fig.NL DN 150-250'),assembly('0022222222'),
   title('Temp instr conn DN 40 Fig.NS DN 80-100'),assembly('0033333333'),
   title('Temp instr conn DN 50 Fig.HL DN 150-600'),assembly('0033333333'),
   title('Inspection Notes'),assembly('0099999999'),
   title('Temp instr conn DN 15 Fig.A DN 80-100'),table(row(desc,'1',''),row('Spacer for '+desc,'1','0088888888'))
  ].join('');
  z.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+doc+'</w:body></w:document>');
  return Array.from(await z.generateAsync({type:'uint8array'}));
 });
 async function open(file){
  await page.locator('[data-family-page=source]').click();
  await page.locator('#fileInput').setInputFiles(file);
  await page.locator('#family-convert').click();
  await page.locator('#family-next').click({timeout:60000});
 if(!await page.locator('[data-family-page=caps]').isVisible())await page.locator('#family-advanced summary').click();
 await page.locator('[data-family-page=caps]').click();
  await page.locator('[data-caps-family=lap]').click();
 }
 const editor=page.locator('#family-editor'), boxes=editor.locator('section.family-review');
 const ready=()=>editor.getByRole('button',{name:'Download Lap Joint Flanges CSV'});
 async function readDownload(button){const [d]=await Promise.all([page.waitForEvent('download',{timeout:6000}),button.click()]);return fs.readFileSync(await d.path(),'utf8');}
 const precision=()=>editor.getByLabel('Corrosion allowance inch precision').selectOption('2');
 await open({name:'lap-falsifiers.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from(fixture)});
 assert.equal(await boxes.count(),4);
 assert.deepEqual(await boxes.locator('input[inputmode=numeric]').evaluateAll(nodes=>nodes.map(x=>x.value)),['50','40','','15']);
 assert.equal(await boxes.nth(0).locator('li').count(),2);
 assert.equal(await boxes.nth(2).locator('li').count(),2);
 const contents=await editor.innerText();for(const bad of ['0088888888','0099999999','Spacer for'])assert(!contents.includes(bad),bad);
 assert(await ready().isDisabled());
 const policy=page.locator('#family-export-policy');
 await policy.getByText(/CAPS export policy/).first().click();
 const include=policy.getByLabel('Include CAPS component group codes');
 assert(await include.isChecked());
 await include.uncheck();
 assert(await ready().isDisabled());
 await precision();assert(await ready().isDisabled());
 await boxes.nth(0).getByRole('button',{name:'Confirm flange DN'}).click();
 const individual=await readDownload(ready()).catch(async e=>{console.error(await editor.innerText(),errors);throw e;});
 assert.match(individual,/0011111111/);
 assert.doesNotMatch(individual,/,"FL",/);
 assert.equal(individual.trim().split(/\r?\n/).length,2);
 assert(!individual.includes('0022222222')&&!individual.includes('0033333333'));
 await page.locator('#family-batch-run').click();
 const batch=await readDownload(page.getByRole('button',{name:'Download partial CSV'}));assert.match(batch,/0011111111/);assert(!batch.includes('0022222222'));
 assert.doesNotMatch(batch,/,"FL",/);
 await include.check();
 assert.equal(await page.getByRole('button',{name:'Download partial CSV'}).count(),0);
 const withGroup=await readDownload(ready());assert.match(withGroup,/,"FL",/);
 await page.locator('#family-batch-run').click();
 const batchWithGroup=await readDownload(page.getByRole('button',{name:'Download partial CSV'}));
 assert.equal(batchWithGroup.trim().split(/\r?\n/)[1],withGroup.trim().split(/\r?\n/)[1]);
 await boxes.nth(0).getByLabel('Size 1 (DN)').fill('40');assert(await ready().isDisabled());
 assert.equal(await page.getByRole('button',{name:'Download partial CSV'}).count(),0);
 await boxes.nth(0).getByLabel('Size 1 (DN)').fill('50');
 await boxes.nth(0).getByRole('button',{name:'Confirm flange DN'}).click();
 const grouping=boxes.nth(0).getByLabel(/Use one MESC-first catalogue row/);
 assert.equal(await grouping.isChecked(),false);
 await grouping.check();
 await boxes.nth(0).getByRole('button',{name:'Confirm flange DN'}).click();
 await page.getByRole('button',{name:'MESC-first (parallel)',exact:true}).click();
 await page.locator('[data-mesc-family=lap]').click();
 const [proof]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-audit').click()]);
 const lapAudit=JSON.parse(fs.readFileSync(await proof.path(),'utf8'));
 assert.equal(lapAudit.rows.filter(r=>r.status==='ready').length,1);
 assert.equal(lapAudit.rows.find(r=>r.status==='ready').lapUses.length,2);
 await page.locator('#mesc-first-setup').click();
 await editor.getByLabel('CAPS export revision').fill('N');
 const revised=await readDownload(ready());
 assert.match(revised,/,"N","LJAAA"/);
 await page.locator('#family-batch-run').click();
 await page.getByText('Lap Joint export revision differs', {exact:false}).first().waitFor({state:'attached'});
 assert(await page.getByRole('button',{name:'Download partial CSV'}).isDisabled());
 assert.deepEqual(errors,[]);
 console.log('Lap Joint browser: header scope, reordered fields, distinct variants, lookalikes, conflicted and missing DN/MESC, and bounded exports verified.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
