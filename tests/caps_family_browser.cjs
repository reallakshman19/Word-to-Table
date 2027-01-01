const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.XY_SITE_ROOT||'prototype');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),base='/Word-to-Table/';
  if(u.hostname!=='localhost'||!u.pathname.startsWith(base))return r.abort();
  const f=path.resolve(root,decodeURIComponent(u.pathname.slice(base.length))||'index.html');
  return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html'}):r.fulfill({status:404});
 });
 await p.goto('http://localhost/Word-to-Table/');
 const nps=await p.evaluate(()=>[750,900,1050,1200,751].map(d=>XYCapsDefaults.dn_to_nps_map[d]??null));
 assert.deepEqual(nps,['30','36','42','48',null]);
 await p.getByRole('button',{name:'Docx to CAPS conversion'}).click();
 const sample=await p.evaluate(async()=>{
  const z=new JSZip(),cell=x=>'<w:tc><w:p><w:r><w:t>'+x+'</w:t></w:r></w:p></w:tc>',
    row=(...xs)=>'<w:tr>'+xs.map(cell).join('')+'</w:tr>',table=(...rs)=>'<w:tbl>'+rs.join('')+'</w:tbl>';
  const xml=[
   table(row('Carbon steel','Plant'),row('Class no.','11999'),row('Revision letter','P'),row('ASME rating','Class 150'),row('Corrosion allowance','3 mm')),
   table(row('Table of Schedules')),table(row('DN','Schedule')),table(row('15','160'),row('20','80'),row('25','40'),row('40','20')),
   table(row('Pipes')),table(row('TESTP','PIPE SML BE','DN 15-20','TEST ALLOY')),
   table(row('Flanges')),table(row('BLTEST','BLIND FLANGE CL 150 RF','DN 15-20','TEST STEEL')),
   table(row('Pipes','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),row('PIPE SML BE','0123456','001','-')),
   table(row('Flanges','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),row('BLIND FLANGE CL 150 RF','102345','0001','0002')),
   table(row('Valves')),table(row('VLB1','GATE VLV FLGD','DN 15-15','Body: GRADE-A  Trim: TRIM-A'),
    row('VLB2','GATE VLV FLGD','DN 20-20','Body: GRADE-B  Trim: TRIM-B'),
    row('VLB3','GATE VLV FLGD','DN 25-25','Body: GRADE-C  Trim: TRIM-C'),
    row('VLB4','GATE VLV FLGD','DN 25-25','Body: GRADE-D  Trim: TRIM-D')),
   table(row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','15','20','25'),
    row('GATE VLV FLGD','077001','0001','0002','0003')),
   table(row('Fittings')),table(row('CAPB','CAP SML BW','DN 15-20','GRADE-BW')),
   table(row('Reducing Fittings')),table(row('REDA','REDUCER TEST BW','DN 20-40','GRADE-STD')),
   table(row('Fittings','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),row('CAP SML BW','172345','0001','-')),
   table(row('Run','x','Branch','','REDA'),row('(DN)','','(DN)','',''),row('20','x','15','','1000000001'),row('20','x','10','','1000000002')),
   table(row('Miscellaneous')),table(row('MOB1','ORIFICE FLANGE SET CL 300 RF','DN 15-20','ORIFICE ALLOY'),
    row('MYB1','STRAINER Y-TYPE BW CL 150','DN 15-20','SIEVE ALLOY'),row('MYF1','STRAINER Y-TYPE FL CL 150','DN 15-20','Body: ALLOY  Sieve: SCREEN'),
    row('MGA1','GASKET SPW CL 150','DN 15-20','GASKET ALLOY'),row('MMR1','METERRUN CL 150 LJ/ WN RF','DN 15-20','METER ALLOY'),
    row('MPL1','PLUG HEX. HEAD NPT','DN 15-20','PLUG ALLOY'),row('MUN1','UNMAPPED SPECIAL','DN 15-20','UNKNOWN ALLOY'),
    row('TBOLT','Studbolt with nuts','-','TEST COATED ALLOY'),row('TSTD','Studbolt with nuts','-','TEST OTHER ALLOY')),
   table(row('Miscellaneous','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),
    row('ORIFICE FLANGE SET CL 300 RF','064001','0001','-'),row('STRAINER Y-TYPE BW CL 150','064002','-','0002'),
    row('STRAINER Y-TYPE FL CL 150','064003','0003','-'),row('GASKET SPW CL 150','064004','0004','-'),
    row('METERRUN CL 150 LJ/ WN RF','064005','0005','-'),row('PLUG HEX. HEAD NPT','064006','0006','-'),
    row('UNMAPPED SPECIAL','064007','0007','-')),
   table(row('BOLTING')),
   table(row('Coated boltset test flange')),table(row('DN','nr','inch','x','mm','MESC number')),
   table(row('15','4','&#189;','x','70','0123498781'),row('20','4','&#189;','x','70','0123498781'),
    row('25','4','&#189;','x','999','0123498782')),
   table(row('Coated boltset test blind',''),row('DN','nr','inch','x','mm','MESC number'),
    row('15','8','&#189;','x','70','0123498781')),
   table(row('Std boltset test flange',''),row('DN','nr','inch','x','mm','MESC number'),
    row('15','4','&#189;','x','70','0123498783')),
   table(row('Instruments')),table(
    row('TWGEN','Thermowell flgd DN 50 (NPS2)','DN 50-50','TEST ALLOY'),
    row('TW230','Thermowell flgd DN 50 L=230 mm','DN 50-50','TEST ALLOY'),
    row('TWERR','Thermowell flgd DN 50 (NPS3)','DN 50-50','TEST ALLOY')),
   table(row('Thermowell flgd DN 50 (NPS2)','')),table(row('Length (mm)','MESC number')),
   table(row('230','0123498765'),row('300','0123498766')),
   table(row('Thermowell flgd DN 50 L=230 mm',''),row('Length (mm)','MESC number'),
    row('230','0123498765'),row('231','0123498767')),
   table(row('Thermowell flgd DN 50 (NPS3)',''),row('Length (mm)','MESC number'),row('10','0123498768')),
   table(row('Thermowell flgd DN 50 L=999 mm','')),table(row('Length (in)','MESC number')),table(row('999','0123498769')),
   table(row('ALTERNATIVE COMPONENT MATERIAL DESCRIPTION (SOCKET WELDED)')),
   table(row('Valves')),table(row('VLS1','GATE VLV SW X THRD','DN 15-15','Body: GRADE-S  Trim: TRIM-S'),
    row('VLU1','GATE VLV SW','DN 15-15','Body: GRADE-U  Trim: TRIM-U')),
   table(row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','15'),
    row('GATE VLV SW X THRD','077002','0001'),row('GATE VLV SW','077002','0002')),
   table(row('Fittings')),table(row('CAPS','CAP CL 3000 SW','DN 15-20','GRADE-SW')),
   table(row('Reducing Fittings')),table(row('REDA','REDUCER TEST BW','DN 20-40','GRADE-ALT')),
   table(row('ALTERNATIVE PIPING COMPONENTS (SOCKET WELDED)')),
   table(row('Fittings','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),row('CAP CL 3000 SW','182345','0001','-')),
   table(row('Miscellaneous')),table(row('MALT','ORIFICE FLANGE SET CL 300 RF','DN 15-20','ALTERNATIVE ALLOY')),
   table(row('Miscellaneous','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),
    row('ORIFICE FLANGE SET CL 300 RF','064009','0009','-')),
   table(row('ALTERNATIVE REDUCING/BRANCH COMPONENTS (SOCKET WELDED)')),
   table(row('Branch','Run min.','-','Run max.','','REDA'),row('(DN)','(DN)','','(DN)','',''),row('15','20','-','40','','1000000003'))
  ];
  z.file('word/document.xml','<w:document xmlns:w="'+XYInventory.W+'"><w:body>'+xml.join('')+'</w:body></w:document>');
  return await z.generateAsync({type:'base64'});
 });
 await p.locator('#fileInput').setInputFiles({name:'family-fixture.docx',mimeType:'application/octet-stream',buffer:Buffer.from(sample,'base64')});
 await p.locator('#family-convert').click();await p.locator('#family-next').click();
 if(!await p.locator('[data-family-page=caps]').isVisible())await p.locator('#family-advanced summary').click();
 await p.locator('[data-family-page=caps]').click();
   await p.getByRole('button',{name:'Continue to Pipe mapping'}).click();
 await p.getByText(/^CAPS export policy/).click();
 const lookup=p.getByLabel('Use built-in nominal bolt lengths (column Y)',{exact:true});
 assert.equal(await lookup.isChecked(),false);
 await lookup.check();

 assert.equal(await p.locator('[data-caps-family]').count(),10);
 const precision=p.getByLabel('Corrosion allowance in inches');
 const review=p.getByRole('button',{name:'Review mapped rows'});
 assert.match(await p.locator('#family-precision-status').innerText(),/Word source: 3 mm.*Choose an inch precision/);
 assert.match(await precision.locator('option[value="2"]').innerText(),/0\.12 in/);
 await review.click();
 assert.equal(await precision.evaluate(x=>document.activeElement===x),true);
 assert.match(await p.locator('.family-review').innerText(),/0 exportable.*1 to review.*1 not applicable/);
 assert.match(await p.locator('.family-review').innerText(),/1 otherwise mapped row is waiting/);
 assert.equal(await p.getByRole('button',{name:'Download Pipe CSV'}).isDisabled(),true);
 assert.equal(await p.locator('.family-review li').count(),0);
 await precision.selectOption('2');
 assert.match(await p.locator('#family-precision-status').innerText(),/CSV value: 0\.12 in/);
 assert.equal(await p.locator('.family-export-ready').innerText(),'Download Pipe CSV');
 assert.match(await p.locator('.family-review').innerText(),/1 exportable · 0 to review · 1 not applicable/);
 const downloaded=p.waitForEvent('download');await p.getByRole('button',{name:'Download Pipe CSV'}).click();
 const csv=fs.readFileSync(await(await downloaded).path(),'utf8');
 assert.match(csv,/"0123456001"/);assert.match(csv,/"P","TESTP"/);assert.match(csv,/,3,0\.12,150,/);
 await p.locator('[data-caps-family=flanges]').click();
 await p.getByRole('button',{name:'Continue to Flanges mapping',exact:true}).click();assert.equal(await precision.inputValue(),'2');
 await precision.selectOption('2');await review.click();
 assert.match(await p.locator('.family-review').innerText(),/2 exportable · 0 to review/);
 assert.equal(await p.locator('.family-review td').nth(5).innerText(),'');
 await p.locator('[data-caps-family=fittings]').click();
 await p.getByRole('button',{name:'Continue to Fittings mapping',exact:true}).click();
 await precision.selectOption('2');await review.click();
 assert.match(await p.locator('.family-review').innerText(),/2 exportable · 0 to review/);
 let csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Fittings CSV'}).click();
 const fittings=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(fittings,/"160","160".*"1723450001".*"GRADE-BW"/);
 assert.match(fittings,/,"½",,,{10,}"1823450001".*"GRADE-SW"/);
 await p.getByRole('button',{name:'Back to Fittings sources',exact:true}).click();
 const fittingSources=p.getByRole('region',{name:'Choose Fittings sources'});
 await fittingSources.getByRole('button',{name:'Change DN / schedule',exact:true}).click();
 await fittingSources.getByRole('button',{name:/^Remove Table \d+$/}).click();
 await p.getByRole('button',{name:'Continue to Fittings mapping',exact:true}).click();
 assert.equal(await p.getByRole('button',{name:'Download Fittings CSV'}).count(),0);
 await review.click();
 const swOnly=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Fittings CSV'}).click();
 const swOnlyCsv=fs.readFileSync(await (await swOnly).path(),'utf8');
 assert.doesNotMatch(swOnlyCsv,/1723450001/);
 assert.equal(swOnlyCsv.split(/\r?\n/).filter(line=>line.includes('"1823450001"')).length,1);
 assert.equal(swOnlyCsv.split(/\r?\n/).find(line=>line.includes('"1823450001"')),
   fittings.split(/\r?\n/).find(line=>line.includes('"1823450001"')));
 await p.getByRole('button',{name:'Back to Fittings sources',exact:true}).click();
 await p.getByRole('button',{name:'Use suggested sources',exact:true}).click();
 await p.getByRole('button',{name:'Continue to Fittings mapping',exact:true}).click();
 await p.locator('[data-caps-family=reducing]').click();
 await p.getByRole('button',{name:'Continue to Reducing Fittings mapping',exact:true}).click();
 await precision.selectOption('2');
 const classicRange=p.getByRole('checkbox',{name:/Expand run ranges/});
 assert.equal(await classicRange.isChecked(),true,'Classic default expansion must be on');
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable · 1 to review/);
 await classicRange.uncheck();await review.click();
 assert.match(await p.locator('.family-review').innerText(),/1 exportable · 2 to review/);
 await classicRange.check();await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable · 1 to review/);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Reducing Fittings CSV'}).click();
 const reducing=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(reducing,/,25,"1",15,"½","40","40","160","160".*"1000000003".*"GRADE-ALT"/);
 assert.match(reducing,/,20,"¾",15,"½","80","80","160","160".*"1000000001".*"GRADE-STD"/);
 assert.doesNotMatch(reducing,/1000000002/);
 await p.locator('[data-caps-family=valves]').click();
 assert.equal(await p.getByLabel('Schedule source').count(),0);
 const valveSources=p.locator('#family-editor details').filter({has:p.getByText('Word sources: 2 matrix tables, 2 definition tables',{exact:true})});
 assert.equal(await valveSources.count(),1);
 assert.equal(await valveSources.evaluate(el=>el.open),false);
 await valveSources.locator(':scope > summary').click();
 assert.equal(await valveSources.evaluate(el=>el.open),true);
 assert.match(await valveSources.innerText(),/Standard \| Valves/);
 assert.match(await valveSources.innerText(),/Alternative \| Valves/);
 await valveSources.locator(':scope > summary').click();
 await precision.selectOption('2');await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable · 1 to review/);
 assert.match((await p.locator('.family-review li').allTextContents()).join(' '),/Multiple component definitions/);
 csvDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Download Valves CSV'}).click();
 const valves=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(valves,/"VLB1".*"0770010001".*"Body: GRADE-A  Trim: TRIM-A"/);
 assert.match(valves,/"VLB2".*"0770010002".*"Body: GRADE-B  Trim: TRIM-B"/);
 assert.match(valves,/"VLS1".*"0770020001".*"Body: GRADE-S  Trim: TRIM-S"/);
 assert.match(valves,/"VLU1".*"0770020002".*"Body: GRADE-U  Trim: TRIM-U"/);
 assert.doesNotMatch(valves,/0770010003|,160,|"160"/);
 await p.locator('[data-caps-family=misc]').click();
 assert.match(await p.locator('#family-editor').innerText(),/Standard only/);
 assert.equal(await p.locator('#family-editor fieldset input[type=checkbox]').count(),2);
 assert.doesNotMatch(await p.locator('#family-editor fieldset').first().innerText(),/Alternative/);
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/6 exportable .*1 to review .*7 not applicable/);
 assert.match((await p.locator('.family-review li').allTextContents()).join(' '),/Schedule applicability is not mapped/);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Miscellaneous CSV'}).click();
 const misc=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(misc,/,150,"P","MOB1".*"160","160".*"0640010001"/);
 assert.match(misc,/"MYB1".*"80","80".*"0640020002"/);
 assert.match(misc,/"MYF1".*"0640030003".*"Body: ALLOY  Sieve: SCREEN"/);
 for(const line of misc.split(/\r?\n/).filter(x=>/MYF1|MGA1|MMR1|MPL1/.test(x)))assert.doesNotMatch(line,/"80","80"|"160","160"/);
 assert.doesNotMatch(misc,/MALT|MUN1|0640090009/);
 const schedule=p.getByLabel('Schedule source');
 const priorSchedule=await schedule.inputValue();
 await schedule.selectOption('');
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable .*3 to review .*7 not applicable/);
 assert.equal((await p.locator('.family-review li').allTextContents()).filter(t=>t.includes('No unique schedule')).length,2);
 await schedule.selectOption(priorSchedule);
 await review.click();
 await p.locator('[data-caps-family=thermowell]').click();
 assert.equal(await schedule.count(),0);
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/3 exportable .*3 to review/);
 assert.match(await p.locator('.family-review').innerText(),/Stem length \(mm\)/);
 const thermIssues=(await p.locator('.family-review li').allTextContents()).join(' ');
 assert.match(thermIssues,/no adjacent Length/);assert.match(thermIssues,/agreement with any length/);
 assert.match(thermIssues,/NPS stated in the thermowell title conflicts/);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Flanged Thermowells CSV'}).click();
 const therm=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(therm,/"TWGEN".*"0123498765"/);assert.match(therm,/"TW230".*"0123498765"/);
 assert.doesNotMatch(therm,/012349876[789]/);
 await p.getByText('2.6 Bolting',{exact:true}).click();await p.locator('[data-caps-family=coated]').click();
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/0 exportable .*4 to review/);
 await p.getByLabel('Word studbolt short name').fill('TBOLT');
 await p.getByLabel('Coated boltset test flange CAPS code',{exact:true}).fill('TESTFL');
 await p.getByLabel('Coated boltset test blind CAPS code',{exact:true}).fill('TESTBL');
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable .*0 to review/);
 assert.match((await p.locator('.family-review li').allTextContents()).join(' '),/999 mm: No nominal inch length supplied/);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).click();
 const coatedCsv=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(coatedCsv,/"TBOLT","TESTFL".*"0123498781".*"TEST COATED ALLOY"/);
 assert.match(coatedCsv,/"TBOLT","TESTBL".*"0123498781"/);
 assert.match(coatedCsv,/,"\u00bd",999,,4,"0123498782",/);
 assert.doesNotMatch(coatedCsv,/0123498783/);
 const coatedSetup=p.getByRole('region',{name:'Coated Boltset Source Setup'});
 const coatedFlange=coatedSetup.getByRole('group',{name:'Coated boltset test flange'});
 assert.equal(await coatedFlange.getByRole('button',{name:'Word assembly heading'}).count(),1);
 assert.equal(await coatedFlange.getByRole('button',{name:'Word column headings'}).count(),1);
 const pickCoatedBlind=coatedSetup.getByRole('checkbox',{name:/Include Coated boltset test blind/});
 await pickCoatedBlind.uncheck();
 assert.match(await p.locator('.family-review').innerText(),/3 exportable.*1 Coated Boltset rows from unselected assemblies/s);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).click();
 const scopedCoatedCsv=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(scopedCoatedCsv,/"TESTFL".*"0123498781"/);
 assert.doesNotMatch(scopedCoatedCsv,/"TESTBL"/);
 const physical=await p.evaluate(async()=>{
    const x=WordPreservationUI.get(), source=await CapsExplicit.readSource(x.converted.html,x.report), d=CapsFamily.discover(source);
    const all=CapsFamily.map(source,d,'coated',{matrixIds:d.matrices.coated.map(t=>t.id),contextIds:d.contexts.filter(t=>t.family==='coated').map(t=>t.id),
      studboltCode:'TBOLT',boltCodes:{'Coated boltset test flange':'TESTFL','Coated boltset test blind':'TESTBL'}},2);
    const row=all.accepted.find(z=>z.cells[7]==='TESTBL'), reduced={...all,accepted:all.accepted.filter(z=>z!==row)};
    const omitted=new Map([[row.key,row]]), compare=c=>CapsFamilyVerify.compare(reduced,{rows:[{number:2,cells:c}]},'',omitted);
    const exact=compare(row.cells), wrong=[...row.cells];wrong[25]=Number(wrong[25])+1;
    const different=compare(wrong);
    const mk=(label,table)=>{
      const cells=[...row.cells];cells[10]=label;
      return {...row,cells,key:CapsFamily.boltKey('standard',label,cells[20],cells[26]),at:{...row.at,table},
        derived:{compactKey:CapsFamily.compactKey('flange',cells[20],cells[25],cells[22],cells[23],cells[26])}};
    };
    const omittedWord=mk('Std boltset first flange',2), retainedWord=mk('Std boltset second flange',3);
    const grouped={...all,family:'standard',selection:{compactBolt:{consolidate:true}},accepted:[retainedWord]};
    const paired=wv=>CapsFamilyVerify.compare(grouped,{rows:[{number:2,cells:wv}]},'',new Map([[omittedWord.key,omittedWord]]));
    const relabelled=paired(omittedWord.cells), wrongGroup=[...omittedWord.cells];wrongGroup[25]+=1;
    const rejected=paired(wrongGroup);
    return [exact.outsideSelection.length,exact.missing.length,different.outsideSelection.length,different.missing.length,
      relabelled.scopedRelabels.length,relabelled.missing.length,relabelled.extra.length,relabelled.conflicts.length,
      rejected.scopedRelabels.length,rejected.missing.length,rejected.extra.length];
 });
 assert.deepEqual(physical,[1,0,0,1,1,0,0,0,0,1,1]);
 await pickCoatedBlind.check();
 csvDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).click();
 assert.equal(fs.readFileSync(await(await csvDownload).path(),'utf8'),coatedCsv);
 await p.getByLabel('Coated boltset test blind CAPS code',{exact:true}).fill('TESTFL');
 assert.equal(await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).count(),0);
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/0 exportable .*4 to review/);
 await p.getByLabel('Coated boltset test blind CAPS code',{exact:true}).fill('TESTBL');
 await review.click();
 await p.locator('[data-caps-family=standard]').click();
 assert.equal(await p.getByLabel('Word studbolt short name').inputValue(),'');
 assert.equal(await p.getByLabel('Coated boltset test flange CAPS code',{exact:true}).count(),0);
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/0 exportable .*1 to review/);
 await p.getByLabel('Word studbolt short name').fill('TSTD');
 await p.getByLabel('Std boltset test flange CAPS code',{exact:true}).fill('STDFL');
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/1 exportable .*0 to review/);
 csvDownload=p.waitForEvent('download');
 await p.getByRole('button',{name:'Download Standard Boltsets CSV'}).click();
 const standardCsv=fs.readFileSync(await(await csvDownload).path(),'utf8');
 assert.match(standardCsv,/"TSTD","STDFL".*"0123498783".*"TEST OTHER ALLOY"/);
 assert.doesNotMatch(standardCsv,/0123498781|TEST COATED ALLOY/);
 const standardSetup=p.getByRole('region',{name:'Standard Boltset Source Setup'});
 const standardPick=standardSetup.getByRole('checkbox',{name:/Include Std boltset test flange/});
 await standardPick.uncheck();
 assert.match(await p.locator('.family-review').innerText(),/0 exportable.*1 Standard Boltset rows from unselected assemblies/s);
 assert.equal(await p.getByRole('button',{name:'Download Standard Boltsets CSV'}).isDisabled(),true);
 await standardPick.check();
 csvDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Download Standard Boltsets CSV'}).click();
 assert.equal(fs.readFileSync(await(await csvDownload).path(),'utf8'),standardCsv);
 await p.locator('[data-caps-family=coated]').click();
 assert.equal(await p.getByLabel('Word studbolt short name').inputValue(),'TBOLT');
 await p.getByText('Nominal bolt lengths to complete (1)',{exact:true}).click();
 const boltInput=p.getByLabel('Nominal inch length for 999 mm');
 await boltInput.fill('39.37');await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable .*0 to review/);
 assert.match((await p.locator('.family-review li').allTextContents()).join(' '),/Invalid nominal inch length input/);
 await boltInput.fill('39 1/2');await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable .*0 to review/);
 const entered=p.waitForEvent('download');await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).click();
 assert.match(fs.readFileSync(await(await entered).path(),'utf8'),/,999,"39\u00bd",4,"0123498782",/);
 await p.locator('[data-family-page=verify]').click();
 assert.match(await p.locator('#family-comparison').innerText(),/Coated Boltsets\s+4 exportable/);
 assert.doesNotMatch(await p.locator('#family-comparison').innerText(),/Standard Boltsets\s+1 exportable/);
 const nominalAudit=p.waitForEvent('download');await p.locator('#family-download-receipt').click();
 const rNom=JSON.parse(fs.readFileSync(await(await nominalAudit).path(),'utf8')).families.coated.accepted.find(r=>r.cells[23]===999);
 assert.equal(rNom.derived.boltLengthIn.input,'39 1/2');assert.equal(rNom.derived.boltLengthIn.authority,'user profile');
 await p.locator('[data-family-page=caps]').click();
 await p.getByText('Nominal bolt lengths to complete (1)',{exact:true}).click();
 await boltInput.fill('');await review.click();
 await p.locator('[data-caps-family=standard]').click();await review.click();
 csvDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Download Standard Boltsets CSV'}).click();await csvDownload;
 await p.locator('[data-caps-family=pipe]').click();assert.equal(await precision.inputValue(),'2');
 await p.locator('[data-family-page=verify]').click();assert.match(await p.locator('#family-comparison').innerText(),/Pipe\s+1 exportable · 0 issues · CSV downloaded/);
 const reference=await p.evaluate(async()=>{
    const columns=['Class number','Class Material description','Ca (mm)','Ca (in)','Rating','Rev.','Short name','Short name bolts','Appl code (NOT REQUIRED)','Comp Description','Comp Description bolts','Comp Group(NOT REQUIRED)','Size 1 (DN)','Size 1 (NPS)','Size 2 (DN)','Size 2 (NPS)','Wlth 1 (Schedule / mm)','Wlth 1 (Schedule / in)','Wlth 2 (Schedule / mm)','Wlth 2 (Schedule / in)','Pipe dia (DN)','Pipe dia (NPS)','Bolt dia (in)','Bolt length (mm)','Bolt length (in)','Number of bolts','MESC number','Mat. Code (Not required)','Mat Description','Comp. code  (Not required)'];
    const row=['11999','Carbon steel','3','0.12','150','N','TESTP','','','PIPE SML BE','','PI','15','½','','','160','160','','','','','','','','','0123456001','','TEST ALLOY',''];
    const misc=Array(30).fill('');
    Object.entries({0:'11999',1:'Carbon steel',2:'3',3:'0.12',4:'150',5:'N',6:'MOB1',9:'ORIFICE FLANGE SET CL 300 RF',
      11:'OT',12:'15',13:'½',16:'160',17:'160',26:'0640010001',28:'ORIFICE ALLOY'}).forEach(([i,v])=>misc[i]=v);
    const absent=[...misc];absent[26]='0640010008';
    const bolt=[...misc];bolt[7]='BOLT1';
    const alt=[...misc];alt[9]='PLUG BOSSET SW X THRD';
    const unknown=[...misc];unknown[9]='UNKNOWN OT';
    const zip=new JSZip();
    zip.file('xl/workbook.xml','<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet r:id="rId1"/></sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
    zip.file('xl/worksheets/sheet1.xml','<worksheet><sheetData>'+[columns,row,misc,absent,bolt,alt,unknown].map((r,y)=>'<row r="'+(y+1)+'">'+r.map((v,i)=>'<c r="'+(i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i))+(y+1)+'" t="inlineStr"><is><t>'+v+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>');
    return zip.generateAsync({type:'base64'});
 });
 await p.locator('#family-reference').setInputFiles({name:'reference.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from(reference,'base64')});
 const revisions=p.getByText(/DOCX P vs reference N/);
 await revisions.nth(1).waitFor();assert.equal(await revisions.count(),2);
 assert.match(await p.locator('#family-comparison').innerText(),/1 matched .*0 missing · 0 extra · 0 conflicts/);
 assert.match(await p.locator('#family-comparison').innerText(),/1 boltset and 1 deferred Alternative reference rows excluded; 1 other OT rows not classified/);
 assert.match(await p.locator('#family-comparison').innerText(),/1 matched .*1 missing .*5 extra .*0 conflicts/);

 const auditDownload=p.waitForEvent('download');
 await p.locator('#family-download-receipt').click();
 const audit=JSON.parse(fs.readFileSync(await(await auditDownload).path(),'utf8'));
 const tw=audit.families.thermowell.accepted;
 assert.equal(tw.length,3);
 assert.deepEqual(tw.map(r=>[r.cells[6],r.derived.stemLengthMm]),[['TWGEN',230],['TWGEN',300],['TW230',230]]);
 assert.ok(tw.every(r=>r.cells[11]==='LI'&&r.cells[12]===50&&r.cells.slice(14,26).every(v=>v===null)&&
    r.derived.title&&r.derived.stemLength&&r.derived.headers.every(Boolean)));
 assert.equal(audit.outputs.thermowell.rows,3);
 const bolt=audit.families.coated.accepted;
 assert.equal(new Set(bolt.map(r=>r.key)).size,4);
 const partial=bolt.find(r=>r.cells[26]==='0123498782');
 assert.equal(partial.cells[22],'\u00bd');assert.equal(partial.cells[23],999);assert.equal(partial.cells[24],null);
 assert.equal(partial.derived.boltLengthIn.status,'not-supplied');
 assert.ok(bolt.filter(r=>r!==partial).every(r=>r.cells[26]==='0123498781'&&r.cells[23]===70&&r.cells[24]==='2\u00be'&&
    r.cells.slice(12,20).every(v=>v===null)&&r.derived.variantCode.authority==='user profile'&&r.derived.boltLengthIn.millimetres));
 const std=audit.families.standard.accepted;
 assert.equal(std.length,1);assert.equal(audit.outputs.standard.rows,1);
 assert.equal(JSON.parse(std[0].key)[0],'standard');assert.equal(JSON.parse(bolt[0].key)[0],'coated');
 const decision=audit.families.pipe.corrosion;
 assert.equal(Number(decision.sourceMm),3);assert.equal(decision.inchesPlaces,2);
 assert.equal(decision.rounding,'decimal half-up');assert.equal(decision.outputInches,0.12);
 assert.ok(decision.source);
 const followUp=await p.evaluate(async({reference})=>{
   const original=await JSZip.loadAsync(reference,{base64:true});
   const part='xl/worksheets/sheet1.xml', xml=await original.file(part).async('string');
   const concise=xml.replace('Appl code (NOT REQUIRED)','Appl code').replace('Comp Group(NOT REQUIRED)','Comp Group')
    .replace('Mat. Code (Not required)','Mat. code').replace('Comp. code  (Not required)','Comp. code');
   const open=async text=>{
    original.file(part,text);
    return CapsFamilyVerify.read(new File([await original.generateAsync({type:'uint8array'})],'reference.xlsx'));
   };
   const good=await open(concise);
   let wrong=false;
   try{await open(concise.replace('Class Material description','Wrong material header'));}catch(e){wrong=/supported 30-column/.test(e.message);}
   return {profile:good.profile,rows:good.rows.length,wrong,known:CapsFamily.miscSchedule('GASKET SPW CL 150/300'),
    unknown:CapsFamily.miscSchedule('GASKET OTHER CL 150/300'),incomplete:CapsFamily.miscSchedule('GASKET SPW CL 150/'),
    meterRuns:['METERRUN CL 600 LJ/ WN RF','METERRUN CL 600 WN RF/ WN RF',
      'METERRUN CL 600 SW RF/ WN RF','METERRUN CL 600 WN RF/ WN RTJ','METERRUN CL 600 WN RF/'].map(CapsFamily.miscSchedule)};
 },{reference});
 assert.deepEqual(followUp,{profile:'caps-concise-30/v1',rows:6,wrong:true,known:false,unknown:null,incomplete:null,
   meterRuns:[false,false,null,null,null]});
 await p.locator('[data-family-page=caps]').click();
 await precision.selectOption('3');
 await p.locator('[data-family-page=verify]').click();
 assert.match(await p.locator('#family-comparison').innerText(),/Pipe\s+1 exportable · 0 issues · CSV not downloaded/);
 assert.doesNotMatch(await p.locator('#family-comparison').innerText(),/Reducing Fittings\s+4 exportable/);
 await p.locator('[data-family-page=caps]').click();
 await p.locator('[data-caps-family=reducing]').click();
 assert.equal(await precision.inputValue(),'3');
 assert.equal(await p.getByRole('checkbox',{name:/Expand run ranges/}).isChecked(),true);
 await review.click();
 assert.match(await p.locator('.family-review').innerText(),/4 exportable/);
 await p.locator('[data-family-page=verify]').click();
 await p.getByRole('button',{name:'Open advanced mapping'}).click();
 assert.equal(await p.locator('#conversion-show-all').isVisible(),true);
 await p.getByRole('button',{name:'Open family conversion'}).click();
 assert.equal(await p.locator('#family-reference').isVisible(),true);

 await p.locator('[data-family-page=caps]').click();
 await p.locator('[data-caps-family=coated]').click();
 await p.getByText(/^CAPS export policy/).click();
 await lookup.uncheck();
 const exportCoated=async()=>{
    await review.click();
    const downloading=p.waitForEvent('download');
    await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).click();
    return fs.readFileSync(await(await downloading).path(),'utf8');
 };
 const wordOnly=await exportCoated();
 assert.match(wordOnly,/,"\u00bd",70,,4,"0123498781",/);
 await lookup.check();
 assert.equal(await p.getByRole('button',{name:'Download Coated Boltsets CSV'}).count(),0);
 const configured=await exportCoated();
 assert.match(configured,/,"\u00bd",70,"2\u00be",4,"0123498781",/);
 await p.getByText(/^Review nominal bolt lengths/).click();
 const nominalDecision=p.getByLabel('Nominal decision for 70 mm',{exact:true});
 await nominalDecision.selectOption('override');
 await p.getByLabel('Override inches for 70 mm',{exact:true}).fill('3 1/4');
 assert.match(await exportCoated(),/,"\u00bd",70,,4,"0123498781",/);
 await p.getByLabel('Override reference for 70 mm',{exact:true}).fill('Fixture approval');
 const overridden=await exportCoated();
 assert.match(overridden,/,"\u00bd",70,"3\u00bc",4,"0123498781",/);
 const batchAudit=async()=>{
    await p.getByRole('button',{name:'Run classic batch'}).click();
    const download=p.waitForEvent('download');
    await p.getByRole('button',{name:'Download batch audit'}).click();
    return JSON.parse(fs.readFileSync(await(await download).path(),'utf8'));
 };
 const b=await batchAudit();
 for(const family of ['coated','standard']){
    const v=b.entries.find(e=>e.family===family).result.accepted.find(r=>r.cells[23]===70);
    assert.deepEqual(v.cells.slice(22,25),['\u00bd',70,'3\u00bc']);
    assert.equal(v.derived.boltLengthIn.reference,'Fixture approval');
 }
 assert.equal(b.exportPolicy.version,'caps-family-30/v1');
 await nominalDecision.selectOption('blank');
 assert.equal(await p.getByRole('button',{name:'Download batch audit'}).count(),0);
 assert.match(await exportCoated(),/,"\u00bd",70,,4,"0123498781",/);
 await p.getByLabel('Include CAPS component group codes',{exact:true}).uncheck();
 const blank=await batchAudit();
 assert.equal(blank.combined.accepted.find(r=>r.family==='coated').cells[11],null);
 assert.equal(blank.combined.accepted.find(r=>r.family==='coated').cells[24],null);
 assert.equal(blank.combined.accepted.find(r=>r.family==='pipe').cells[26],'0123456001');
 console.log('PASS shared export policy: opt-in, explicit blank, referenced override, shared batch, optional groups, and stale exports.');
 assert.deepEqual(errors,[]);console.log('PASS nested CAPS navigation, explicit precision, seven CSV scopes including Flanged Thermowells, Standard Miscellaneous and reference isolation, exact valve body/trim text and ambiguous valve exclusion, scoped material, explicit run expansion and independent schedules, leading zeros, revision mismatch, independent state and stale export invalidation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});