const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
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
  await page.goto('http://localhost/Word-to-Table/');
  await page.getByRole('button',{name:'Docx to CAPS conversion'}).click();
  await page.getByRole('button',{name:'MESC-first (parallel)'}).click();
  assert.match(await page.locator('#mesc-first-status').innerText(),/Load and convert Word/);
  await page.getByRole('button',{name:'1. DOCX → HTML',exact:true}).click();
  await page.locator('#fileInput').setInputFiles('R5.docx');
  await page.locator('#family-convert').click();
  await page.waitForFunction(()=>!document.querySelector('#family-next').disabled,null,{timeout:90000});
  await page.locator('#family-next').click();
  await page.locator('#family-precision').selectOption('4');
  await page.getByRole('button',{name:'MESC-first (parallel)'}).click();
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
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#mesc-first-export').click()]);
  const csv=fs.readFileSync(await download.path(),'utf8');
  assert.match(csv,/7430030181/);assert.match(download.suggestedFilename(),/MESC-first.*\.csv$/);
  await page.locator('[data-mesc-family=reducing]').click();
  assert.match(await page.locator('#mesc-first-status').innerText(),/different MESC table layout/);
  assert.equal(await page.locator('#mesc-first-export').isDisabled(),true);
  await page.getByRole('button',{name:'2. HTML → CAPS',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Run all CAPS subtabs'}).isVisible(),true);
  assert.deepEqual(errors,[]);
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
