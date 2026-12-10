const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),base='/Word-to-Table/';
   if(u.hostname!=='localhost'||!u.pathname.startsWith(base))return r.abort();
   const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');
   return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404});
  });
  await p.goto('http://localhost/Word-to-Table/');
  await p.getByRole('button',{name:'Docx to CAPS conversion'}).click();
  const fixture=variant=>p.evaluate(async variant=>{
   const xmlCell=x=>typeof x==='string'?'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>':
    '<w:tc><w:tcPr><w:gridSpan w:val="'+x.span+'"/></w:tcPr><w:p><w:r><w:t>'+x.text+'</w:t></w:r></w:p></w:tc>';
   const row=(...xs)=>'<w:tr>'+xs.map(xmlCell).join('')+'</w:tr>', table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>';
   const title=x=>row({text:x,span:4});
   const synthetic=[
    table(row('Test alloy','Plant'),row('Class no.','11000R1'),row('Revision letter','01'),row('ASME rating','Class 150'),row('Corrosion allowance','1 mm')),
    table(row('DN','Schedule'),row('15','80'),row('20',variant==='missing-schedule'?'':'40')),
    table(title('Pipe'),row('','','',''),row('PIPE','Pipe','DN 15','ASTM A106-B'),row('PIPE','Pipe','DN 20&#8209;25','ASTM A106&#8209;B')),
    table(row('',{text:'Nominal pipe size',span:3}),row('','','15',variant==='duplicate-dn'?'15':'20'),row('Item description','MESC','','')),
    ...(variant==='non-adjacent'?[table(row('Other table'))]:[]),
    table(title('Pipe'),row('Pipe','123456 7','001',''),row('Pipe','123456','',variant==='bad-suffix'?'002':'0002'))
   ];
   const z=new JSZip();
   z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+synthetic.join('')+'</w:body></w:document>');
   return z.generateAsync({type:'base64'});
  },variant);
  const open=async variant=>{
   await p.locator('[data-family-page=source]').click();
   await p.locator('#fileInput').setInputFiles({name:'split-pipe.docx',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture(variant),'base64')});
   await p.locator('#family-convert').click();
   await p.locator('#family-next:enabled').waitFor();
   await p.locator('#family-next').click();
   await p.getByLabel('Corrosion allowance in inches').selectOption('2');
   await p.getByRole('button',{name:'Review mapped rows'}).click();
   return p.locator('.family-review').innerText();
  };
  assert.match(await open('positive'),/2 exportable/);
  const pending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Pipe CSV',exact:true}).click();
  const csv=fs.readFileSync(await(await pending).path(),'utf8');
  assert.match(csv,/1234567001/);assert.match(csv,/1234560002/);assert.match(csv,/11000R1/);
  const computed=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const p=CapsFamily.map(s,d,'pipe',{matrixIds:d.matrices.pipe.map(t=>t.id),contextIds:d.contexts.map(t=>t.id),scheduleId:d.schedules[0].id},2);
    const ref=(grade,rev)=>({rows:p.accepted.map((r,i)=>({number:i+2,cells:r.cells.map((v,j)=>j===0?'11000':j===28?grade:j===5?rev:v)}))});
    const marked=CapsFamilyVerify.compare(p,ref('ASTM A106B','01'),'11000');
    const wrong=CapsFamilyVerify.compare(p,ref('ASTM A106C','01'),'11000');
    return {header:p.accepted.map(r=>r.derived.dnHeaderTable),good:[marked.matched,marked.conflicts.length,marked.materialNotation.length],
      wrong:wrong.conflicts.length,unapproved:CapsFamilyVerify.compare(p,ref('ASTM A106B','01')).matched,
      wrongRev:CapsFamilyVerify.compare(p,ref('ASTM A106B','02'),'11000').matched};
  });
  assert.deepEqual(computed,{header:[4,4],good:[2,0,2],wrong:2,unapproved:0,wrongRev:0});
  for(const variant of ['duplicate-dn','non-adjacent'])assert.match(await open(variant),/0 exportable/);
  assert.match(await open('bad-suffix'),/1 exportable .*1 to review/);
  assert.match(await open('missing-schedule'),/1 exportable .*1 to review/);
  assert.deepEqual(errors,[]);console.log('PASS split Pipe CSV, four structural/input negatives, grade boundary, explicit class/revision comparison, source locators');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
