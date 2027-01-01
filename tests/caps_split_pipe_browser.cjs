const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch(process.env.CAPS_CHROMIUM?{executablePath:process.env.CAPS_CHROMIUM}:{channel:'chrome'});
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
    ...(['fitting-nested-schedule','reducing-nested-schedule'].includes(variant)
      ?['<w:tbl><w:tr><w:tc><w:p/>'+table(row('DN','Schedule'),row('15','160'),row('20','160'))+'<w:p/></w:tc></w:tr></w:tbl>']
      :[table(row('DN','Schedule'),row('15',['fitting-placeholder','reducing-placeholder'].includes(variant)?'&#8211;':'80'),
        row('20',['missing-schedule','fitting-missing-schedule'].includes(variant)?'':'40'),
        ...(variant==='branch-ranges'?[row('25',''),row('40','30'),row('50','30')]:[]))]),
    ...(variant==='pipe-ambiguous-schedule'?[table(row('DN','Schedule'),row('15','140'),row('20','160'))]:[]),
    table(title('Pipe'),row('','','',''),row('PIPE','Pipe','DN 15','ASTM A106-B'),row('PIPE','Pipe','DN 20&#8209;25','ASTM A106&#8209;B')),
    table(title('Flanges'),row('','','',''),
     row('BLFL','Blind flange','DN 15&#8209;20','ASTM A182-F55'),
     row('WNFL','Welding neck flange','DN 15&#8209;20','ASTM A105'),
     row('LJFL','Lap joint flange','-','ASTM A105'),
     ...(variant==='duplicate-definition'?[row('WNF2','Welding neck flange','DN 15','ASTM A105')]:[])),
    ...(variant.startsWith('fitting-')?[table(title('Fittings'),row('','','',''),
      row('CAPB','Cap bw','DN 15&#8209;20','ASTM A234&#8209;WPB'),row('E45B','Elbow 45 deg LR bw','DN 15&#8209;20','Alloy B'),
      ...(variant==='fitting-conflict'?[row('CAPZ','Cap bw','DN 15','Alloy C')]:[])),
      ...(variant==='fitting-two-schedules'?[table(row('DN','Schedule'),row('15','100'),row('20','100'))]:[])]:[]),
    ...(variant==='branch-ranges'?[table(title('Reducing fittings'),row('','','',''),
      row('BN3T','Branch fitting thrd','DN 20&#8209;50','ASTM A105'),
      row('BRSB','Branch outlet bw','DN 20&#8209;50','ASTM A105'))]:[]),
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
        row('TWGEN','Thermowell flgd DN 50','DN 50&#8209;50','Test Alloy'),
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
    ...(variant==='branch-ranges'?[table(row('Branch','Run','','pipe','BRSB','BN3T'),
      row('15','50','&#8209;','50','1234567801',''),
      row('15','20','-','40','1234567802',''),
      row('25','50','-','50','','1234567803'))]:[])
   ];
   const z=new JSZip();
   z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+synthetic.join('')+'<w:p><w:r><w:t>Visible field text</w:t></w:r><w:r><w:instrText>DOCPROPERTY Title</w:instrText></w:r></w:p></w:body></w:document>');
   return z.generateAsync({type:'base64'});
  },variant);
  const open=async variant=>{
   await p.locator('[data-family-page=source]').click();
   await p.locator('#fileInput').setInputFiles({name:'split-pipe.docx',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture(variant),'base64')});
   await p.locator('#family-convert').click();
   await p.locator('#family-next:enabled').waitFor();
   await p.locator('#family-next').click();
 if(!await p.locator('[data-family-page=caps]').isVisible())await p.locator('#family-advanced summary').click();
 await p.locator('[data-family-page=caps]').click();
   const continueMapping=p.getByRole('button',{name:/^Continue to (?:Pipe|Flanges|Fittings|Reducing Fittings) mapping$/});
   if(await continueMapping.count())await continueMapping.click();
   await p.getByLabel('Corrosion allowance in inches').selectOption('2');
   await p.getByRole('button',{name:'Review mapped rows'}).click();
   return p.locator('.family-review').innerText();
  };
  assert.match(await open('positive'),/2 exportable/);
  const pending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Pipe CSV',exact:true}).click();
  const csv=fs.readFileSync(await(await pending).path(),'utf8');
  assert.match(csv,/1234567001/);assert.match(csv,/1234560002/);assert.match(csv,/11000R1/);
  const exactButton=name=>p.getByRole('button',{name,exact:true});
  await exactButton('Back to Pipe sources').click();
  await exactButton('Save Pipe source setup').click();
  await exactButton('Change MESC / DN matrix').click();
  await p.getByRole('searchbox',{name:'Search preserved Word tables'}).fill('Table 1');
  assert.match(await p.getByRole('group',{name:'Choose MESC / DN matrix'}).innerText(),/Not recognized/);
  assert.equal(await exactButton('Use Table 1').count(),0);
  await exactButton('Close table picker').click();
  await exactButton('Continue to Pipe mapping').click();
  await p.getByText('Customize rows and DN columns for Table 6',{exact:true}).click();
  await p.getByLabel('Last Word data row').fill('2');
  await exactButton('Apply Pipe range').click();
  assert.equal(await exactButton('Download Pipe CSV').count(),0);
  await exactButton('Review mapped rows').click();
  assert.match(await p.locator('.family-review').innerText(),/^1 exportable/);
  assert.match(await p.locator('.family-review').innerText(),/2 matrix cells outside/);
  const narrowed=p.waitForEvent('download');await exactButton('Download Pipe CSV').click();
  const scopedCsv=fs.readFileSync(await(await narrowed).path(),'utf8');
  assert.match(scopedCsv,/1234567001/);assert.doesNotMatch(scopedCsv,/1234560002/);
  const computed=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const p=CapsFamily.map(s,d,'pipe',{matrixIds:d.matrices.pipe.map(t=>t.id),contextIds:d.contexts.map(t=>t.id),scheduleId:d.schedules[0].id},2);
    const ref=(grade,rev)=>({rows:p.accepted.map((r,i)=>({number:i+2,cells:r.cells.map((v,j)=>j===0?'11000':j===28?grade:j===5?rev:v)}))});
    const marked=CapsFamilyVerify.compare(p,ref('ASTM A106B','01'),'11000');
    const wrong=CapsFamilyVerify.compare(p,ref('ASTM A106C','01'),'11000');
    return {header:p.accepted.map(r=>r.derived.dnHeaderTable),good:[marked.matched,marked.referenceOverlaps,marked.conflicts.length,marked.materialNotation.length],
      wrong:wrong.conflicts.length,unapproved:CapsFamilyVerify.compare(p,ref('ASTM A106B','01')).matched,
      wrongRev:CapsFamilyVerify.compare(p,ref('ASTM A106B','02'),'11000').matched};
  });
  assert.deepEqual(computed,{header:[5,5],good:[0,2,0,2],wrong:2,unapproved:0,wrongRev:0});
  assert.match(await open('pipe-ambiguous-schedule'),/0 exportable/);
  await exactButton('Back to Pipe sources').click();
  await exactButton('Use saved Pipe setup').click();
  assert.match(await p.getByRole('region',{name:'Choose Pipe sources'}).innerText(),/did not resolve dn \/ schedule uniquely.*No sources changed/);
  await exactButton('Change DN / schedule').click();
  await exactButton('Use Table 2').click();
  await exactButton('Continue to Pipe mapping').click();await exactButton('Review mapped rows').click();
  assert.match(await p.locator('.family-review').innerText(),/^2 exportable/);
  for(const variant of ['duplicate-dn','non-adjacent'])assert.match(await open(variant),/0 exportable/);
  assert.match(await open('bad-suffix'),/1 exportable .*1 to review/);
  assert.match(await open('missing-schedule'),/1 exportable .*1 to review/);
  async function flange(variant){
    await open(variant);
    await p.locator('[data-caps-family=flanges]').click();
    if(await exactButton('Continue to Flanges mapping').count())await exactButton('Continue to Flanges mapping').click();
    await p.getByRole('button',{name:'Review mapped rows'}).click();
    return p.locator('.family-review').innerText();
  }
  assert.match(await flange('positive'),/2 exportable/);
  await exactButton('Back to Flanges sources').click();
  const flangeSources=p.getByRole('region',{name:'Choose Flanges sources'});
  assert.match(await flangeSources.innerText(),/split-header Flanges layout does not use a DN \/ schedule table/);
  assert.equal(await flangeSources.getByRole('button',{name:'Change DN / schedule'}).count(),0);
  await exactButton('Save Flanges source setup').click();
  assert.ok(await p.evaluate(()=>localStorage.getItem('caps-flanges-source-setup/v1')));
  await exactButton('Change Part definitions').click();
  await exactButton('Remove Table 4').click();
  await exactButton('Continue to Flanges mapping').click();
  await exactButton('Review mapped rows').click();
  assert.equal(await exactButton('Download Flanges CSV').isDisabled(),true);
  await exactButton('Back to Flanges sources').click();
  await exactButton('Use saved Flanges setup').click();
  assert.match(await flangeSources.innerText(),/matched uniquely/);
  await exactButton('Continue to Flanges mapping').click();
  await p.getByText('Customize rows and DN columns for Table 7',{exact:true}).click();
  await p.getByLabel('DN 20',{exact:true}).uncheck();
  await exactButton('Apply Flanges range').click();
  assert.equal(await exactButton('Download Flanges CSV').count(),0);
  await exactButton('Review mapped rows').click();
  assert.match(await p.locator('.family-review').innerText(),/^1 exportable/);
  assert.match(await p.locator('.family-review').innerText(),/3 matrix cells outside/);

  const flDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Flanges CSV',exact:true}).click();
  const flCsv=fs.readFileSync(await(await flDownload).path(),'utf8');
  assert.match(flCsv,/WNFL.*Welding neck flange/);
  const flangeProof=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    // Trying to pass Pipe's schedule explicitly cannot contaminate Flanges.
    const result=CapsFamily.map(s,d,'flanges',{matrixIds:d.matrices.flanges.map(x=>x.id),
      contextIds:d.contexts.filter(x=>x.family==='flanges').map(x=>x.id),scheduleId:d.schedules[0].id},2);
    return result.accepted.map(r=>[r.cells[6],r.cells[16],r.cells[17],r.cells[26],r.at.table,r.context.table,
      r.derived.dnHeaderTable,r.derived.scheduleTable,r.derived.schedule]);
  });
  assert.deepEqual(flangeProof,[['WNFL',null,null,'1234550001',7,4,5,null,null],['BLFL',null,null,'1234540002',7,4,5,null,null]]);
  for(const variant of ['flange-gap','flange-boundary','duplicate-dn','non-adjacent'])assert.match(await flange(variant),/0 exportable/);
  for(const variant of ['flange-bad-suffix','duplicate-definition'])assert.match(await flange(variant),/1 exportable .*1 to review/);
  async function fitting(variant){
    await open(variant);
    await p.locator('[data-caps-family=fittings]').click();
    if(await exactButton('Continue to Fittings mapping').count())await exactButton('Continue to Fittings mapping').click();
    await p.getByRole('button',{name:'Review mapped rows'}).click();
    return p.locator('.family-review').innerText();
  }
  assert.match(await fitting('fitting-positive'),/2 exportable/);
  const fittingPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Fittings CSV',exact:true}).click();
  const fittingCsv=fs.readFileSync(await(await fittingPending).path(),'utf8');
  assert.match(fittingCsv,/CAPB.*Cap bw.*"80","80".*7630170001/);
  assert.match(fittingCsv,/E45B.*Elbow 45 deg LR bw.*"40","40".*7630340002/);
  assert.doesNotMatch(fittingCsv,/Cap thrd/);
  const fittingProof=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const f=CapsFamily.map(s,d,'fittings',{matrixIds:d.matrices.fittings.map(t=>t.id),contextIds:d.contexts.map(t=>t.id),
      scheduleId:CapsFamily.schedulesFor(d,'fittings')[0].id},2);
    const ref=grade=>({rows:f.accepted.map((r,i)=>({number:i+2,cells:r.cells.map((v,j)=>j===28&&i===0?grade:v)}))});
    const spell=CapsFamilyVerify.compare(f,ref('ASTM A234WPB'));
    const other=CapsFamilyVerify.compare(f,ref('ASTM A234WPC'));
    return {path:f.accepted.map(r=>[r.at.table,r.context.table,r.derived.dnHeaderTable,r.derived.scheduleTable]),
      spell:[spell.conflicts.length,spell.materialNotation.length],other:other.conflicts.length};
  });
  assert.deepEqual(fittingProof,{path:[[9,5,6,2],[9,5,6,2]],spell:[0,1],other:1});
  for(const variant of ['fitting-gap','fitting-boundary','fitting-two-schedules'])assert.match(await fitting(variant),/0 exportable/);
  for(const variant of ['fitting-bad-suffix','fitting-missing-schedule','fitting-conflict'])
    assert.match(await fitting(variant),/1 exportable .*1 to review/);
  assert.match(await fitting('fitting-placeholder'),/1 exportable .*1 to review/);
  await fitting('fitting-positive');
  await exactButton('Back to Fittings sources').click();
  await exactButton('Change DN / schedule').click();
  await exactButton('Remove Table 2').click();
  await exactButton('Continue to Fittings mapping').click();
  await exactButton('Review mapped rows').click();
  assert.equal(await exactButton('Download Fittings CSV').isDisabled(),true);
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await p.getByRole('button',{name:'2. HTML to CAPS',exact:true}).click();
  await p.locator('#pipeline-search').fill('unique schedule');
  assert.match(await p.locator('#pipeline-rows').innerText(),/Needs input.*unique schedule/s);
  await p.locator('#pipeline-search').fill('');
  assert.match(await fitting('fitting-nested-schedule'),/0 exportable/);
  const nested=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    return [d.schedules.length,d.matrices.fittings.length,CapsFamily.schedulesFor(d,'fittings').length];
  });
  assert.deepEqual(nested,[1,1,0]);
  async function reducing(variant){
    await open(variant);
    await p.locator('[data-caps-family=reducing]').click();
    if(await exactButton('Continue to Reducing Fittings mapping').count())await exactButton('Continue to Reducing Fittings mapping').click();
    // These legacy falsifiers intentionally exercise the explicit-off profile.
    const range=p.getByRole('checkbox',{name:/Expand run ranges/});
    if(await range.count()){assert.equal(await range.isChecked(),true,'Fresh Classic range setting defaults on');await range.uncheck();}
    await p.getByRole('button',{name:'Review mapped rows'}).click();
    return p.locator('.family-review').innerText();
  }
  // The audited structural resolver now accounts for the additional physical TERB
  // range cell, formerly omitted by the restricted branch-code vocabulary.
  assert.match(await reducing('reducing-positive'),/3 exportable .*2 to review/);
  const reducingSourceIssues=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const sel={matrixIds:d.matrices.reducing.map(t=>t.id),contextIds:d.contexts.filter(t=>t.family==='reducing').map(t=>t.id),
      scheduleId:CapsFamily.schedulesFor(d,'reducing')[0]?.id};
    return CapsFamily.map(s,d,'reducing',sel,2).issues.map(i=>[i.source?.raw,i.reason]);
  });
  assert.deepEqual(reducingSourceIssues,[
    ['1234567893','Branch DN must be smaller than run DN for this reducing profile.'],
    ['1234567894','Run range needs explicit expansion using the selected DN schedule table.']
  ]);
  const rPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Reducing Fittings CSV',exact:true}).click();
  const rCsv=fs.readFileSync(await(await rPending).path(),'utf8');
  assert.match(rCsv,/RECB.*"40","40","80","80".*1234567890.*A234/);
  assert.doesNotMatch(rCsv,/123456789[34]/);
  const reducingScope=p.locator('#family-editor details').filter({hasText:/^Customize run and branch DN for Table/}).first();
  await reducingScope.locator('summary').click();
  await reducingScope.getByLabel('Run DN filter').fill('20');
  await reducingScope.getByLabel('Branch DN filter').fill('15');
  await reducingScope.getByRole('button',{name:'Apply Reducing Fittings range',exact:true}).click();
  assert.equal(await exactButton('Download Reducing Fittings CSV').count(),0);
  await exactButton('Review mapped rows').click();
  assert.match(await p.locator('.family-review').innerText(),/^3 exportable/);
  await reducingScope.getByLabel('Run DN filter').fill('15');
  await reducingScope.getByRole('button',{name:'Apply Reducing Fittings range',exact:true}).click();
  await exactButton('Review mapped rows').click();
  assert.equal(await exactButton('Download Reducing Fittings CSV').isDisabled(),true);
  assert.equal(await p.getByRole('checkbox',{name:/Expand run ranges/}).isChecked(),false);
  const scopeComparison=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const selection={matrixIds:d.matrices.reducing.map(t=>t.id),contextIds:d.contexts.filter(t=>t.family==='reducing').map(t=>t.id),
      scheduleId:CapsFamily.schedulesFor(d,'reducing')[0].id};
    const full=CapsFamily.map(s,d,'reducing',selection,2), matrix=d.matrices.reducing[0];
    const scoped=CapsFamily.map(s,d,'reducing',{...selection,reducingScope:{[matrix.id]:{first:2,last:3,run:'15',branch:'15'}}},2);
    const rows=full.accepted.map((r,i)=>({number:i+2,cells:[...r.cells]}));
    const unrelated=[...rows[0].cells];unrelated[26]='9999999999';rows.push({number:99,cells:unrelated});
    const m=CapsFamilyVerify.compare(scoped,{rows},'',new Map(full.accepted.map(r=>[r.key,r.at])));
    return {outside:m.outsideSelection.length,missing:m.missing.map(x=>x.referenceRow)};
  });
  assert.deepEqual(scopeComparison,{outside:3,missing:[99]});
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await p.getByRole('button',{name:'2. HTML to CAPS',exact:true}).click();
  await p.locator('#pipeline-filter').selectOption('excluded');
  await p.locator('#pipeline-search').fill('Outside selected scope');
  assert.match(await p.locator('#pipeline-rows').innerText(),/Outside selected scope/);
  await p.locator('#pipeline-search').fill('');
  await p.locator('#pipeline-filter').selectOption('action');

  for(const variant of ['reducing-conflict','reducing-short-code'])assert.match(await reducing(variant),/2 exportable .*3 to review/);
  for(const variant of ['reducing-wrong-header','reducing-placeholder','reducing-nested-schedule'])assert.match(await reducing(variant),/0 exportable/);
  assert.match(await reducing('branch-ranges'),/1 exportable .*2 to review/);
  assert.match(await p.locator('[data-reducing-headers]').innerText(),/Branch DN A.*Run min DN B.*Run max DN D.*BRSB E, BN3T F/);
  const expand=p.getByLabel('Expand run ranges using only the DNs listed in the selected schedule table');
  await p.getByRole('button',{name:'Preview run-range expansion'}).click();
  const preview=p.locator('[aria-label="Run-range comparison"]');
  assert.match(await preview.innerText(),/1 without expansion; 3 with expansion. 2 added, 0 removed/);
  assert.equal(await expand.isChecked(),false);
  assert.match(await p.locator('.family-review').filter({has:p.getByRole('heading',{name:/1 exportable/})}).innerText(),/1 exportable/);
  await preview.getByRole('button',{name:'Enable run-range expansion'}).click();
  assert.equal(await expand.isChecked(),true);
  assert.equal(await preview.isVisible(),false);
  await p.getByRole('button',{name:'Review mapped rows'}).click();
  assert.match(await p.locator('.family-review').innerText(),/3 exportable .*2 to review/);
  const branchPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Reducing Fittings CSV',exact:true}).click();
  const branchCsv=fs.readFileSync(await(await branchPending).path(),'utf8');
  assert.equal((branchCsv.match(/1234567802/g)||[]).length,2);
  assert.doesNotMatch(branchCsv,/1234567803/);
  const downloadDraft=async(scope,format)=>{
    const pending=p.waitForEvent('download');
    await scope.getByRole('button',{name:'Download draft CAPS '+format,exact:true}).click();
    const file=await pending;
    assert.match(file.suggestedFilename(),new RegExp('DRAFT-do-not-import[.]'+format.toLowerCase()+'$'));
    return fs.readFileSync(await file.path());
  };
  const draftPanel=p.locator('.family-review').getByRole('region',{name:'Draft CAPS export'});
  assert.match(await draftPanel.innerText(),/1 additional row has.*columns S and T are blank/s);
  const draftCsv=(await downloadDraft(draftPanel,'CSV')).toString('utf8');
  assert.ok(draftCsv.startsWith(branchCsv));
  const heldLine=draftCsv.trimEnd().split('\r\n').at(-1);
  assert.match(heldLine,/"BN3T".*"30","30",,{8}"1234567803"/);
  const draftWorkbook=await downloadDraft(draftPanel,'XLSX');
  const sheet=await p.evaluate(async bytes=>{
    const z=await JSZip.loadAsync(Uint8Array.from(bytes));
    return {rows:await z.file('xl/worksheets/sheet1.xml').async('string'),
      workbook:await z.file('xl/workbook.xml').async('string')};
  },[...draftWorkbook]);
  assert.match(sheet.workbook,/name="DRAFT - Do not import"/);
  assert.match(sheet.rows,/<c r="S5"\/><c r="T5"\/>/);
  await p.getByRole('button',{name:'Run classic batch'}).click();
  const batchDraft=p.locator('#family-batch-results').getByRole('region',{name:'Draft CAPS export'});
  assert.match((await downloadDraft(batchDraft,'CSV')).toString('utf8'),/1234567803/);
  const branchProof=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
    const result=CapsFamily.map(s,d,'reducing',{matrixIds:d.matrices.reducing.map(m=>m.id),
      contextIds:d.contexts.map(c=>c.id),scheduleId:CapsFamily.schedulesFor(d,'reducing')[0].id,expandRanges:true},2);
    const settings={...result.selection,branchSchedules:{[result.branchScheduleNeeds[0].key]:
      {value:'80',reference:'Test engineering reference, revision 01'}}};
    const map=(source=s)=>CapsFamily.map(source,d,'reducing',settings,2);
    const amended=map();
    const changedRevision=map({...s,classIdentity:{...s.classIdentity,classRevision:'02'}});
    const changedSource=map({...s,revision:'different-document-digest'});
    const changedHtml=map({...s,htmlSha256:'different-html-digest'});
    return {contexts:d.contexts.filter(c=>c.family==='reducing').length,
      expanded:result.accepted.filter(r=>r.derived.runRange.expanded).map(r=>[r.cells[12],r.cells[14],r.cells[16],r.cells[18]]),
      issues:result.issues.map(r=>r.reason),recovered:amended.accepted.filter(r=>r.derived.branchScheduleInput).length,
      remaining:amended.issues.map(r=>r.reason),
      stale:[changedRevision,changedSource,changedHtml].map(x=>x.accepted.some(r=>r.derived.branchScheduleInput))};
  });
  assert.deepEqual(branchProof,{contexts:1,expanded:[[20,15,'40','80'],[40,15,'30','80']],
    issues:['No unique schedule in Word for run DN 25.','Schedule missing in source for branch DN 25.'],
    recovered:1,remaining:['No unique schedule in Word for run DN 25.'],stale:[false,false,false]});
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  const panel=p.locator('#branch-schedule-form');
  const bs=panel.getByLabel('BN3T branch DN 25 schedule');
  const ref=panel.getByLabel('BN3T branch DN 25 engineering reference');
  assert.equal(await panel.locator('fieldset').count(),1);
  assert.equal(await bs.inputValue(),'');
  await bs.fill('80');
  await panel.getByRole('button',{name:'Apply confirmed branch schedules'}).click();
  assert.match(await panel.locator('[role=status]').innerText(),/Add the engineering reference/);
  await ref.fill('Test engineering reference, revision 01');
  await panel.getByRole('button',{name:'Apply confirmed branch schedules'}).click();
  await panel.getByRole('button',{name:'Go to Reducing Fittings'}).click();
  await p.getByRole('button',{name:'Review mapped rows'}).click();
  assert.match(await p.locator('.family-review').innerText(),/4 exportable .*1 to review/);
  const approvedPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Reducing Fittings CSV',exact:true}).click();
  const approvedCsv=fs.readFileSync(await(await approvedPending).path(),'utf8');
  assert.match(approvedCsv,/BN3T.*"30","30","80","80".*1234567803/);
  assert.equal(await draftPanel.count(),0);
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await bs.fill('');
  await ref.fill('');
  await panel.getByRole('button',{name:'Apply confirmed branch schedules'}).click();
  await panel.getByRole('button',{name:'Go to Reducing Fittings'}).click();
  assert.equal(await p.getByRole('button',{name:'Download Reducing Fittings CSV',exact:true}).count(),0);
  await p.getByRole('button',{name:'Review mapped rows'}).click();
  assert.match(await p.locator('.family-review').innerText(),/3 exportable .*2 to review/);
  await open('missing-schedule');
  const batch=p.locator('#family-batch-results');
  await p.getByRole('button',{name:'Run classic batch'}).click();
  await p.getByRole('button',{name:'Download partial CSV'}).waitFor();
  assert.equal(await batch.locator('tr').count(),11);
  const resolver=batch.getByRole('region',{name:'Resolve and export'});
  await resolver.getByRole('heading',{name:'Resolve & Export'}).waitFor();
  assert.match(await resolver.innerText(),/3 rows ready for this CSV/);
  assert.match(await resolver.innerText(),/Workbook comparison · no reference loaded/);
  assert.match(await p.locator('#family-batch-status').innerText(),/Rechecked 10 subtabs; reused 0 unchanged/);
  await p.getByRole('button',{name:'Run classic batch'}).click();
  await p.getByRole('button',{name:'Download partial CSV'}).waitFor();
  assert.match(await p.locator('#family-batch-status').innerText(),/Rechecked 0 subtabs; reused 10 unchanged/);
  // This fixture lists a flange definition and a matrix stem, but no assembly item with a full MESC.
  const lapRow=batch.getByRole('row').filter({has:p.getByRole('button',{name:'2.7 Lap Joint Flanges',exact:true})});
  assert.deepEqual(await lapRow.getByRole('cell').allTextContents(),
      ['2.7 Lap Joint Flanges','0','0','No matching source']);
  const csvPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download partial CSV'}).click();
  const batchCsv=fs.readFileSync(await(await csvPending).path(),'utf8');
  assert.equal(batchCsv.trimEnd().split(/\r?\n/).length,4); // Header + one Pipe + two Flanges.
  assert.match(batchCsv,/1234567001/);assert.doesNotMatch(batchCsv,/1234560002/);
  assert.match(batchCsv,/1234550001/);assert.match(batchCsv,/1234540002/);
  const auditPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download batch audit'}).click();
  const receipt=JSON.parse(fs.readFileSync(await(await auditPending).path(),'utf8'));
  assert.equal(receipt.output.rows,3);assert.match(receipt.output.sha256,/^[a-f0-9]{64}$/);
  assert.equal(receipt.entries.find(x=>x.family==='pipe').result.issues.length,1);
  assert.equal(receipt.entries.find(x=>x.family==='lap').state,'absent');
  assert.ok(receipt.combined.accepted.every(row=>row.family!=='lap'));
  assert.ok(receipt.combined.accepted.every(row=>row.sources[0].at.table));
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await p.getByRole('button',{name:'1. DOCX to HTML',exact:true}).click();
  const pipeline=p.locator('#pipeline-rows');
  assert.match(await pipeline.innerText(),/Not converted.*Word field instructions/s);
  await pipeline.getByRole('button',{name:'Open Word source audit',exact:true}).first().click();
  assert.equal(await p.locator('#family-source').isVisible(),true);
  assert.match(await p.locator('#word-preserve-results').innerText(),/Word field instructions/);
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await p.getByRole('button',{name:'2. HTML to CAPS',exact:true}).click();
  await p.locator('#pipeline-search').fill('unique schedule');
  assert.match(await pipeline.innerText(),/Needs input.*unique schedule/s);
  await pipeline.getByRole('button',{name:'Open Pipe',exact:true}).click();
  assert.equal(await p.locator('#family-caps').isVisible(),true);
  assert.equal(await p.locator('#family-editor details[open][data-batch-source-table]').count(),1);
  await p.getByRole('button',{name:'3. Audit',exact:true}).click();
  await p.locator('#pipeline-search').fill('1234550001');
  await p.getByRole('button',{name:'3. CSV export',exact:true}).click();
  assert.match(await pipeline.innerText(),/Exported.*1234550001.*CSV row 3/s);
  await pipeline.locator('ol > li').filter({hasText:/Exported.*CSV row 3/}).getByText('Trace fields and sources',{exact:true}).click();
  await pipeline.getByText(/Join the Word MESC stem and suffix/).first().waitFor();
  const pipelinePending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download pipeline audit',exact:true}).click();
  const pipelineReceipt=JSON.parse(fs.readFileSync(await(await pipelinePending).path(),'utf8'));
  const admission=await p.evaluate(()=>{
    const audit=CapsPipelineAudit.build({run:WordPreservationUI.get(),source:null,admissionError:'Structure not admitted'});
    return {omitted:audit.counts.word.omitted,review:audit.counts.mapping.review,files:audit.files.length};
  });
  assert.deepEqual(admission,{omitted:pipelineReceipt.counts.word.omitted,review:1,files:0});
  const layoutProof=await p.evaluate(()=>{
    let id=0;
    const make=(part,paragraph,leaf,extra={})=>({id:String(++id),part,path:'/root[1]/p['+paragraph+']/r['+id+']/'+leaf+'[1]',
      kind:'exception',status:'not-converted',...extra});
    const field=(part,p,cmd,cacheStatus='preserved',complete=true)=>[
      make(part,p,'fldChar',{xml:'<w:fldChar w:fldCharType="begin"/>'}),
      make(part,p,'instrText',{xml:'<w:instrText> '+cmd+' </w:instrText>'}),
      make(part,p,'fldChar',{xml:'<w:fldChar w:fldCharType="separate"/>'}),
      make(part,p,'t',{text:'4',kind:'text',status:cacheStatus}),
      ...(complete?[make(part,p,'fldChar',{xml:'<w:fldChar w:fldCharType="end"/>'})]:[])
    ];
    const dispositions=[...field('word/header1.xml',1,'PAGE'),...field('word/footer2.xml',1,'NUMPAGES'),
      ...field('word/header1.xml',2,'DOCPROPERTY Rating'),...field('word/document.xml',1,'PAGE'),
      ...field('word/header1.xml',3,'PAGE','not-converted'),...field('word/header1.xml',4,'PAGE','preserved',false),
      make('word/footnotes.xml',1,'separator',{reason:'Unsupported Word object: separator.'}),
      make('word/document.xml',2,'separator',{reason:'Unsupported Word object: separator.'})];
    const x=CapsPipelineAudit.build({run:{report:{dispositions,assets:[]}},source:null});
    const layout=x.items.filter(r=>r.layout);
    return [layout.length,x.counts.word.omitted,layout.filter(r=>r.layout.type==='page-field').length,
      layout.filter(r=>r.layout.type==='note-separator').length,new Set(layout.map(r=>r.layout.group)).size];
  });
  assert.deepEqual(layoutProof,[9,26,8,1,3]);
  assert.equal(pipelineReceipt.referenceSha,null);
  assert.equal(pipelineReceipt.counts.csv.exported,3);
  assert.ok(pipelineReceipt.counts.word.omitted>0);
  assert.equal(pipelineReceipt.items.find(x=>x.csvRow===3&&x.scope==='batch').fields.find(f=>f.index===26).sources.length,2);
  const markedPending=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download pipeline-highlighted Word copy',exact:true}).click();
  const marked=await markedPending;
  assert.match(marked.suggestedFilename(),/CAPS-pipeline-review\.docx$/);
  const colored=await p.evaluate(async base64=>{
    const doc=await JSZip.loadAsync(base64,{base64:true});
    return doc.file('word/document.xml').async('string');
  },fs.readFileSync(await marked.path()).toString('base64'));
  assert.match(colored,/<w:highlight w:val="green"\s*\/?/);
  assert.match(colored,/<w:highlight w:val="yellow"\s*\/?/);
  await p.locator('[data-family-page=caps]').click();
  if(await exactButton('Continue to Pipe mapping').count())await exactButton('Continue to Pipe mapping').click();
  await p.getByLabel('Corrosion allowance in inches').selectOption('3');
  assert.equal(await p.getByRole('button',{name:'Download partial CSV'}).count(),0);
  await p.getByRole('button',{name:'Run classic batch'}).click();
  await p.getByRole('button',{name:'Download partial CSV'}).waitFor();
  assert.match(await p.locator('#family-batch-status').innerText(),/Rechecked 10 subtabs; reused 0 unchanged/);
  await p.locator('[data-caps-family=reducing]').click();
  if(await exactButton('Continue to Reducing Fittings mapping').count())await exactButton('Continue to Reducing Fittings mapping').click();
  const invalidateRange=p.getByLabel('Expand run ranges using only the DNs listed in the selected schedule table');
  assert.equal(await invalidateRange.isChecked(),true);await invalidateRange.uncheck();
  assert.equal(await p.getByRole('button',{name:'Download partial CSV'}).count(),0);
  await p.getByRole('button',{name:'Run classic batch'}).click();
  await p.getByRole('button',{name:'Download partial CSV'}).waitFor();
  assert.match(await p.locator('#family-batch-status').innerText(),/Rechecked 1 subtabs; reused 9 unchanged/);
  await p.locator('[data-family-page=source]').click();
  await p.locator('#fileInput').setInputFiles({name:'replacement.docx',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture('positive'),'base64')});
  await p.locator('[data-family-page=caps]').click();
  assert.equal(await batch.locator('button').count(),0);
  assert.equal(await p.getByRole('button',{name:'Run classic batch'}).isDisabled(),true);
  async function valveEvidence(variant){
    await open(variant);
    await p.locator('[data-caps-family=valves]').click();
    await p.getByRole('button',{name:'Review mapped rows'}).click();
    return p.evaluate(async()=>{
      const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
      const r=CapsFamily.map(s,d,'valves',{matrixIds:d.matrices.valves.map(t=>t.id),contextIds:d.contexts.map(t=>t.id)},2);
      return {rows:r.accepted.map(r=>[r.cells[6],r.cells[12],r.cells[16],r.cells[26],r.cells[28],
        r.fields.find(f=>f.index===28)?.supporting?.find(x=>x.label==='Valve trim (included in AC)')?.value??null]),
        trimEvidence:r.accepted.map(row=>row.fields.find(f=>f.index===28)?.supporting??[]),
        held:r.issues.filter(x=>x.code==='valve-alphanumeric-identifier').map(x=>[x.component,x.dn,x.mesc]),
        issues:r.issues.map(x=>x.reason)};
    });
  }
  const liveValves=await valveEvidence('valve-positive');
  assert.deepEqual(liveValves.rows,[
    ['VTEST',15,null,'7705000007','Body: Grade A\nTrim: Grade B','Trim: Grade B'],
    ['VTEST',20,null,'7705000011','Body: Grade A\nTrim: Grade B','Trim: Grade B']]);
  assert.deepEqual(liveValves.held,[['MTEST',20,'77RGETB069']]);
  assert.match(await p.getByText(/^Word sources:/).innerText(),/1 matrix tables, 1 definition tables/);
  const heldValves=p.locator('details').filter({has:p.getByText('1 Word valve IDs not exported',{exact:true})}).last();
  await heldValves.locator('summary').click();
  assert.match(await heldValves.innerText(),/MTEST.*DN 20.*77RGETB069/);
  assert.equal(await heldValves.getByRole('button',{name:'Open Word identifier'}).count(),1);
  const searchValves=p.getByLabel('Find valve by short name, DN or MESC');
  await searchValves.fill('DN 15');
  assert.match(await p.locator('.family-review').innerText(),/1 of 2 exportable valves shown/);
  await searchValves.fill('7705000007');
  const firstValve=p.locator('.family-review tr:visible').last();
  await firstValve.getByText('See Word evidence',{exact:true}).click();
  assert.match(await firstValve.innerText(),/Trim: Grade B.*Included in column AC/);
  assert.equal(await firstValve.getByRole('button',{name:'Open Word body material'}).count(),1);
  assert.equal(await firstValve.getByRole('button',{name:'Open Word MESC suffix'}).count(),1);
  await firstValve.getByRole('button',{name:'Open Word MESC suffix'}).click();
  const valveSource=p.getByRole('dialog',{name:'Word source preview'});
  assert.equal(await valveSource.locator('[data-source-highlight]').textContent(),'0007');
  assert.match(await valveSource.locator('.word-source-content').innerText(),/770500/);
  assert.match(await valveSource.locator('.word-source-context').innerText(),/Nominal pipe size.*15.*20.*Item description/s);
  await valveSource.getByRole('button',{name:'Close',exact:true}).click();
  await valveSource.waitFor({state:'detached'});
  assert.equal(await searchValves.inputValue(),'7705000007');
  const valveDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Valves CSV',exact:true}).click();
  const exportedValves=fs.readFileSync(await(await valveDownload).path(),'utf8');
  assert.match(exportedValves,/7705000007/);
  assert.match(exportedValves,/7705000011/);
  assert.equal((exportedValves.match(/Trim: Grade B/g)||[]).length,2);assert.doesNotMatch(exportedValves,/77RGETB069/);
  const valveScope=p.getByLabel('Limit export to DN');
  await valveScope.selectOption('15');
  const valveReview=p.locator('.family-review');
  assert.match(await valveReview.innerText(),/^1 exportable/);
  assert.match(await valveReview.innerText(),/1 Valve source entries outside selected bundles or export DN/);
  assert.match(await valveReview.innerText(),/1 Word valve IDs not exported/);
  const limitedDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Valves CSV',exact:true}).click();
  const limited=fs.readFileSync(await(await limitedDownload).path(),'utf8');
  assert.match(limited,/7705000007/);
  assert.doesNotMatch(limited,/7705000011|77RGETB069/);
  await valveScope.selectOption('');
  assert.match(await valveReview.innerText(),/^2 exportable/);
  const valveSources=p.getByText(/^Word sources:/);
  await valveSources.click();
  const includeValve=p.getByRole('checkbox',{name:/Include Valve matrix/});
  await includeValve.uncheck();
  assert.match(await valveReview.innerText(),/^0 exportable/);
  assert.match(await valveReview.innerText(),/1 Word valve IDs not exported/);
  assert.ok(await p.getByRole('button',{name:'Download Valves CSV',exact:true}).isDisabled());
  await includeValve.check();
  assert.match(await valveReview.innerText(),/^2 exportable/);
  const conflictingTrim=await valveEvidence('valve-trim-conflict');
  assert.equal(conflictingTrim.rows.length,2);
  // Retain all literal material fragments without choosing between multiple explicit trim labels.
  assert.ok(conflictingTrim.rows.every(r=>r[4]==='Body: Grade A\nTrim: Grade B\nTrim: Grade C'));
  assert.ok(conflictingTrim.trimEvidence.every(items=>['Trim: Grade B','Trim: Grade C'].every(value=>
    items.some(x=>x.value===value&&x.includedInOutput===true&&x.source?.id))));
  assert.equal(conflictingTrim.issues.filter(v=>v.includes('Multiple explicit Word trim entries retained literally')).length,2);
  assert.equal((await valveEvidence('valve-definition-conflict')).rows.length,1);
  assert.equal((await valveEvidence('valve-header-gap')).rows.length,0);
  assert.equal((await valveEvidence('valve-wrong-section')).rows.length,0);
  console.log('PASS R5 valve dialect: exact split IDs, body and exact trim in AC, ambiguous material and trim, heading and section isolation.');
  async function miscEvidence(variant){
    await open(variant);
    await p.locator('[data-caps-family=misc]').click();
    return p.evaluate(async()=>{
      const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
      const r=CapsFamily.map(s,d,'misc',{matrixIds:d.matrices.misc.map(t=>t.id),contextIds:d.contexts.filter(t=>t.family==='misc').map(t=>t.id)},2);
      return {rows:r.accepted.map(x=>[x.cells[6],x.cells[12],x.cells.slice(16,20),x.cells[26],x.cells[28],
        x.fields.find(f=>f.index===28)?.supporting?.[0]?.value??null]),
        blank:r.excluded.filter(x=>x.code==='no-mesc-listed').length};
    });
  }
  const misc=await miscEvidence('misc-positive');
  assert.deepEqual(misc.rows,[
    ['ORFS',15,[null,null,null,null],'7666910007','Test Alloy 1',null],
    ['ORFS',20,[null,null,null,null],'7666910011','Test Alloy 1',null],
    ['GKSW',20,[null,null,null,null],'8541580021','Test Alloy 2\nTest ring detail','Test ring detail']]);
  assert.equal(misc.blank,1);
  const wordSources=p.getByRole('region',{name:'Standard Miscellaneous Word sources'});
  assert.match(await wordSources.innerText(),/MESC matrix: Table .*DN header: Table/);
  assert.match(await wordSources.innerText(),/No schedule needed/);
  assert.equal(await p.getByLabel('Schedule source').isVisible(),false);
  await p.getByRole('button',{name:'Review mapped rows'}).click();
  assert.match(await wordSources.innerText(),/1 mapped row refers/);
  const gasketLink=wordSources.getByRole('button',{name:/Open gasket detail in Word/});
  assert.equal(await gasketLink.count(),1);
  await gasketLink.click();
  const gasketSource=p.getByRole('dialog',{name:'Word source preview'});
  assert.equal(await gasketSource.isVisible(),true);
  assert.match(await gasketSource.locator('.word-source-content').innerText(),/Test ring detail/);
  assert.ok(await p.locator('#family-caps').isVisible());
  await gasketSource.getByRole('button',{name:'Close',exact:true}).click();
  await gasketSource.waitFor({state:'detached'});
  assert.equal(await gasketLink.count(),1);
  const miscDownload=p.waitForEvent('download');
  await p.getByRole('button',{name:'Download Miscellaneous CSV',exact:true}).click();
  const miscCsv=fs.readFileSync(await(await miscDownload).path(),'utf8');assert.match(miscCsv,/Test Alloy 2\nTest ring detail/);assert.doesNotMatch(miscCsv,/STBT/);
  for(const kind of ['bad-suffix','definition-conflict'])
    assert.equal((await miscEvidence('misc-'+kind)).rows.length,2);
  for(const kind of ['gap','alternative'])
    assert.equal((await miscEvidence('misc-'+kind)).rows.length,0);
  console.log('PASS Split Miscellaneous: literal IDs, blank schedules, ring evidence, unrelated table, Alternative section, malformed suffix and conflicting definitions.');
  async function compactThermowell(variant){
    await open(variant);
    await p.locator('[data-caps-family=thermowell]').click();
    return p.evaluate(async()=>{
      const x=WordPreservationUI.get(),s=await CapsExplicit.readSource(x.converted.html,x.report),d=CapsFamily.discover(s);
      const r=CapsFamily.map(s,d,'thermowell',{matrixIds:d.matrices.thermowell.map(t=>t.id),
        contextIds:d.contexts.filter(t=>t.family==='thermowell').map(t=>t.id)},2);
      const ref=r.accepted.map((a,i)=>({number:i+2,cells:[...a.cells]}));
      if(ref[1])ref[1].cells[6]='WRONG';
      const v=CapsFamilyVerify.compare(r,{rows:ref});
      return {rows:r.accepted.map(t=>[t.cells[6],t.derived.stemLengthMm,t.cells[26]]),
        held:r.issues.filter(x=>x.code==='thermowell-short-code-unresolved').map(x=>[x.stemLengthMm,x.notExported.length]),
        verify:[v.matched,v.missing.length,v.extra.length,v.conflicts.map(c=>c.differences)]};
    });
  }
  const tw=await compactThermowell('tw-positive');
  assert.deepEqual(tw.rows,[['TWA',230,'9683378211'],['TWB',255,'9683378221'],['TWGEN',305,'9683378231']]);
  assert.deepEqual(tw.held,[]);
  assert.deepEqual(tw.verify,[2,0,0,[[{field:'Short name',source:'TWB',reference:'WRONG'}]]]);
  const twCard=p.getByRole('region',{name:'Thermowell Word sources and short codes'});
  await p.getByRole('button',{name:'Review mapped rows',exact:true}).click();
  const heldTw=twCard.getByRole('group',{name:/305 mm/});
  await heldTw.getByText('Automatic generic Word short code: TWGEN').waitFor();
  assert.equal(await heldTw.getByLabel('Approved short code').inputValue(),'');
  assert.equal(await twCard.getByRole('group',{name:/255 mm/}).getByLabel('Approved short code').count(),0);
  await heldTw.getByLabel('Approved short code').fill('TWC');
  await heldTw.getByRole('button',{name:'Confirm short code'}).click();
  await heldTw.getByText(/approved source reference/).waitFor();
  await heldTw.getByLabel('Approved source reference').fill('Fixture approval, section 1');
  await heldTw.getByRole('button',{name:'Confirm short code'}).click();
  await heldTw.getByText('Approved input: TWC | Fixture approval, section 1').waitFor();
  assert.match(await p.locator('.family-review').innerText(),/^3 exportable/);
  await heldTw.getByRole('button',{name:'Remove approval'}).click();
  assert.match(await p.locator('.family-review').innerText(),/^3 exportable/);
  await heldTw.getByText('Automatic generic Word short code: TWGEN').waitFor();
  const twDup=await compactThermowell('tw-duplicate');
  assert.deepEqual(twDup.rows,[['TWA',230,'9683378211'],['TWGEN',305,'9683378231']]);
  assert.deepEqual(twDup.held,[[255,7]]);
  assert.equal((await compactThermowell('tw-alternative')).rows.length,0);
  console.log('PASS Compact thermowell: named priority and exact generic DN match; duplicate and Alternative definitions are not guessed; Verify isolates short-code discrepancy.');
  const smart=await p.evaluate(()=>{
    const flange='Std bolt set flange Joint with PE x PE Lining', alias='Std bolt set flange Joint with PE x Roto Lining',
      spacer='Std bolt set blind/spacer With PE x PE Lining';
    const spec='9683378211', key=g=>CapsFamily.compactKey(g,500,24,'1¼',300,spec);
    const v=(group,title)=>({group,title,key:key(group),pipe:500,mm:300,mesc:spec,missingLength:true});
    const source={variants:[v('flange',flange),v('flange',alias),v('spacer',spacer)]};
    const ref=(title,code,n,{inch='12',rev='01',rating='300',diameter='1 1/ 4'}={})=>{
      const cells=Array(30).fill('');
      Object.assign(cells,{0:'31422',4:rating,5:rev,6:'STB1',7:code,9:'Studbolt with nuts',10:title,
        11:'OT',20:'500',22:diameter,23:'300',24:inch,25:'24',26:spec});
      return {number:n,cells};
    };
    const a=ref(flange,'BSFT',2), b=ref(spacer,'BSST',3);
    const propose=rows=>CapsFamilyVerify.boltSuggestions(source,{rows},'31422','01',300);
    const ok=propose([a,b]);
    const names=r=>r.proposals.map(x=>[x.field,x.value]);
    return {ok:names(ok),holds:ok.holds,dup:names(propose([a,b,ref(alias,'BSFT',4)])),
      conflict:names(propose([a,ref(spacer,'BSST',3,{inch:'12½'})])),
      wrongRevision:names(propose([ref(flange,'BSFT',2,{rev:'02'}),b])),
      wrongDiameter:names(propose([ref(flange,'BSFT',2,{diameter:'1 1/2'}),b]))};
  });
  assert.deepEqual(smart.ok,[['labels','Std bolt set flange Joint with PE x PE Lining'],['short','STB1'],
    ['codes','BSFT'],['codes','BSST'],['lengths','12']]);
  assert.deepEqual(smart.holds,[]);
  for(const k of ['dup','wrongRevision','wrongDiameter']){
    assert.equal(smart[k].some(([f])=>f==='labels'||f==='lengths'),false);
  }
  assert.equal(smart.conflict.some(([f])=>f==='lengths'),false);
  console.log('PASS Smart Fill: only exact group, revision and physical matches; duplicate or inconsistent nominal lengths withheld.');
  const collision=await p.evaluate(()=>{
    const make=(key,{dn=50,branch=null,material='A',short='TEST'}={})=>{
      const cells=Array(30).fill(null);
      Object.assign(cells,{6:short,12:dn,14:branch,26:'1234560001',28:material});
      return {key,cells,at:{table:1,row:1},context:{table:2,row:1}};
    };
    const wrap=(family,...accepted)=>({family,result:{accepted}});
    const a=make('a'), b=make('b',{dn:80}), c=make('c',{branch:25}), d=make('d',{dn:80,material:'B'});
    const b1=make(CapsFamily.boltKey('standard','variant one',50,'1234560001'));
    const b2=make(CapsFamily.boltKey('standard','variant two',50,'1234560001'));
    const x=CapsFamily.consolidate([wrap('pipe',a,b),wrap('flanges',a,d),wrap('reducing',c),wrap('standard',b1,b2)]);
    return [x.accepted.length,x.accepted[0].sources.length,x.duplicates.length,x.conflicts.length,x.conflicts[0].sources.length];
  });
  assert.deepEqual(collision,[4,2,1,1,2]);
  console.log('PASS batch and pipeline audit: partial CSV, stage separation, Word locator, field trace, highlight, stale inputs and duplicate/variant handling');
  assert.deepEqual(errors,[]);console.log('PASS split Pipe and Flanges CSVs, structural/input negatives, schedule isolation, grade boundary, explicit class/revision comparison, source locators');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
