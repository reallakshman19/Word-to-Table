const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});
 try{
  const p=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}}), errors=[];p.on('pageerror',e=>errors.push(e.message));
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
    ...(['fitting-nested-schedule','reducing-nested-schedule'].includes(variant)
      ?['<w:tbl><w:tr><w:tc><w:p/>'+table(row('DN','Schedule'),row('15','160'),row('20','160'))+'<w:p/></w:tc></w:tr></w:tbl>']
      :[table(row('DN','Schedule'),row('15',['fitting-placeholder','reducing-placeholder'].includes(variant)?'&#8211;':'80'),
        row('20',['missing-schedule','fitting-missing-schedule'].includes(variant)?'':'40'),
        ...(['branch-ranges','branch-overlap'].includes(variant)?[row('25',''),row('40','30'),row('50','30')]:[]))]),
    ...(variant==='pipe-ambiguous-schedule'?[table(row('DN','Schedule'),row('15','140'),row('20','160'))]:[]),
    table(title('Pipe'),row('','','',''),row('PIPE','Pipe','DN 15','ASTM A106-B'),row('PIPE','Pipe','DN 20&#8209;25','ASTM A106&#8209;B'),...(variant==='pipe-overlap'?[row('PIP2','Pipe','DN 15','Test overlap alloy')]:[])),
    table(title('Flanges'),row('','','',''),
     row('BLFL','Blind flange','DN 15&#8209;20','ASTM A182-F55'),
     row('WNFL','Welding neck flange','DN 15&#8209;20','ASTM A105'),
     row('LJFL','Lap joint flange','-','ASTM A105'),
     ...(variant==='duplicate-definition'?[row('WNF2','Welding neck flange','DN 15','ASTM A105')]:[])),
    ...(variant.startsWith('fitting-')?[table(title('Fittings'),row('','','',''),
      row('CAPB','Cap bw','DN 15&#8209;20','ASTM A234&#8209;WPB'),row('E45B','Elbow 45 deg LR bw','DN 15&#8209;20','Alloy B'),
      ...(variant==='fitting-conflict'?[row('CAPZ','Cap bw','DN 15','Alloy C')]:[])),
      ...(variant==='fitting-two-schedules'?[table(row('DN','Schedule'),row('15','100'),row('20','100'))]:[])]:[]),
    ...(['branch-ranges','branch-overlap'].includes(variant)?[table(title('Reducing fittings'),row('','','',''),
      row('BN3T','Branch fitting thrd','DN 20&#8209;50','ASTM A105'),
      row('BRSB','Branch outlet bw','DN 20&#8209;50','ASTM A105'),...(variant==='branch-overlap'?[row('BRSB','Branch outlet bw','DN 50','Test overlap branch alloy')]:[]))]:[]),
    ...(variant.startsWith('reducing-')?[table(title('Reducing fittings'),row('','','',''),
      row('RECB','Reducer concentric bw','DN 20&#8209;25','ASTM A234&#8209;WPB'),
      row('REEB','Reducer eccentric bw','DN 20&#8209;25','ASTM A234&#8209;WPB'),
      row('TERB','Tee reducing bw','DN 20&#8209;25','ASTM A234&#8209;WPB'),
      ...(variant==='reducing-conflict'?[row('RECB','Reducer concentric bw','DN 20','ASTM A105')]:[]))]:[]),
    ...(variant.startsWith('valve-')?[table(title('Valves'),row('','','',''),
      row('VTEST','Flanged test valve','DN 15&#8209;20','Body: Grade A'),
      row('','','','Trim: Grade B'),
      ...(variant==='valve-trim-conflict'?[row('','','','Trim: Grade C')]:[]),
      ...(variant==='valve-definition-conflict'?[row('VOTHER','Flanged test valve','DN 15','Body: Grade D')]:[]),
      row('MTEST','Modular test valve','DN 20','Body: Grade E'),
      row('','','','Trim: Grade F'))]:[]),
    ...(variant.startsWith('tw-')?[table(title('Instruments'),row('','','',''),
        row('TWGEN','Thermowell flgd DN 50','DN 50&#8209;50','Test Alloy'),...(variant==='tw-generic-overlap'?[row('TWGEN2','Thermowell flgd DN 50','DN 50&#8209;50','Test other generic alloy')]:[]),
        row('TWA','Thermowell flgd DN 50 L=230 mm','&#8209;&#8209;&#8209;','Test Alloy'),
        row('TWB','Thermowell flgd DN 50 L=255 mm','&#8209;','Test Alloy'),
        ...(variant==='tw-duplicate'?[row('TWALT','Thermowell flgd DN 50 L=255 mm','-','Different Alloy')]:[]))]:[]),
    ...(variant.startsWith('misc-')?[table(title('Miscellaneous'),row('','','',''),
        row('ORFS','Orifice flange set','DN 15&#8209;20','Test Alloy 1'),
        row('STBT','Studbolt with nuts','-','Test Alloy 9'),
        row('GKSW','Gasket spiral wound','DN 15&#8209;20','Test Alloy 2'),
        row('','','','Test ring detail'),
        ...(variant==='misc-definition-conflict'?[row('GKSW','Gasket spiral wound','DN 20','Test Alloy 3')]:[]))]:[]),
    table(row('',{text:'Nominal pipe size',span:3}),row('','','15',variant==='duplicate-dn'?'15':'20'),row('Item description','MESC','','')),
    ...(variant==='non-adjacent'?[table(row('Other table'))]:[]),
    table(title('Pipe'),row('Pipe','123456 7','001',''),row('Pipe','123456','',variant==='bad-suffix'?'002':'0002')),
    ...(variant==='flange-gap'?[table(row('Unrelated table'))]:[]),
    ...(variant==='flange-boundary'?[table(row('ALTERNATIVE PIPING COMPONENTS'))]:[]),
    table(title('Flanges'),row('Welding neck flange','123455','0001',''),row('Blind flange','123454','',variant==='flange-bad-suffix'?'002':'0002'),
     row('Lap joint flange','123453','','')),
    ...(variant==='fitting-gap'?[table(row('Unrelated table'))]:[]),
    ...(variant==='fitting-boundary'?[table(row('ALTERNATIVE PIPING COMPONENTS'))]:[]),
    ...(variant.startsWith('fitting-')?[table(title('Fittings'),row('Cap bw','763017','0001',''),
     row('Elbow 45 deg LR bw','763034','',variant==='fitting-bad-suffix'?'002':'0002'),
     row('Cap thrd','760518','',''))]:[]),
    ...(variant.startsWith('reducing-')?[table(row('Run','x',variant==='reducing-wrong-header'?'Other':'Br','RECB','REEB','TERB'),
      row('20','x','15','1234567890',variant==='reducing-short-code'?'123':'1234567891','1234567892'),
      row('20','x','20','1234567893','','')),
      table(row('Branch','Run','','pipe','TERB'),row('15','20','-','25','1234567894'))]:[]),
    ...(variant.startsWith('valve-')?[
      ...(variant==='valve-wrong-section'?[table(row('ALTERNATIVE PIPING COMPONENTS'))]:[]),
      table(row('',{text:'Nominal pipe size',span:3}),row('','','15','20'),row('Item description','MESC','','')),
      ...(variant==='valve-header-gap'?[table(row('Different table'))]:[]),
      table(title('Valves'),row('Flanged test valve','770500','0007','0011'),
        row('Modular test valve','77RGET','','B069'))]:[]),
    ...(variant.startsWith('misc-')?[
        table(row('',{text:'Nominal pipe size',span:3}),row('','','15','20'),row('Item description','MESC','','')),
        table(title('Valves'),row('Test valve','770555','0001','0002')),
        ...(variant==='misc-gap'?[table(row('Unrelated table'))]:[]),
        ...(variant==='misc-alternative'?[table(row('ALTERNATIVE PIPING COMPONENTS'))]:[]),
        table(title('Miscellaneous'),
          row('Orifice flange set','766691','0007','0011'),
          row('Gasket spiral wound','854158','',variant==='misc-bad-suffix'?'021':'0021'))]:[]),
    ...(variant.startsWith('tw-')?[
        ...(variant==='tw-alternative'?[table(row('ALTERNATIVE PIPING COMPONENTS'))]:[]),
        table(title('Thermowell flgd DN 50'),row('Length (mm)','MESC number'),
          row('230','9683378211'),row('255','9683378221'),row('305','9683378231'))]:[]),
    ...(['branch-ranges','branch-overlap'].includes(variant)?[table(row('Branch','Run','','pipe','BRSB','BN3T'),
      row('15','50','&#8209;','50','1234567801',''),
      row('15','20','-','40','1234567802',''),
      row('25','50','-','50','','1234567803'))]:[])
   ];
   const z=new JSZip();
   z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+synthetic.join('')+'<w:p><w:r><w:t>Visible field text</w:t></w:r><w:r><w:instrText>DOCPROPERTY Title</w:instrText></w:r></w:p></w:body></w:document>');
   return z.generateAsync({type:'base64'});
  },variant);

  async function open(variant,family){
   await p.locator('[data-family-page=source]').click();
   await p.locator('#fileInput').setInputFiles({name:'overlap-'+variant+'.docx',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture(variant),'base64')});
   await p.locator('#family-convert').click();await p.locator('#family-next:enabled').waitFor();
   await p.locator('#family-next').click();await p.locator('#mesc-first-precision').selectOption('2');
   await p.locator('[data-mesc-family='+family+']').click();
  }
  async function audit(){const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#mesc-first-audit').click()]);return JSON.parse(fs.readFileSync(await d.path()));}
  const out=process.env.CAPS_OVERLAP_EVIDENCE,receipt={};
  for(const [variant,family] of [
   ['pipe-overlap','pipe'],['duplicate-definition','flanges'],['fitting-conflict','fittings'],['valve-definition-conflict','valves'],
   ['misc-definition-conflict','misc'],['reducing-conflict','reducing'],['branch-overlap','reducing'],['tw-duplicate','thermowell'],
   ['tw-generic-overlap','thermowell']
  ]){
   await open(variant,family);const before=await audit(),pending=before.rows.filter(r=>r.definitionReviewKey);
   assert(pending.length>0,variant+' did not expose a common overlap review');
   const pane=p.locator('[data-definition-review]');await pane.getByRole('button',{name:'Review technical conflicts'}).click();const dialog=p.getByRole('dialog',{name:'Technical conflict review — Category / DN'});assert(await dialog.isVisible());assert.equal(await pane.locator('select').count(),pending.length);
   assert.equal(await dialog.getByRole('columnheader',{name:'Suggested material'}).count(),1);
   for(const r of pending){
    const row=dialog.locator('tbody tr').filter({hasText:r.wordCode});const alts=row.locator('[data-conflict-candidate]');
    assert.equal(await alts.count(),r.definitionCandidates.length);
    for(const [i,c] of r.definitionCandidates.entries()){
     assert.equal(await alts.nth(i).getAttribute('data-conflict-candidate'),c.id);
     assert((await alts.nth(i).textContent()).includes(c.material));
     assert.equal(await row.locator('select option').nth(i+1).getAttribute('value'),c.id);
    }
   }
   assert.equal(await pane.locator('select').evaluateAll(es=>es.filter(e=>e.value).length),0);
   assert(await pane.getByRole('button',{name:'Confirm selected Word items'}).isDisabled());
   const r=pending[0],choice=r.definitionCandidates[1],pick=pane.locator('tbody tr').filter({hasText:r.wordCode}).locator('select');
   await pick.selectOption(choice.id);
   if(variant==='pipe-overlap'){
    const trigger=dialog.getByRole('button',{name:'Open selected Word item'});
    await trigger.focus();await p.keyboard.press('Enter');
    const detail=p.getByRole('dialog',{name:'Word source preview'});
    assert(await detail.isVisible());
    for(const key of ['Tab','Tab','Tab','Tab','Shift+Tab','Shift+Tab','Shift+Tab','Shift+Tab']){
     await p.keyboard.press(key);assert(await detail.evaluate(el=>el.contains(document.activeElement)),'Top modal must contain keyboard focus');
    }
    await p.keyboard.press('Escape');await detail.waitFor({state:'hidden'});
    assert(await dialog.isVisible());assert(await trigger.evaluate(el=>document.activeElement===el));assert.equal(await pick.inputValue(),choice.id);
   }
   // Dismissal must not approve, and reopening starts blank.
   await dialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal((await audit()).rows.filter(x=>x.definitionReview).length,0);
   await pane.getByRole('button',{name:'Review technical conflicts'}).click();assert.equal(await pick.inputValue(),'');
   await pick.selectOption(choice.id);await dialog.getByRole('button',{name:'Confirm selected Word items'}).click();
   const after=await audit(),qualified=after.rows.find(x=>x.at.table===r.at.table&&x.at.row===r.at.row&&x.at.column===r.at.column&&x.at.dn===r.at.dn);
   assert.equal(qualified.status,'ready',variant+' '+qualified.reason);
   assert.equal(qualified.definitionReview.candidateId,choice.id);assert.equal(qualified.definitionReview.decisionMode,'category-dn-dropdown');
   assert.equal(qualified.fields.find(f=>f.index===28).sources[0].id,choice.id);
   assert.match(qualified.definitionReview.reference,/User confirmed exact Word item in Category\/DN review/);
   await pane.getByRole('button',{name:'Clear reviewed material choices'}).click();assert.equal((await audit()).rows.filter(x=>x.definitionReview).length,0);
   receipt[variant]={family,pending:pending.length,dn:r.at.dn,branchDn:r.at.branchDn??null,stemLength:r.lengthMm??null,source:choice.materialSource,review:qualified.definitionReview};
   console.log('PASS '+variant+' · '+family+' · exact item selected');
  }
  const engine=await p.evaluate(()=>{
   const candidates=[{id:'a',value:'Value A'},{id:'b',value:'Value B'},{id:'c',value:'Value C'}];
   const review=CapsConflictReview.control(candidates),readOnly=CapsConflictReview.control(candidates,{selectable:false});
   let duplicate=false;try{CapsConflictReview.normalize([candidates[0],candidates[0]])}catch{duplicate=true;}
   return {blank:review.select.value,labels:review.options.map(x=>x.letter),readOnly:readOnly.select===null,duplicate};
  });
  assert.deepEqual(engine,{blank:'',labels:['A','B','C'],readOnly:true,duplicate:true});
  // The exact same panel and decision registry work from the classic review, not just MESC-first.
  await open('fitting-conflict','fittings');
  if(!await p.locator('[data-family-page=caps]').isVisible())await p.locator('#family-advanced summary').click();
  await p.locator('[data-family-page=caps]').click();await p.locator('[data-caps-family=fittings]').click();
  if(await p.getByRole('button',{name:'Continue to Fittings mapping',exact:true}).count())await p.getByRole('button',{name:'Continue to Fittings mapping',exact:true}).click();
  await p.getByRole('button',{name:'Review mapped rows',exact:true}).click();
  const classic=p.locator('#family-caps [data-definition-review]');
  await classic.getByRole('button',{name:'Review technical conflicts'}).click();assert.equal(await classic.locator('select').count(),1);
  await classic.locator('select').selectOption({index:1});await classic.getByRole('button',{name:'Confirm selected Word items'}).click();
  assert.match(await p.locator('.family-review').innerText(),/^2 exportable/);
  await classic.getByRole('button',{name:'Clear reviewed material choices'}).click();assert.match(await p.locator('.family-review').innerText(),/^1 exportable/);
  receipt.classic='same chooser confirms and clears exact source selection';
  assert.deepEqual(errors,[]);
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'schema-controls.json'),JSON.stringify(receipt,null,2));}
  console.log('PASS common category/DN overlap chooser across seven component families, classic and MESC-first; zero page errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
