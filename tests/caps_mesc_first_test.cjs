const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const dir=path.join(__dirname,'../prototype/js'), sandbox=vm.createContext({});
for(const f of ['xy_caps_engine.js','xy_caps_config.js','caps_class_profile.js','caps_family.js','caps_pipeline_audit.js'])
 vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sandbox,{filename:f});
const Caps=vm.runInContext('CapsFamily',sandbox);
const Pipeline=vm.runInContext('CapsPipelineAudit',sandbox);
const plain=x=>JSON.parse(JSON.stringify(x));
let serial=0;
const cell=(text,extra={})=>({text,heading:text,fact:{id:'w'+(++serial),raw:text},...extra});
const row=(...xs)=>xs.map(x=>cell(x));
const mat={id:'matrix',number:4,section:'Standard',kind:'wide',dns:['15','20','25','40']};
const source={classIdentity:{classId:'12345',classRevision:'A',tableId:'class',
 sources:{classId:cell('12345').fact,classRevision:cell('A').fact}},
 classRating:{status:'mapped',rating:150,source:cell('150').fact},
 classAllowance:{status:'mapped',mm:'0',source:cell('0').fact},ledger:new Map()};
const discovery={matrices:Object.fromEntries(Object.keys(Caps.families).map(k=>[k,k==='pipe'?[mat]:[]])),
 tables:new Map([
 ['class',[row('Carbon steel')]],
 ['matrix',[row('Pipes','Nominal Diameter (DN)'),row('Description','MESC','15','20','25','40'),row('PIPE SML BE','000123','0001','0002','','-')]],
 ['definition',[row('PE','PIPE SML BE','DN 15-40','GRADE-A')]],
 ['schedule',[row('DN','Schedule'),row('15','80'),row('20','')]]
 ]),contexts:[{id:'definition',number:2,family:'pipe',section:'Standard'}],
 schedules:[{id:'schedule',number:3,start:1}],discoveryIssues:[]};
const selection={matrixIds:['matrix'],contextIds:['definition'],scheduleId:'schedule'};
const go=(s=selection,d=discovery)=>Caps.mescFirst(source,d,'pipe',s,null,Caps.exportPolicy());
const baseline=go();
assert.deepEqual(plain(baseline.rows.map(x=>[x.mesc,x.at.dn,x.status])),[
 ['0001230001',15,'ready'],['0001230002',20,'held']]);
assert.equal(baseline.accepted[0].cells[16],'80');
assert.equal(baseline.accepted[0].cells[26],'0001230001');
assert.equal(baseline.accepted[0].cells[28],'GRADE-A');
assert.match(baseline.rows[1].reason,/schedule/i);
const pipeWall={...discovery,tables:new Map(discovery.tables)};
pipeWall.tables.set('schedule',[row('DN','Schedule'),row('15','8.7'),row('20','10S')]);
const pipeWallCheck=go(selection,pipeWall);
assert.deepEqual(plain(pipeWallCheck.accepted.map(r=>r.cells.slice(16,20))),[
 ['8.7','0.343',null,null],['10S','10S',null,null]]);
assert.equal(pipeWallCheck.accepted[0].fields.find(f=>f.index===17).basis,'derived');

assert.deepEqual(plain(baseline.accepted.map(r=>r.cells)),
 plain(Caps.map(source,discovery,'pipe',selection,null,Caps.exportPolicy()).accepted.map(r=>r.cells)));
assert.deepEqual(plain(go({...selection,contextIds:[]}).rows.map(r=>r.status)),['held','held']);
assert.deepEqual(plain(go({...selection,pipeScope:{matrix:{first:3,last:3,dns:['20']}}}).rows.map(r=>r.at.dn)),[20]);
assert.equal(go({...selection,pipeScope:{matrix:{first:1,last:3,dns:['20']}}}).notes.length,1);
assert.equal(Caps.mescFirst(source,discovery,'lap',selection,null).rows.length,0);
const duplicate={...discovery,tables:new Map(discovery.tables)};
duplicate.tables.set('matrix',[...discovery.tables.get('matrix'),row('PIPE SML BE','000123','0001','','','')]);
const dup=go(selection,duplicate);
assert.equal(dup.accepted.length,0);
assert.match(dup.rows[0].reason,/More than one/);
const unlinked={...discovery,tables:new Map(discovery.tables)};
const matrix=discovery.tables.get('matrix').map(r=>r.slice());
matrix[1][2]={text:'15'};unlinked.tables.set('matrix',matrix);
assert.match(go(selection,unlinked).rows[0].reason,/Word location/);
const foreign={...discovery,contexts:discovery.contexts.map(x=>({...x,section:'Different section'}))};
assert.equal(go(selection,foreign).accepted.length,0);
const unmatched={...discovery,tables:new Map(discovery.tables)};
unmatched.tables.set('definition',[row('PE','PIPE SML BE','DN 15-40','GRADE-A'),row('P2','PIPE SML BE','DN 15-40','GRADE-B')]);
assert.match(go(selection,unmatched).rows[0].reason,/Multiple/);
assert.equal(go({...selection,matrixIds:[]}).rows.length,0);
console.log('MESC-first checks passed: exact source positions, leading zeros, size, scopes, ambiguous definitions, duplicates, blanks and export parity.');

const reducing={
 ...discovery,matrices:{...discovery.matrices,reducing:[
  {id:'pairs',number:8,section:'Standard',kind:'pair',run:0,branch:2,first:4,components:['TERB'],start:2},
  {id:'ranges',number:9,section:'Standard',kind:'range',branch:0,min:1,max:3,first:5,components:['TERB'],start:2}
 ]},
 contexts:[{id:'rdef',number:3,family:'reducing',section:'Standard'}],
 tables:new Map([...discovery.tables,
  ['pairs',[row('Run','x','Branch','','TERB'),row('DN','','DN','',''),row('50','x','15','','7672306821'),
   row('50','x','25','','7672306821'),row('80','x','15','','7672306821'),row('80','x','20','','7672306000')]],
  ['ranges',[row('Branch','Run min.','-','Run max.','','TERB'),row('DN','DN','','DN','',''),row('15','50','-','80','','7672306999')]],
  ['rdef',[row('TERB','TEE RED. BW','DN 15-80','GRADE-R')]],
  ['schedule',[row('DN','Schedule'),row('15','80'),row('20',''),row('25','80'),row('50','40'),row('80','40')]]
 ])
};
const rsel={matrixIds:['pairs','ranges'],contextIds:['rdef'],scheduleId:'schedule',expandRanges:true};
const r=Caps.mescFirst(source,reducing,'reducing',rsel,null,Caps.exportPolicy());
assert.deepEqual(plain(r.accepted.map(x=>[x.cells[12],x.cells[14],x.cells[26]])),[
 [50,15,'7672306821'],[50,25,'7672306821'],[80,15,'7672306821']]);
assert.match(r.rows.find(x=>x.mesc==='7672306000').reason,/schedule/i);
assert.deepEqual(plain(r.rows.find(x=>x.mesc==='7672306999').runRange),[50,80]);
assert.match(r.rows.find(x=>x.mesc==='7672306999').reason,/unexpanded/);
assert.equal(r.accepted.some(x=>x.cells[26]==='7672306999'),false);
const optRange={...rsel,expandRanges:false,mescExpandRanges:true};
const ranged=(d=reducing,s=optRange)=>Caps.mescFirst(source,d,'reducing',s,null);
const heldCode='7672306999';
const expanded=ranged();
assert.deepEqual(plain(expanded.rows.filter(x=>x.mesc===heldCode).map(x=>[x.at.dn,x.at.branchDn,x.status])),[
 [50,15,'ready'],[80,15,'ready']]); // NPS 65 exists, but was not listed in this Word schedule.
for(const x of expanded.rows.filter(x=>x.mesc===heldCode)){
 assert.ok(x.expandedRun.table===3);
 assert.ok(x.fields.find(f=>f.index===12).sources.some(f=>f.id===x.evidence.size.id));
}
const noMax={...reducing,tables:new Map(reducing.tables)};
noMax.tables.set('schedule',reducing.tables.get('schedule').slice(0,-1));
assert.match(ranged(noMax).rows.find(x=>x.mesc===heldCode).reason,/both run range endpoints/);
const duplicateDn={...reducing,tables:new Map(reducing.tables)};
duplicateDn.tables.set('schedule',[...reducing.tables.get('schedule'),row('50','40')]);
const dupRange=ranged(duplicateDn).rows.filter(x=>x.mesc===heldCode);
assert.deepEqual(plain(dupRange.map(x=>[x.at.dn,x.status])),[[50,'held'],[80,'ready']]);
const conflictRange={...reducing,tables:new Map(reducing.tables)};
conflictRange.tables.set('pairs',[...reducing.tables.get('pairs'),row('50','x','15','','7672306999')]);
assert.ok(ranged(conflictRange).rows.filter(x=>x.mesc===heldCode&&x.at.dn===50).every(x=>x.status==='held'));
const checkedBatch=Caps.mescBatch(source,reducing,{reducing:optRange},null);
assert.equal(checkedBatch.exports.filter(x=>x.mesc===heldCode&&x.expandedRun).length,2);
assert.equal(checkedBatch.entries.find(x=>x.family==='reducing').rows.filter(x=>x.mesc===heldCode&&x.status==='excluded').length,0);
console.log('Opt-in range checks passed: Word-only DN set, source links, missing endpoint, duplicate DN, collision and batch parity.');
const inserts={...reducing,matrices:{...reducing.matrices,reducing:[
 {...reducing.matrices.reducing[0],components:['CIAOB']} ]},tables:new Map(reducing.tables)};
inserts.tables.set('pairs',[row('Run','x','Branch','','CIAOB'),row('DN','','DN','',''),
 row('80','x','15','','7672306881'),row('80','x','25','','7672306882'),row('50','x','15','','7672306883')]);
inserts.tables.set('rdef',[row('CIAOB','WELD-IN CON. INS. BW','DN 15-80','GRADE-C')]);
inserts.tables.set('schedule',[row('DN','Schedule'),row('15','10S'),row('25','6.35'),row('50','10'),row('80','8.7')]);
const insertResult=()=>Caps.mescFirst(source,inserts,'reducing',{...rsel,matrixIds:['pairs']},null);
const insWall=insertResult();
assert.deepEqual(plain(insWall.accepted.map(x=>x.cells.slice(16,20))),[
 ['8.7','0.343','10S','10S'],['8.7','0.343','6.35','0.250'],['10','10','10S','10S']]);
assert.equal(insWall.accepted[0].fields.find(x=>x.index===17).basis,'derived');
assert.equal(insWall.accepted[0].fields.find(x=>x.index===17).sources[0].raw,'8.7');
inserts.tables.set('rdef',[row('CIAOB','WELD-IN CON. INS. SW','DN 15-80','GRADE-C')]);
assert.equal(insertResult().accepted.length,0);
console.log('CIAOB checks passed: exact component, distinct mm/in widths, source custody, and unchanged schedule labels.');



const boltTitleA='Std boltset flange joint',boltTitleB='Std boltset blind joint';
const bRecord=(id,number,title)=>({id,number,kind:'bolt',section:'Standard',title,titleFact:cell(title).fact,start:1});
const bolts={
 ...discovery,matrices:{...discovery.matrices,standard:[bRecord('b1',10,boltTitleA),bRecord('b2',11,boltTitleB)]},
 contexts:[{id:'stud',number:7,family:'standard',section:'Standard'}],instrumentBolts:[],
 tables:new Map([...discovery.tables,
  ['b1',[row(boltTitleA),row('40','4','½','x','70','8140270271')]],
  ['b2',[row(boltTitleB),row('40','4','½','x','80','8140270271')]],
  ['stud',[row('STUD','Studbolt with nuts','-','GRADE-B')]]
 ])
};
const bs={matrixIds:['b1','b2'],contextIds:['stud'],studboltCode:'STUD',boltCodes:{[boltTitleA]:'BSF1',[boltTitleB]:'BSS1'},boltLengths:{70:'3',80:'3¼'}};
const b=Caps.mescFirst(source,bolts,'standard',bs,null,Caps.exportPolicy());
assert.deepEqual(plain(b.accepted.map(x=>[x.cells[7],x.cells[12],x.cells[20],x.cells[23],x.cells[26]])),[
 ['BSF1',null,40,70,'8140270271'],['BSS1',null,40,80,'8140270271']]);
const missing=Caps.mescFirst(source,bolts,'standard',{...bs,boltLengths:{70:'3'}},null,Caps.exportPolicy());
assert.equal(missing.rows.length,2);
assert.equal(missing.accepted.length,1);
assert.match(missing.rows[1].reason,/nominal inch length not supplied/i);
// Blank H is an explicitly incomplete export, never a qualified row or a guessed code.
const blankSettings={...Caps.exportPolicy(),allowIncompleteBoltset:true};
const blank=Caps.mescFirst(source,bolts,'standard',{...bs,studboltCode:'',boltCodes:{}},null,blankSettings);
assert.deepEqual(plain(blank.rows.map(r=>r.status)),['incomplete','incomplete']);
assert.deepEqual(plain(blank.accepted.map(r=>[r.cells[6],r.cells[7],r.cells[20],r.cells[23],r.cells[25],r.cells[26],r.cells[28]])),[
 ['STUD',null,40,70,4,'8140270271','GRADE-B'],['STUD',null,40,80,4,'8140270271','GRADE-B']]);
for(const r of blank.accepted)assert.equal(r.fields.find(f=>f.index===7).basis,'unresolved');
const mixed=Caps.mescFirst(source,bolts,'standard',{...bs,boltCodes:{[boltTitleA]:'BSF1'}},null,blankSettings);
assert.deepEqual(plain(mixed.rows.map(r=>r.status)),['ready','incomplete']);
const mixedBatch=Caps.mescBatch(source,bolts,{standard:{...bs,boltCodes:{[boltTitleA]:'BSF1'}}},null,blankSettings);
assert.deepEqual(plain(mixedBatch.totals),{ready:1,incomplete:1,held:0,excluded:2,notes:1});
assert.equal(mixedBatch.partial,true);
assert.equal(mixedBatch.exports[1].status,'incomplete');
const ambiguousBolts={...bolts,tables:new Map(bolts.tables)};
ambiguousBolts.tables.set('stud',[row('STUD','Studbolt with nuts','-','GRADE-B'),row('STB2','Studbolt with nuts','-','GRADE-C')]);
const ambiguousBlank=Caps.mescFirst(source,ambiguousBolts,'standard',{...bs,studboltCode:'',boltCodes:{},boltLengths:{}},null,blankSettings);
assert.deepEqual(plain(ambiguousBlank.accepted.map(r=>[r.cells[6],r.cells[7],r.cells[9],r.cells[24],r.cells[28]])),[[null,null,null,null,null],[null,null,null,null,null]]);
const duplicateBlank={...bolts,tables:new Map(bolts.tables)};
duplicateBlank.tables.set('b1',[...bolts.tables.get('b1'),row('40','4','¾','x','70','8140270271')]);
const duplicateCheck=Caps.mescFirst(source,duplicateBlank,'standard',{...bs,boltCodes:{}},null,blankSettings);
assert.deepEqual(plain(duplicateCheck.rows.map(r=>r.status)),['held','held','incomplete']);
assert.equal(Caps.mescFirst(source,bolts,'standard',{...bs,boltCodes:{}},null,Caps.exportPolicy()).accepted.length,0);
console.log('Incomplete boltset checks passed: blank H, source-only G/material, mixed rows, batch identity, duplicate hold and strict path.');

// Saved nominal browser edits cannot outrank an asynchronous or changed
// current DB without a reference-qualified, exact class/revision/mm receipt.
{
 const id={classId:'12345',classRevision:'A'};
 const authority={status:'available',sha256:'a'.repeat(64),rows:{400:36}};
 const mk=(value,db='15¾',extra={},review=null)=>({...Caps.exportPolicy(),boltMappingNominals:db===null?{}:{400:db},
    boltMappingSaved:{400:{value,review}},boltMappingAuthority:{...authority,...extra}});
 const inspect=(p,scope=id)=>Caps.nominalMappingReview('400',p,scope);
 for(const [mm,db,old] of [['400','15¾','16'],['490','19½','19¼'],['510','20¼','20'],['550','21¾','22'],['620','24½','24¾'],['730','28¾','29']]){
    const p={...mk(old),boltMappingNominals:{[mm]:db},boltMappingSaved:{[mm]:{value:old}}};
    const result=Caps.nominalMappingReview(mm,p,id);
    assert.equal(result.status,'resolved');assert.equal(result.value,db);
    assert.equal(result.nominalConflict.dbValue,db);assert.equal(result.nominalReview.choice,'db-default');
 }
 assert.equal(inspect(mk('15 3/4')).value,'15¾');
 assert.equal(inspect(mk('')).status,'left-blank');
 assert.equal(inspect(mk('15.75')).status,'invalid-input');
 const pending=inspect(mk('16','15¾',{status:'loading'}));
 assert.equal(pending.status,'authority-conflict');assert.equal(pending.nominalConflict.dbStatus,'loading');
 assert.equal(inspect(mk('16','15¾',{status:'unavailable'})).status,'authority-conflict');
 assert.equal(inspect(mk('16',null)).status,'authority-conflict');
 const conflict=inspect(mk('16')),receipt={schema:Caps.nominalReviewSchema,key:conflict.nominalConflict.key,choice:'override',reference:'Disposable engineering reference'};
 assert.equal(inspect(mk('16','15¾',{},receipt)).value,'16');
 assert.equal(inspect(mk('16','15¾',{},receipt),{...id,classRevision:'B'}).value,'15¾');
 assert.equal(inspect(mk('16','15¾',{sha256:'b'.repeat(64)},receipt)).value,'15¾');
 assert.equal(inspect(mk('16','15½',{sha256:'b'.repeat(64)},receipt)).value,'15½');
 assert.equal(inspect(mk('16','15¾',{}, {...receipt,reference:''})).value,'15¾');
 assert.equal(inspect(mk('16','15¾',{status:'loading'},receipt)).status,'authority-conflict');
 assert.equal(inspect({boltMappingNominals:{400:{value:'16',edited:true}}}).status,'authority-conflict');
 // Enforcement occurs in the engine, including the incomplete-export route;
 // no UI-only conflict flag can be bypassed by a direct export request.
 const d={...bolts,tables:new Map(bolts.tables)};
 d.tables.set('b1',[d.tables.get('b1')[0],row('40','4','½','x','400','8140270991')]);
 const sel={...bs,boltCodes:{},studboltCode:'',boltLengths:{80:'3¼'}};
 const run=p=>Caps.mescFirst(source,d,'standard',sel,4,{...p,allowIncompleteBoltset:true});
 const caught=run(mk('16'));
 assert.deepEqual(plain(caught.rows.map(r=>r.status)),['incomplete','incomplete']);
 assert.equal(caught.rows[0].nominalReview.mm,'400');assert.equal(caught.rows[0].nominalReview.choice,'db-default');
 assert.equal(caught.accepted[0].cells[23],400);assert.equal(caught.accepted[0].cells[24],'15¾');assert.equal(caught.accepted[1].cells[23],80);
 const unavailable=run(mk('16','15¾',{status:'loading'}));assert.deepEqual(plain(unavailable.rows.map(r=>r.status)),['held','incomplete']);
 const restored=run(mk('15¾'));
 assert.equal(restored.accepted[0].cells[23],400);assert.equal(restored.accepted[0].cells[24],'15¾');
 console.log('Nominal authority: six corrected pairs, canonical equality, blank/invalid, pending/unavailable/missing DB, legacy and scoped receipt invalidation; exact DB default on direct engine exports, no silent stale value.');
}

const scopedBolt=Caps.mescFirst(source,bolts,'standard',{...bs,matrixIds:['b2']},null,Caps.exportPolicy());
assert.deepEqual(plain(scopedBolt.accepted.map(x=>x.cells[7])),['BSS1']);
console.log('Special-family checks passed: run/branch pairs, held ranges and blank branch schedules, distinct boltset uses with shared MESC and Pipe DN.');

const thermoMatrix={id:'thermo',number:20,section:'Standard',kind:'thermowell',start:2,size:50,length:null,nps:null,
 title:'Thermowell flgd DN 50',titleFact:cell('Thermowell flgd DN 50').fact,
 dialect:'compact-thermowell/v1',definitionIds:['twdef']};
const thermo={
 ...discovery,matrices:{...discovery.matrices,thermowell:[thermoMatrix]},
 contexts:[{id:'twdef',number:6,family:'thermowell',section:'Standard',dialect:'compact-thermowell/v1'}],
 tables:new Map([...discovery.tables,
  ['thermo',[row('Thermowell flgd DN 50'),row('Length (mm)','MESC number'),
   row('140','0123456789'),row('180','0123456789'),row('200','0123456790')]],
  ['twdef',[row('TW40','Thermowell flgd DN 50 L=140 mm','DN 50','SS316'),
   row('TW80','Thermowell flgd DN 50 L=180 mm','DN 50','SS316')]]
 ])
};
const therm=Caps.mescFirst(source,thermo,'thermowell',{matrixIds:['thermo'],contextIds:['twdef']},null,Caps.exportPolicy());
assert.deepEqual(plain(therm.rows.map(x=>[x.wordCode,x.at.dn,x.lengthMm,x.status])),[
 ['0123456789',50,140,'ready'],['0123456789',50,180,'ready'],['0123456790',50,200,'held']]);
assert.deepEqual(plain(therm.accepted.map(x=>x.cells[6])),['TW40','TW80']);

const lapUse={table:21,row:4,column:3,name:'Lap Joint Flange',mesc:'0123400001',code:'0123400001',
 heading:'Instrument connection DN 50',headerDn:'50',headingFact:cell('Instrument connection DN 50').fact,
 dn:'40',dnFact:cell('40').fact,codeFact:cell('0123400001').fact,descriptionFact:cell('Lap Joint Flange').fact};
const lapDef={table:7,row:1,name:lapUse.name,short:'LJF',mat:'GRADE-L',shortFact:cell('LJF').fact,materialFact:cell('GRADE-L').fact};
const lapGroup={key:'lap-1',mesc:lapUse.mesc,name:lapUse.name,uses:[lapUse],definition:lapDef,defs:[lapDef],
 sourceDn:'40',ownedDns:['40'],headerDns:['50'],suggestedDn:'40',dnFacts:[lapUse.dnFact]};
const lapAt=(g,opts={})=>Caps.mescFirst(source,{...discovery,lapCandidates:[g]},'lap',opts,null,Caps.exportPolicy());
const ownLap=lapAt(lapGroup);
assert.equal(ownLap.accepted[0].cells[12],40);
assert.equal(ownLap.rows[0].requestedDn,null);
assert.equal(lapAt(lapGroup,{lapRevision:'Z'}).accepted.length,0);
const unconfirmed={...lapGroup,uses:[{...lapUse,dn:null,dnFact:null}],sourceDn:null,ownedDns:[],suggestedDn:'50',dnFacts:[lapUse.headingFact]};
assert.equal(lapAt(unconfirmed).rows[0].requestedDn,'50');
assert.equal(lapAt(unconfirmed,{lapInputs:{'lap-1':{mode:'input',dn:'80',reference:'Other drawing'}}}).accepted.length,0);
assert.equal(lapAt(unconfirmed,{lapInputs:{'lap-1':{mode:'header',dn:'50'}}}).accepted[0].cells[12],50);
assert.equal(lapAt({...lapGroup,uses:[lapUse,{...lapUse,table:22}]}).accepted.length,0);
const secondLap={...unconfirmed.uses[0],quantity:'1',table:22,heading:'Instrument connection DN 50 – alternate assembly',
 headingFact:cell('alternate header DN50').fact,codeFact:cell('0123400001').fact,descriptionFact:cell(lapUse.name).fact};
const repeatedLap={...unconfirmed,uses:[{...unconfirmed.uses[0],quantity:'1'},secondLap],dnFacts:[lapUse.headingFact,secondLap.headingFact]};
const groupKey=Caps.lapCatalogueKey(repeatedLap);
assert.ok(groupKey);
const approvedLap={mode:'header',dn:'50',catalogueKey:groupKey};
assert.equal(lapAt(repeatedLap,{lapInputs:{'lap-1':{mode:'header',dn:'50'}}}).accepted.length,0);
const groupedLap=lapAt(repeatedLap,{lapInputs:{'lap-1':approvedLap}});
assert.equal(groupedLap.accepted.length,1);
assert.deepEqual(plain(groupedLap.rows[0].lapUses.map(x=>[x.at.table,x.quantity])),[[21,'1'],[22,'1']]);
const lapBatch=Caps.mescBatch(source,{...discovery,lapCandidates:[repeatedLap]},{
 lap:{matrixIds:[],contextIds:[],lapInputs:{'lap-1':approvedLap}}},null);
assert.equal(lapBatch.exports.filter(x=>x.family==='lap').length,1);
assert.equal(lapBatch.exports.find(x=>x.family==='lap').lapUses.length,2);
assert.equal(lapAt({...repeatedLap,uses:[repeatedLap.uses[0],{...secondLap,quantity:'2'}]},
 {lapInputs:{'lap-1':approvedLap}}).accepted.length,0);
assert.equal(lapAt({...repeatedLap,uses:[repeatedLap.uses[0],{...secondLap,headerDn:'40'}]},
 {lapInputs:{'lap-1':approvedLap}}).accepted.length,0);
console.log('Lap catalogue confirmation preserves two source uses, rejects changed or conflicting evidence, and yields one batch row.');


const insUse={table:22,row:4,heading:'Instrument connection DN 40',headingFact:cell('Instrument connection DN 40').fact,
 count:'4',countFact:cell('4').fact,codeFact:cell('0123400002').fact,descriptionFact:cell('Studbolt with nuts').fact,ambiguous:false};
const insGroup={key:'inst-1',dn:'40',mesc:'0123400002',count:'4',matches:[],uses:[insUse]};
const opt={confirmed:true,reference:'Word assembly check',code:'IBS',dn:'40',diameter:'½',mm:'70',definition:'stud:0'};
const insAt=(g,choice)=>Caps.mescFirst(source,{...bolts,instrumentBolts:[g]},'standard',{
 ...bs,matrixIds:[],instrumentInputs:{'inst-1':choice}
},null,Caps.exportPolicy());
assert.equal(insAt(insGroup).rows[0].status,'held');
assert.equal(insAt(insGroup,opt).accepted[0].cells[25],4);
assert.equal(insAt(insGroup,{...opt,dn:'50'}).accepted.length,0);
assert.equal(insAt({...insGroup,uses:[insUse,{...insUse,table:23}]},opt).accepted.length,0);
console.log('Remaining families passed: thermowell length keys; exact or confirmed lap size; singleton confirmed instrument count; conflicts held.');

const comboMatrix={id:'flange',number:43,section:'Standard',kind:'wide',dns:['15']};
const combo={...discovery,
 matrices:{...discovery.matrices,flanges:[comboMatrix]},
 contexts:[...discovery.contexts,{id:'flangedef',number:8,family:'flanges',section:'Standard'}],
 tables:new Map([...discovery.tables,
  ['flange',[row('Flanges','Nominal Diameter (DN)'),row('Description','MESC','15'),row('BLIND FLANGE CL 150 RF','123456','1234')]],
  ['flangedef',[row('BLFL','BLIND FLANGE CL 150 RF','DN 15-15','GRADE-B')]]
 ])};
const options={pipe:selection,flanges:{matrixIds:['flange'],contextIds:['flangedef']}};
const batch=Caps.mescBatch(source,combo,options,null,Caps.exportPolicy());
const flangeWall={...combo,tables:new Map(combo.tables)};
flangeWall.tables.set('flange',[...combo.tables.get('flange'),row('WN FLANGE CL 150 RF','123456','1235')]);
flangeWall.tables.set('flangedef',[...combo.tables.get('flangedef'),row('WNFL','WN FLANGE CL 150 RF','DN 15-15','GRADE-C')]);
flangeWall.tables.set('schedule',[row('DN','Schedule'),row('15','8.7')]);
const flWall=Caps.mescFirst(source,flangeWall,'flanges',{matrixIds:['flange'],contextIds:['flangedef'],scheduleId:'schedule'},null);
assert.deepEqual(plain(flWall.accepted.map(r=>[r.cells[6],...r.cells.slice(16,20)])),[
 ['BLFL',null,null,null,null],['WNFL','8.7','0.343',null,null]]);
const fittingWall={...discovery,
 matrices:{...discovery.matrices,fittings:[{...comboMatrix,id:'fit'}]},
 contexts:[{id:'fitdef',number:44,family:'fittings',section:'Standard'}],
 tables:new Map([...discovery.tables, ['fit',[row('Fittings','Nominal Diameter (DN)'),row('Description','MESC','15'),
   row('ELBOW 90 BW','123456','1236'),row('ELBOW 90 SW','123456','1237')]],
   ['fitdef',[row('E90BW','ELBOW 90 BW','DN 15-15','G'),row('E90SW','ELBOW 90 SW','DN 15-15','G')]],
   ['schedule',[row('DN','Schedule'),row('15','8.7')]]])};
const fitW=Caps.mescFirst(source,fittingWall,'fittings',{matrixIds:['fit'],contextIds:['fitdef'],scheduleId:'schedule'},null);
assert.deepEqual(plain(fitW.accepted.map(r=>[r.cells[6],...r.cells.slice(16,20)])),[
 ['E90BW','8.7','0.343',null,null],['E90SW',null,null,null,null]]);


assert.deepEqual(plain(batch.totals),{ready:2,incomplete:0,held:1,excluded:0,notes:0});
assert.equal(batch.partial,true);
assert.deepEqual(plain(batch.exports.map(e=>[e.csvRecord,e.family,e.mesc])),[
 [2,'pipe','0001230001'],[3,'flanges','1234561234']]);
assert.equal(batch.exports[0].at.table,4);
assert.equal(batch.entries.find(e=>e.family==='pipe').rows.find(r=>r.status==='held').csvRecord,undefined);
assert.deepEqual(plain(batch.accepted.map(e=>e.cells[26])),['0001230001','1234561234']);
const outOfScope=Caps.mescBatch(source,combo,{...options,pipe:{...selection,matrixIds:[]}},null,Caps.exportPolicy());
assert.deepEqual(plain(outOfScope.totals),{ready:1,incomplete:0,held:0,excluded:2,notes:0});
assert.equal(outOfScope.partial,false);
assert.ok(outOfScope.entries.find(e=>e.family==='pipe').rows.every(r=>r.status==='excluded'&&r.csvRecord===undefined));
const collision={...combo,tables:new Map(combo.tables)};
collision.tables.set('flange',[...combo.tables.get('flange').slice(0,2),row('BLIND FLANGE CL 150 RF','000123','0001')]);
collision.tables.set('flangedef',[row('PE','BLIND FLANGE CL 150 RF','DN 15-15','GRADE-B')]);
const blocked=Caps.mescBatch(source,collision,options,null,Caps.exportPolicy());
assert.equal(blocked.accepted.length,0);
assert.equal(blocked.conflicts.length,1);
assert.deepEqual(plain(blocked.conflicts[0].sources.map(s=>s.family)),['pipe','flanges']);
assert.equal(blocked.totals.held,3);
assert.equal(blocked.exports.length,0);
console.log('Consolidated MESC-first passed: exact CSV positions, held and excluded rows, and conflicting cross-family identity.');

assert.equal(Caps.miscSchedule('GASKET CAMPROFILE LAT. CL 150'),false);
assert.equal(Caps.miscSchedule('GASKET CAMPROFILE LAT. CL 300'),false);
assert.equal(Caps.miscSchedule('GASKET CAMPROFILE LAT. CL 150 OTHER'),null);
assert.equal(Caps.miscSchedule('STRAINER Y-TYPE BW CL 150'),true);
console.log('Miscellaneous gasket schedule eligibility uses exact Word description.');

const wordTwTypeA='Thermowell flgd DN 40', wordTwTypeB='Thermowell flgd DN 40 L=230 mm';
const sharedTwCode='0123491151';
const twMatrix=(id,number,title,length)=>({id,number,kind:'thermowell',section:'Standard',start:1,size:40,length,nps:null,
 title,titleFact:cell(title).fact});
const twA=twMatrix('twcatalogue',60,wordTwTypeA,null), twB=twMatrix('twlength',61,wordTwTypeB,230);
const twFixture={
 ...discovery,matrices:{...discovery.matrices,thermowell:[twA,twB]},
 contexts:[{id:'twmapping',number:59,family:'thermowell',section:'Standard'}],
 tables:new Map([...discovery.tables,
  [twA.id,[row(wordTwTypeA),row('230',sharedTwCode)]],
  [twB.id,[row(wordTwTypeB),row('230',sharedTwCode)]],
  ['twmapping',[row('TW1',wordTwTypeA,'DN 40-40','MAT'),row('TW2',wordTwTypeB,'DN 40-40','MAT')]]])
};
const twSelection={matrixIds:[twA.id,twB.id],contextIds:['twmapping']};
const twRun=(d=twFixture,s=twSelection)=>Caps.mescFirst(source,d,'thermowell',s,null);
const twOut=twRun();
assert.deepEqual(plain(twOut.accepted.map(x=>[x.cells[6],x.cells[26],x.derived.stemLengthMm,x.at.table])),
 [['TW1',sharedTwCode,230,60],['TW2',sharedTwCode,230,61]]);
for(const r of twOut.rows){
 assert.ok(r.fields.find(f=>f.index===26).sources.some(f=>f.id===r.evidence.mesc.id));
 assert.equal(r.fields.find(f=>f.index===6).basis,'source');
}
const twVariant=(rowsA,defs)=>{
 const tables=new Map(twFixture.tables);
 if(rowsA)tables.set(twA.id,rowsA);
 if(defs)tables.set('twmapping',defs);
 return {...twFixture,tables};
};
const twRowA=twFixture.tables.get(twA.id);
assert.equal(twRun(twVariant([...twRowA,row('230',sharedTwCode)])).accepted.length,0);
assert.equal(twRun(twVariant(null,[row('TW1',wordTwTypeA,'DN 40-40','MAT'),row('TW1',wordTwTypeB,'DN 40-40','MAT')])).accepted.length,0);
assert.equal(twRun(twVariant(null,[row('TW1',wordTwTypeA,'DN 40-40','MAT')])).accepted.length,0);
assert.equal(twRun(twVariant(null,[...twFixture.tables.get('twmapping'),row('TW3',wordTwTypeB,'DN 40-40','MAT')])).accepted.length,0);
assert.equal(twRun(twFixture,{...twSelection,matrixIds:[twA.id]}).accepted.length,1);
assert.equal(Caps.mescBatch(source,twFixture,{thermowell:twSelection},null).exports.filter(x=>x.family==='thermowell').length,2);
console.log('Thermowell checks passed: distinct source codes and exact positions; repeated, same-code, missing and ambiguous definitions still held; selection and batch parity.');

/* Match explicitly paired Word sections, not a class number or fixed table positions. */
vm.runInContext('const CapsExplicit={inspect:(_source, table)=>table.fixtureRows};',sandbox);
function socketFixture({suffix='0001',duplicate=false,material=true,interrupted=false,wrongMatrixHeading=false,mixed=false}={}){
 const layout=[
    [row('ALTERNATIVE COMPONENT MATERIAL DESCRIPTION (SOCKET WELDED)')],
    [row('Reducing Fittings')],
    [row('Miscellaneous')],
    [row('BPAOW','PLUG BOSSET SW X THRD','DN 15-20',material?'GRADE-X':''),
     ...(duplicate?[row('BPAOW','PLUG BOSSET SW X THRD','DN 15-20','GRADE-Y')]:[])],
    ...(interrupted?[[row('PIPING COMPONENTS')]]:[]),
    [row(wrongMatrixHeading?'ALTERNATIVE PIPING COMPONENTS (OTHER)':'ALTERNATIVE PIPING COMPONENTS (SOCKET WELDED)')],
    [row('Miscellaneous','Nominal Diameter (DN)'),row('Item Description','MESC','15','20'),
     row('PLUG BOSSET SW X THRD','012345',suffix,'-'),
     ...(mixed?[row('UNSUPPORTED MISC ITEM','012346','0002','-')]:[])]
 ];
 const s={...source,tables:layout.map((fixtureRows,i)=>({id:'socket-'+i,number:i+11,part:'word/document.xml',
     fixtureRows,table:{parentElement:{}}}))};
 const d=Caps.discover(s);
 d.tables.set('class',[row('Carbon steel')]);
 const sel={matrixIds:d.matrices.misc.map(m=>m.id),contextIds:d.contexts.filter(c=>c.family==='misc').map(c=>c.id)};
 return Caps.mescFirst(s,d,'misc',sel,null);
}
const socket=socketFixture({mixed:true});
assert.equal(socket.rows.length,1);
assert.equal(socket.accepted.length,1);
assert.deepEqual(plain(socket.accepted.map(r=>[r.cells[6],r.cells[12],r.cells[16],r.cells[26],r.cells[28],r.at.section])),
 [['BPAOW',15,null,'0123450001','GRADE-X','Alternative']]);
assert.ok(socket.rows[0].evidence.stem.id&&socket.rows[0].evidence.mesc.id&&socket.rows[0].evidence.size.id);
assert.equal(socketFixture({suffix:'001'}).rows[0].status,'held');
assert.equal(socketFixture({duplicate:true}).rows[0].status,'held');
assert.equal(socketFixture({material:false}).rows[0].status,'held');
assert.equal(socketFixture({interrupted:true}).rows.length,0);
assert.equal(socketFixture({wrongMatrixHeading:true}).rows.length,0);
console.log('Socket-welded Miscellaneous: seven source scope and mapping controls passed.');

{
 const csv=Caps.nominalMasterColumns.join(',')+'\r\n'+
    '12345,A,standard,Std boltset flange,600,0000000001,20,2 1/2,500,19 3/4,"example, row 2"\r\n';
 const master=Caps.parseNominalMaster('\uFEFF'+csv);
 const policy=Caps.exportPolicy({nominalLookup:true,nominalMaster:master});
 const scope={classId:'12345',revision:'A',family:'standard',title:'Std boltset flange',
    pipe:'600',mesc:'0000000001',count:'20',diameter:'2 1/2'};
 const exact=Caps.resolveNominal('500',policy,null,scope);
 assert.equal(exact.value,'19\u00be');
 assert.equal(exact.reference,'example, row 2');
 assert.equal(exact.importRecord,2);
 for(const change of [{revision:'B'},{family:'coated'},{pipe:'500'},{mesc:'0000000002'}])
    assert.equal(Caps.resolveNominal('500',policy,null,{...scope,...change}).value,null);
 for(const [mm,change] of [['510',{}],['500',{count:'21'}],['500',{diameter:'2 1/4'}]]){
    const result=Caps.resolveNominal(mm,policy,null,{...scope,...change});
    assert.equal(result.value,null);
    assert.match(result.rule,/conflict/i);
 }
 assert.equal(Caps.resolveNominal('500',Caps.exportPolicy({...policy,nominalDecisions:{500:{mode:'blank'}}}),null,scope).value,null);
 assert.equal(Caps.resolveNominal('500',Caps.exportPolicy(),null,scope).value,null);
 assert.throws(()=>Caps.parseNominalMaster(csv+csv.split('\r\n')[1]+'\r\n'),/duplicate/i);
 assert.throws(()=>Caps.parseNominalMaster(csv.replace('19 3/4','19.685')),/invalid identity/i);
 assert.throws(()=>Caps.parseNominalMaster(csv.replace('"example, row 2"','"unclosed')),/unclosed/i);
 console.log('Nominal master verifies exact identity, source trace, Word dimension conflicts, duplicate rejection and no fallback.');
}

{
 const header=Caps.variantMasterColumns.join(',');
 const row='12345,A,standard,Std boltset flange,STBT,ABCD,"reference, row 2"';
 const coated='12345,A,coated,Coated boltset std flange,STB1,ABCD,reference';
 const master=Caps.parseVariantMaster([header,row,coated].join('\n'));
 const policy=Caps.exportPolicy({variantMaster:master});
 const id={classId:'12345',classRevision:'A'};
 const resolve=(title,word='',code='',family='standard',identity=id)=>Caps.resolveBoltVariant(policy,identity,family,title,word,code);
 assert.equal(resolve('Std boltset flange').wordCode,'STBT');
 assert.equal(resolve(' Std  boltset flange ').variantCode,'ABCD');
 assert.equal(resolve('Std boltset flange').reference,'reference, row 2');
 assert.equal(resolve('Coated boltset std flange','','','coated').wordCode,'STB1');
 assert.match(resolve('Std boltset flange','STBX','ABCD').error,/manual/i);
 assert.match(resolve('Std boltset flange','STBT','MISMATCH').error,/manual/i);
 assert.match(resolve('Std boltset flange','','','standard',{...id,classRevision:'B'}).error,/no exact/i);
 assert.throws(()=>Caps.parseVariantMaster([header,row,row].join('\n')),/duplicate/i);
 assert.throws(()=>Caps.parseVariantMaster([header,row,row.replace('boltset flange','boltset orifice')].join('\n')),/assigned to two/i);
 assert.throws(()=>Caps.parseVariantMaster([header,row.replace('Std boltset flange','Std bolt set flange Joint with gasket')].join('\n')),/invalid ordinary/i);
 assert.equal(Caps.resolveBoltVariant(Caps.exportPolicy(),id,'standard','Std boltset flange','STBT','MANUAL').variantCode,'MANUAL');
 console.log('Variant master verifies exact assembly and revision, family separation, sources, conflicts, duplicate codes and unchanged manual setup.');
}

{
 const second={...insUse,table:23,heading:'Instrument connection DN 40 Fig HS',
    headingFact:cell('Instrument connection DN 40 Fig HS').fact,countFact:cell('4').fact,
    codeFact:cell('0123400002').fact,descriptionFact:cell('Studbolt with nuts').fact};
 const dim={table:10,row:4,diameter:'\u00be',mm:'70',diameterFact:cell('\u00be').fact,mmFact:cell('70').fact};
 const g={...insGroup,uses:[insUse,second],suggestion:dim,matches:[dim]};
 const head=Caps.instrumentMasterColumns.join(',');
 const exact='12345,A,standard,40,0123400002,STUD,IBS,4,3/4,70,3,GRADE-B,approved,Instrument connection DN 40|Instrument connection DN 40 Fig HS,approved engineering catalogue row 8';
 const inactive=exact.replace(',approved,',',reference-only,').replace('0123400002','0123400003');
 const go=(group,line=exact)=>Caps.mescFirst(source,{...bolts,instrumentBolts:[group]},'standard',
    {...bs,matrixIds:[]},null,Caps.exportPolicy({instrumentMaster:Caps.parseInstrumentMaster([head,line,inactive].join('\n'))}));
 const r=go(g);
 assert.equal(r.accepted.length,1);
 assert.equal(r.rows.length,1);
 assert.deepEqual(plain(r.accepted[0].cells.slice(22,27)),['\u00be',70,'3',4,'0123400002']);
 assert.deepEqual(plain(r.rows[0].instrumentUses.map(v=>[v.table,v.row,v.count])),[[22,4,'4'],[23,4,'4']]);
 assert.equal(r.rows[0].catalogueSource.reference,'approved engineering catalogue row 8');
 const batch=Caps.mescBatch(source,{...bolts,instrumentBolts:[g]},{standard:{...bs,matrixIds:[]}},null,
    Caps.exportPolicy({instrumentMaster:Caps.parseInstrumentMaster([head,exact,inactive].join('\n'))}));
 const standard=batch.entries.find(e=>e.family==='standard');
 assert.deepEqual(plain(standard.rows.filter(x=>x.status==='excluded').map(x=>x.at.table)),[10,11]);
 assert.equal(batch.exports.length,1);
 assert.deepEqual(plain(batch.exports[0].instrumentUses.map(v=>[v.table,v.row,v.count])),[[22,4,'4'],[23,4,'4']]);
 assert.deepEqual(plain(batch.exports[0].catalogueSource),plain(r.rows[0].catalogueSource));
 assert.equal(go({...g,uses:[insUse]}).accepted.length,0);
 assert.equal(go({...g,count:null}).accepted.length,0);
 assert.equal(go({...g,suggestion:{...dim,mm:'80'}}).accepted.length,0);
 assert.equal(go(g,exact.replace(',approved,',',reference-only,')).accepted.length,0);
 assert.throws(()=>Caps.parseInstrumentMaster([head,exact.replace(',standard,',',coated,')].join('\n')),/approved row needs exact Standard/);
 assert.throws(()=>Caps.parseInstrumentMaster([head,exact,exact].join('\n')),/duplicate/i);
 console.log('Instrument catalogue uses one approved row, keeps both Word uses, and blocks reference-only, source and dimensional conflicts.');
}

// Terse ordinary Word descriptions are accepted only with their own short
// codes; true overlap and source schedule defects still fail closed.
{
 const exercise=(family,code,description,{schedule=['10S'],definitions=null,dialect=null}={})=>{
  const matrix={...mat,dns:['15'],...(dialect?{dialect}:{})};
  const def={id:'definition',number:2,family,section:'Standard',...(dialect?{dialect}:{})};
  const disc={...discovery, matrices:{...discovery.matrices,[family]:[matrix]},
   contexts:[def],tables:new Map(discovery.tables)};
  disc.tables.set('matrix',[row('Family','Nominal Diameter (DN)'),row('Description','MESC','15'),row(description,'766510','0121')]);
  disc.tables.set('definition',definitions??[row(code,description,'DN 15-40','GRADE-A')]);
  disc.tables.set('schedule',[row('DN','Schedule'),...schedule.map(x=>row('15',x))]);
  return Caps.mescFirst(source,disc,family,selection,null,Caps.exportPolicy());
 };
 const expected=[
  ['flanges','BLFL','Blind flange',false],['flanges','SBNF','Spectacle blind',false],
  ['flanges','SPFL','Spade acc. Shell dwg',false],['flanges','SPNF','Spade',false],
  ['flanges','SPRT','Spacer ring acc. Shell dwg',false],['flanges','SRNF','Spacer ring',false],
  ['flanges','WNFL','Welding neck flange',true],
  ['fittings','CAPB','Cap bw',true],['fittings','E45B','Elbow 45 deg LR bw',true],
  ['fittings','E90B','Elbow 90 deg LR bw',true],['fittings','TEEB','Tee equal bw',true],
  ['misc','GKMA','Gasket camprofile',false],['misc','GKSW','Gasket spiral wound',false],
  ['misc','MTRR','Meterrun',false],['misc','ORFS','Orifice flange set',true],
  ['misc','SCYB','Cast Strainer Y-type',true],['misc','STYB','Strainer Y-type',true]
 ];
 for(const [family,code,description,needs] of expected){
  const r=exercise(family,code,description);
  assert.equal(r.accepted.length,1,code);
  const x=r.accepted[0];
  assert.deepEqual(plain([x.cells[6],x.cells[9],x.cells[16],x.cells[17],x.cells[26],x.cells[28]]),
   [code,description,needs?'10S':null,needs?'10S':null,'7665100121','GRADE-A']);
  assert.equal(x.fields.some(f=>f.index===16&&f.sources[0]?.raw==='10S'),needs);
 }
 for(const options of [{schedule:[]},{schedule:['10S','40S']},{schedule:['not a schedule']}])
  assert.match(exercise('fittings','E45B','Elbow 45 deg LR bw',options).rows[0].reason,/No unique schedule/);
 const wrong=exercise('flanges','WNFL','Blind flange');assert.match(wrong.rows[0].reason,/applicability is not mapped/);
 assert.match(exercise('misc','SCYB','Cast Strainer Y-type EXT').rows[0].reason,/applicability is not mapped/);
 assert.match(exercise('fittings','E45B','Elbow 45 deg LR bw',{definitions:[
  row('E45B','Elbow 45 deg LR bw','DN 15-40','M1'),row('E45B','Elbow 45 deg LR bw','DN 15-20','M2')
 ]}).rows[0].reason,/Multiple component definitions/);
 const split=exercise('flanges','WNFL','Welding neck flange',{dialect:'split-flanges/v1',schedule:[]});
 assert.equal(split.accepted[0].cells[16],null);
 const numeric=exercise('misc','STYB','Strainer Y-type',{schedule:['6.35']});
 assert.deepEqual(plain(numeric.accepted[0].cells.slice(16,18)),['6.35','0.250']);
 console.log('Exact legacy Word schedule pairs: 17 positives; missing, malformed, ambiguous, wrong-code and split-dialect controls passed.');
}

// Qualified ordinary reducing definitions use both Word schedule ends.
{
 const pairs=[['BNLF','Branch fitting flgd'],['BN3P','Branch fitting plain'],['BROB','Branch outlet bw'],
  ['BRSB','Branch outlet bw'],['CIWB','Contour insert welded-in bw'],['RECB','Reducer concentric bw'],
  ['REEB','Reducer eccentric bw'],['TERB','Tee reducing bw']];
 const check=(code,description,{run='8.7',branch='10',definitions=null,duplicate=false}={})=>{
  const d={...reducing,matrices:{...reducing.matrices,reducing:[{...reducing.matrices.reducing[0],components:[code]}]},
   tables:new Map(reducing.tables)};
  d.tables.set('pairs',[row('Run','x','Branch','',code),row('DN','','DN','',''),row('80','x','15','','7672306881')]);
  d.tables.set('rdef',definitions??[row(code,description,'DN 15-80','GRADE-A')]);
  d.tables.set('schedule',[row('DN','Schedule'),row('15',branch),row('80',run),...(duplicate?[row('15','40S')]:[])]);
  return Caps.mescFirst(source,d,'reducing',{...rsel,matrixIds:['pairs']},null,Caps.exportPolicy());
 };
 for(const [code,description] of pairs){
  const r=check(code,description);
  assert.equal(r.accepted.length,1,code);
  const x=r.accepted[0];
  assert.deepEqual(plain(x.cells.slice(16,20)),['8.7','0.343','10','10']);
  assert.deepEqual(plain([x.cells[6],x.cells[9],x.cells[26],x.cells[28]]),[code,description,'7672306881','GRADE-A']);
  for(const [index,raw] of [[16,'8.7'],[17,'8.7'],[18,'10'],[19,'10']])
   assert.ok(x.fields.find(f=>f.index===index).sources.some(f=>f.raw===raw));
 }
 for(const bad of [{branch:''},{branch:'not a schedule'},{run:'not a schedule'},{duplicate:true}])
  assert.match(check('RECB','Reducer concentric bw',bad).rows[0].reason,/No unique schedule/);
 assert.match(check('RECB','Reducer eccentric bw').rows[0].reason,/applicability is not mapped/);
 assert.match(check('OTHER','Branch outlet bw').rows[0].reason,/applicability is not mapped/);
 const overlap=check('RECB','Reducer concentric bw',{definitions:[
  row('RECB','Reducer concentric bw','DN 15-80','GRADE-A'),row('RECB','Reducer concentric bw','DN 40-80','GRADE-B')
 ]});
 assert.match(overlap.rows[0].reason,/Multiple component definitions/);
 assert.equal(overlap.accepted.length,0);
 console.log('Legacy reducing schedule controls passed: eight exact pairs, both Word ends, numerical conversion, and missing, malformed, wrong or ambiguous controls.');
}

{
 vm.runInContext(fs.readFileSync(path.join(dir,'caps_family_verify.js'),'utf8'),sandbox,{filename:'caps_family_verify.js'});
 const Verify=vm.runInContext('CapsFamilyVerify',sandbox);
 const set=(branch='20')=>{
  const d={...reducing,tables:new Map(reducing.tables)};
  d.tables.set('schedule',[row('DN','Schedule'),row('15',branch),row('25','20'),row('50','20'),row('80','20.0')]);
  return Caps.mescFirst(source,d,'reducing',{...rsel,matrixIds:['pairs']},null,Caps.exportPolicy());
 };
 const a=set().accepted.find(x=>x.cells[12]===80&&x.cells[14]===15);
 assert.deepEqual(plain(a.cells.slice(16,20)),['20.0','0.787','20','20']);
 const c=plain(a.cells); c[0]='12346';c[17]='0.788';
 const reference={rows:[{number:12,cells:c}]};
 const compare=(x=a,r=reference,id='12346')=>Verify.reducingInchReview([x],r,id);
 assert.deepEqual(plain(compare().map(r=>[r.end,r.mm,r.inches,r.referenceAddress,r.referenceValue,r.state])),
  [['Run','20.0','0.787','R12','0.788','Different']]);
 assert.equal(compare(a,null)[0].state,'No workbook loaded');
 assert.equal(compare()[0].referenceOnly,true);
 assert.equal(compare(a,reference,'12345')[0].state,'No same-revision workbook row');
 assert.equal(compare(a,{rows:[...reference.rows,{number:13,cells:c}]} )[0].state,'Multiple workbook rows');
 const change=(index,value)=>({rows:[{number:12,cells:c.map((v,i)=>i===index?value:v)}]});
 assert.equal(compare(a,change(5,'B'))[0].state,'No same-revision workbook row');
 assert.equal(compare(a,change(28,'DIFFERENT MATERIAL'))[0].referenceValue,null);
 assert.equal(compare(a,change(16,'20'))[0].referenceValue,null);
 assert.equal(compare(a,change(17,'0.7870'))[0].state,'Match');
 const both=set('8.7').accepted.find(x=>x.cells[12]===80&&x.cells[14]===15);
 assert.deepEqual(plain(Verify.reducingInchReview([both],null,'').map(x=>[x.end,x.mm,x.inches])),
  [['Run','20.0','0.787'],['Branch','8.7','0.343']]);

 const scoped={classId:'12346',wordClass:'12346',wordRevision:source.classIdentity.classRevision,revision:source.classIdentity.classRevision};
 const pair=(r=reference,scope=scoped)=>Verify.reducingPairReview([a],r,scope);
 const validPair=pair();
 assert.equal(validPair.rows[0].status,'Qualified identity');
 const referenceOnlyPair=pair(reference,{...scoped,wordClass:'OTHER'});
 assert.equal(referenceOnlyPair.referenceOnly,true);
 assert.equal(referenceOnlyPair.rows[0].status,'Base-class reference only');
 assert.ok(referenceOnlyPair.rows[0].ends.every(e=>!e.catalogueEligible));
 assert.deepEqual(plain(validPair.rows[0].ends.map(x=>[x.end,x.mode,x.state,x.catalogueEligible])),
  [['Run','metric wall','Different',false],['Branch','schedule','Match',true]]);
 for(const i of [12,14,26]){
     const wrong=pair(change(i,i===26?'1234567890':100));
     assert.equal(wrong.rows[0].status,'No matching size pair');
     assert.equal(wrong.rows[0].ends[0].workbook,null);
 }
 assert.equal(pair(change(5,'B')).rows[0].status,'No matching size pair');
 const historical=pair(change(5,'B'),{...scoped,revision:'B'});
 assert.equal(historical.historical,true);
 assert.equal(historical.rows[0].status,'Historical comparison only');
 assert.ok(historical.rows[0].ends.every(x=>!x.catalogueEligible));
 const mixed=pair({rows:[...reference.rows,...change(5,'B').rows]});
 assert.equal(mixed.rows[0].status,'Qualified identity');
 assert.equal(pair({rows:[...reference.rows,...reference.rows]}).rows[0].status,'Multiple workbook rows');
 for(const i of [4,9,28]){
     const wrong=pair(change(i,'other'));
     assert.equal(wrong.rows[0].status,'Specification conflict');
     assert.equal(wrong.rows[0].ends[0].workbook,null);
 }
 assert.equal(pair(change(16,'20')).rows[0].ends[0].state,'Different wall type');
 assert.equal(pair(change(18,'')).rows[0].ends[1].state,'Workbook field missing');
 assert.equal(pair(change(17,'')).rows[0].ends[0].state,'Workbook inch value missing');
 const omitted={...a,cells:a.cells.map((v,i)=>i===17?'':v)};
 const bothBlank=Verify.reducingPairReview([omitted],change(17,''),scoped).rows[0].ends[0];
 assert.equal(bothBlank.state,'Word inch value missing');
 assert.equal(bothBlank.catalogueEligible,false);
 assert.equal(pair(change(17,'BAD')).rows[0].ends[0].state,'Invalid metric inch evidence');

 assert.equal(pair(change(12,100)).workbookOnly.length,1);

 const fi=c.map((v,i)=>({6:'E45B',9:'Elbow 45 deg LR bw',11:'FI',14:'',15:'',18:'',19:'',28:'Grade A'})[i]??v);
 const fd={component:'E45B',description:'Elbow 45 deg LR bw',material:'Grade A'};
 const held=[{mesc:fi[26],at:{dn:+fi[12]},reason:'Ambiguous Word material',definitionCandidates:[fd,{...fd,material:'Grade B'}]}];
 const f2=fi.map((v,i)=>i===28?'Grade B':v), f3=fi.map((v,i)=>i===5?'X':v);
 const book={rows:[{number:8,cells:fi},{number:9,cells:f2},{number:10,cells:f3}]};
 const std=Verify.reducingPairReview([],book,{...scoped,family:'fittings',rating:fi[4],held});
 assert.equal(std.rows.length,0);
 assert.deepEqual(plain(std.materialHolds[0].candidates.map(d=>d.referenceRows)),[[8],[9]]);
 const notSameRating=Verify.reducingPairReview([],book,{...scoped,family:'fittings',rating:'999',held});
 assert.deepEqual(plain(notSameRating.materialHolds[0].candidates.map(d=>d.referenceRows)),[[],[]]);
 assert.equal(std.workbookOnly.length,2);

 assert.equal(a.cells[17],'0.787');

 console.log('Reducing inch comparison passed: decimal token, literal schedule, both ends, unique class/revision/equivalent wall and material, comparison-only.');
}

{
 const title='Std boltset standard flg',stock=row('15','4','½','x','60','0001230001');
 const draftSource={...source,classIdentity:{...source.classIdentity,classId:'13421T0',classRevision:'L'}};
 const wordTitle=cell(title).fact;
 const frame={id:'bm',kind:'bolt',title,number:7,section:'Standard',start:0,titleFact:wordTitle};
 const def={id:'bd',family:'standard',number:2,section:'Standard'};
 const dd={...discovery,matrices:{...discovery.matrices,standard:[frame],coated:[]},
    contexts:[def],tables:new Map([['bm',[stock]],['bd',[row('STBT','Studbolt with nuts','-','GRADE-A')]]])};
 const ss={standard:{matrixIds:['bm'],contextIds:['bd'],scheduleId:''}};
 const ref=Caps.parseNominalReferencePairs('Bolt length (mm),Bolt length (in)\r\n60,2⅜\r\n');
 assert.throws(()=>Caps.parseNominalReferencePairs('Bolt length (mm),Bolt length (in)\n60,2⅜\n60,3\n'),/unique/);
 const nominal=Caps.buildMasterDraft('nominal',draftSource,dd,ss,{pairs:ref,pairLabel:'owner table'}).rows[0];
 assert.deepEqual(plain([nominal.values.class_number,nominal.values.mesc,nominal.values.nominal_length_in]),['13421T0','0001230001','2⅜']);
 assert.match(nominal.values.source_reference,/Reference pairs: owner table; Word table 7, row 1/);
 const compiled=Caps.compileMasterDraft('nominal',[nominal]);
 assert.equal(Object.values(compiled.entries)[0].value,'2⅜');
 const different=Object.fromEntries(Object.entries(compiled.entries).map(([k,r])=>[k,{...r,value:'3'}]));
 const held=Caps.buildMasterDraft('nominal',draftSource,dd,ss,{pairs:ref,entries:different}).rows[0];
 assert.equal(held.values.nominal_length_in,'');assert.match(held.authority,/Conflict/);
 assert.equal(Caps.compileMasterDraft('nominal',[held]).omitted,1);
 const v=Caps.buildMasterDraft('variant',draftSource,dd,ss).rows[0];
 assert.deepEqual(plain([v.values.word_studbolt_code,v.values.caps_variant_code]),['STBT','']);
 assert.equal(Caps.compileMasterDraft('variant',[v]).entries,null);
 v.values.caps_variant_code='BSFT';v.values.source_reference='Owner accepted test reference';
 const ve=Caps.compileMasterDraft('variant',[v]).entries;
 assert.equal(Object.values(ve)[0].variantCode,'BSFT');
 assert.equal(Caps.buildMasterDraft('variant',{...draftSource,classIdentity:{...draftSource.classIdentity,classRevision:'M'}},dd,ss,{entries:ve}).rows[0].values.caps_variant_code,'');
 dd.tables.set('bm',[stock,stock]);const duplicates=Caps.buildMasterDraft('nominal',draftSource,dd,ss,{pairs:ref});
 assert.equal(duplicates.held,2);assert.equal(duplicates.rows.length,0);
 console.log('Word-first master drafts: literal nominal pairs, alphanumeric Word class, blocked conflicts, editable CAPS reference, revision isolation and duplicate rejection passed.');
}

{

 const Verify=vm.runInContext('CapsFamilyVerify',sandbox);
 const assembly='Std boltset standard flg', material='ASTM A320-L43/A194-7L';
 const nominal={key:'nominal-1',values:{family:'standard',assembly_title:assembly,pipe_dn:'40',mesc:'8138661591',
     bolt_count:'4',bolt_diameter_in:'½',bolt_length_mm:'90'}};
 const variant={key:'variant-1',values:{family:'standard',assembly_title:assembly},wordDefinitions:[{code:'STBT',material}]};
 const c=Array(30).fill('');Object.entries({0:'13421',4:'150',5:'L',6:'STBT',7:'BSFT',9:'Studbolt with nuts',
     10:assembly,11:'OT',20:'40',22:'½',23:'90',24:'3⅝',25:'4',26:'8138661591',28:material}).forEach(([i,v])=>c[i]=v);
 const input={classId:'13421',revision:'L',rating:150,referenceClass:'13421'};
 const mutate=(i,v)=>c.map((x,k)=>k===i?v:x);
 const run=(rows,inputDelta={})=>Verify.ordinaryBoltMasterReferences([nominal],[variant],
     {sha256:'000000000000',rows:rows.map((cells,i)=>({cells,number:i+2}))},{...input,...inputDelta});
 const rates=x=>[x.nominalCount,x.variantCount,x.materialConflicts];
 assert.deepEqual(rates(run([c])),[1,1,0]);
 const otherClass=run([c],{classId:'13421T0'});
 assert.deepEqual(rates(otherClass),[0,0,0]);
 assert.equal(otherClass.referenceOnly,true);
 assert.equal(Object.keys(otherClass.entries).length,0);
 assert.equal(Verify.boltSuggestions(null,null,'13421','L',150,'13421T0').proposals.length,0);
 assert.deepEqual(rates(run([c],{referenceClass:''})),[0,0,0]);
 assert.deepEqual(rates(run([mutate(5,'M')])),[0,0,0]);
 assert.deepEqual(rates(run([mutate(5,'M')],{classId:'13421'})),[0,0,0]);
 assert.deepEqual(rates(run([c,mutate(5,'M')],{classId:'13421'})),[1,1,0]);
 assert.deepEqual(rates(run([c,c])),[0,0,0]);
 for(const [i,v] of [[0,'other'],[4,'300'],[10,'Std boltset orifice flg'],[20,'50'],[22,'¾'],[23,'91'],[25,'8'],[26,'8138661592']])
     assert.deepEqual(rates(run([mutate(i,v)])),[0,0,0]);
 assert.deepEqual(rates(run([mutate(28,'ASTM A193-B7M/A194-2HM')])),[1,0,1]);
 assert.match(run([mutate(28,'ASTM A193-B7M/A194-2HM')]).notes['variant-1'],/A320-L43.*A193-B7M/);
 assert.deepEqual(rates(run([mutate(28,'')])),[1,0,0]);
 assert.deepEqual(rates(run([mutate(6,'STB1')])),[1,0,0]);
 assert.deepEqual(rates(run([mutate(24,'')])),[0,1,0]);
 assert.equal(run([c]).entries['nominal-1'].value,'3⅝');
 assert.equal(run([c]).entries['variant-1'].variantCode,'BSFT');
 const cite='CAPS 13421 Rev L; workbook 000000000000; row 2';
 const nominalCsv=id=>Caps.nominalMasterColumns.join(',')+'\n'+
     [id,'L','standard',assembly,40,'8138661591',4,nominal.values.bolt_diameter_in,90,run([c]).entries['nominal-1'].value,cite].join(',');
 const variantCsv=id=>Caps.variantMasterColumns.join(',')+'\n'+[id,'L','standard',assembly,'STBT','BSFT','Reference: '+cite].join(',');
 assert.throws(()=>Caps.parseNominalMaster(nominalCsv('13421')),/reference only/);
 assert.throws(()=>Caps.parseNominalMaster(nominalCsv('13421T0')),/reference only/);
 assert.throws(()=>Caps.parseVariantMaster(variantCsv('13421')),/reference only/);
 assert.throws(()=>Caps.parseVariantMaster(variantCsv('13421T0')),/reference only/);
 console.log('Ordinary bolt workbooks: positive witness, revision/class scope, duplicate, physical and material controls passed.');
}

{
 const verify=vm.runInContext('CapsFamilyVerify',sandbox);
 const title='Std bolt set flange Joint with PE x PE Lining';
 const v={title,group:'flange',key:Caps.compactKey('flange',50,8,'\u215D',270,'8138662741'),mm:270};
 const definition={code:'STBT',material:'ASTM A193B7M/A1942HM'};
 const c=Array(30).fill('');
 Object.entries({0:'base',4:'150',5:'01',6:definition.code,7:'BSFT',9:'Studbolt with nuts',10:title,11:'OT',20:'50',22:'5/8',23:'270',24:'10 5/8',25:'8',26:'8138662741',28:definition.material}).forEach(([i,x])=>c[i]=x);
 const run=(rows,cls='base',revision='01',rating=150)=>verify.compactBoltReview({variants:[v],definitions:[definition]},
    {rows:rows.map((cells,i)=>({cells,number:i+2}))},cls,revision,rating);
 const a=run([c]);
 assert.equal(a.matched,1);
 assert.deepEqual([...a.groups.flange],['BSFT']);
 assert.deepEqual(plain([...a.lengths.get(270)]),[['10\u215D',[2]]]);
 for(const [i,value] of [[6,'STB1'],[28,''],[28,'Different material']]){
  const changed=c.map((x,j)=>i===j?value:x);
  const x=run([changed]);assert.equal(x.matched,1);
  assert.deepEqual([...x.groups.flange],[]);
  assert.deepEqual([...x.unqualified.flange],['BSFT']);
  assert.deepEqual(plain([...x.lengths.get(270)]),[['10\u215D',[2]]]);
 }
 assert.equal(run([c,c]).matched,0);
 assert.equal(run([c],'wrong').matched,0);
 assert.equal(run([c],'base','02').matched,0);
 assert.equal(run([c],'base','01',300).matched,0);
 for(const [i,x] of [[10,title+' other'],[20,'80'],[22,'3/4'],[23,'280'],[25,'4'],[26,'8138662742']])
  assert.equal(run([c.map((x0,j)=>i===j?x:x0)]).matched,0);
 console.log('Compact popup comparison: exact dimensions, identity, rating, duplicates and lookup-only evidence controls passed.');
}

{
 const h=Caps.variantMasterColumns.join(',');
 const prefix='12345,A,standard,Std boltset flange,STBT,BSFT,';
 for(const citation of ['CAPS 12345 Rev A; workbook abcdef123456; row 8','User confirmed; CAPS 12345 Rev A; abcdef123456; workbook rows 8','Comparison workbook 12345 Rev A; row 8','13421_n26.xlsx Sheet1 row 8'])
    assert.throws(()=>Caps.parseVariantMaster(h+'\n'+prefix+citation),/reference only/);
 assert.equal(Object.keys(Caps.parseVariantMaster(h+'\n'+prefix+'Independent approved catalogue 8')).length,1);
 const e=(field,key)=>JSON.stringify([field,key]);
 const saved=Caps.savedCompactProfile({codes:{flange:'OLD',spacer:'OLDER',unknown:'NONE'},lengths:{60:'2',70:'3'},
   reviewChoices:{60:true,70:true},evidence:{
     [e('codes','flange')]:{workbookSha:'abcdef123456',workbookClass:'12345'},
     [e('codes','spacer')]:{reference:'User confirmed; CAPS 12345 Rev A; abcdef123456; workbook rows 8'},
     [e('lengths','60')]:{reference:'Comparison workbook different Rev A; row 8'},
     [e('lengths','70')]:{reference:'Owner nominal length CSV: approved.csv'}
   }});
 assert.equal(saved.quarantined,4);
 assert.equal(Object.keys(saved.codes).length,0);
 assert.deepEqual(plain(saved.lengths),{70:'3'});
 assert.deepEqual(plain(saved.reviewChoices),{70:true});
 const v2=Caps.savedCompactProfile({authorityVersion:2,codes:{flange:'OK'},evidence:{[e('codes','flange')]:{sourceType:'approved-input',reference:'Operator entered'}}});
 assert.equal(v2.codes.flange,'OK');
 assert.equal(Caps.exportPolicy({variantMaster:{one:{reference:'CAPS 12345 Rev A; workbook abcdef123456'}},nominalMaster:{two:{reference:'Owner table'}}}).variantMaster,null);
 assert.equal(Caps.exportPolicy({nominalMaster:{two:{reference:'Owner table'}}}).nominalMaster.two.reference,'Owner table');
 console.log('Benchmark authority: tagged imports blocked; old compact values and flags quarantined; owner values retained.');
}

{
 const title='Coated boltset std flange';
 const row=Array(30).fill('');
 Object.assign(row,{0:'13421',1:'Steel',2:'0',3:'0',4:'150',5:'N',6:'STB1',7:'BSF1',9:'Studbolt with nuts',10:title,11:'OT',20:'15',21:'½',22:'½',23:'60',24:'2⅜',25:'4',26:'8140170231',28:'Material A'});
 const r={family:'coated',classId:'13421',revision:'N',accepted:[{key:Caps.boltKey('coated',title,'15','8140170231'),cells:row}]};
 const Verify=vm.runInContext('CapsFamilyVerify',sandbox);
 const run=(index,value)=>{const w=[...row];w[5]='M';if(index!==null)w[index]=value;return Verify.compare(r,{rows:[{number:2,cells:w}]});};
 assert.equal(run(null).matched,1);assert.equal(run(null).conflicts.length,0);
 assert.equal(run(null).revisionDifferences.M,1);
 assert.deepEqual(plain(run(7,'BAD').conflicts[0].differences.map(x=>x.field)),[Caps.columns[7]]);
 assert.deepEqual(plain(run(24,'2¾').conflicts[0].differences.map(x=>x.field)),[Caps.columns[24]]);
 console.log('Same-class benchmark: revision metadata only; H and Y differences reported independently.');
}

// A partial Word review must not replace approved rows from other class/revision scopes.
{
 const header=Caps.variantMasterColumns.join(',');
 const old='12345,A,standard,Std boltset flange,STBT,TEST1,"prior authority, line 4"';
 const keep='13421,N,coated,Coated boltset std flange,STB1,TEST2,Independent retained source';
 const reviewed='13421,N,coated,Coated boltset std flange,STB1,TEST3,New independent approval';
 const csv=(...rows)=>[header,...rows].join('\n');
 const v2=JSON.stringify({schema:'caps-approved-master/v2',csv:csv(old,keep)});
 const result=Caps.mergeReviewedMaster('variant',v2,csv(reviewed));
 assert.deepEqual(Object.values(result.entries).map(x=>[x.variantCode,x.reference]),[
  ['TEST1','prior authority, line 4'],['TEST3','New independent approval']]);
 assert.throws(()=>Caps.mergeReviewedMaster('variant',v2,csv(old.replace('boltset flange','boltset orifice'))),/assigned to two/);
 assert.throws(()=>Caps.mergeReviewedMaster('variant','{"schema":"unknown"}',csv(reviewed)),/nothing was replaced/);
 const legacy=csv(old,keep);
 const migrated=Caps.mergeReviewedMaster('variant',legacy,csv(reviewed));
 assert.equal(migrated.stored.legacyBackup,legacy);
 assert.deepEqual(Object.values(migrated.entries).map(x=>x.variantCode),['TEST3']);
 const nHeader=Caps.nominalMasterColumns.join(',');
 const nominal='12345,A,coated,Coated boltset std flange,15,8140170231,4,1/2,60,2 3/8,Owner supplied nominal length: independent table';
 const n2=nominal.replace('8140170231','8140170232');
 const n=Caps.mergeReviewedMaster('nominal',nHeader+'\n'+nominal,nHeader+'\n'+n2);
 assert.equal(Object.values(n.entries).length,2);
 assert.match(n.stored.legacyBackup,/8140170231/);
 const iHeader=Caps.instrumentMasterColumns.join(',');
 const iRow='12345,A,standard,50,8138662761,STBT,TEST1,4,7/8,160,6 1/2,Material A,approved,Fig.HL,Independent source';
 const iCsv=iHeader+'\n'+iRow;
 const i=Caps.mergeReviewedMaster('instrument',JSON.stringify({schema:'caps-approved-master/v2',csv:iCsv}),iHeader+'\n'+iRow.replace('8138662761','8138662762'));
 assert.equal(Object.values(i.entries).length,2);
 console.log('Reviewed saves preserve unrelated rows; validation rejects conflicts; legacy data stays quarantined.');
}

{
 for(const raw of ['Coated bolt-set blind / spc','Coatedboltsetblindspc','Coated  boltset blind-spacer']){
    const z=Caps.boltHeadingMatch(raw);
    assert.equal(z.title,'Coated boltset blind/spc');assert.equal(z.mode,'normalized');
 }
 assert.deepEqual(plain(Caps.boltHeadingMatch('Std boltset monoflg.').candidates.map(x=>x.title)),[
    'Std boltset monoflg. ball','Std boltset monoflg.sliml']);
 assert.equal(Caps.boltHeadingMatch('Boltset blind/spacer').candidates.length,2);
 assert.equal(Caps.boltHeadingMatch('Coated boltset orifice').mode,'review');
 assert.equal(Caps.boltHeadingMatch('Std boltset mrun flg.').mode,'exact');
 assert.equal(Caps.boltHeadingMatch('Std bolt set flange Joint with gasket').mode,'exact');
}

{
 const parent={};
 const bolt=(title,mesc='8140170251')=>[[row(title)],[row('DN','nr','inch','x','mm','MESC number')],
   [row('15','4','1/2','x','70',mesc)]];
 const read=(body,choices={})=>Caps.discover({...source,tables:[[row('BOLTING')],...body].map(
  (fixtureRows,i)=>({id:'fuzzy-'+i,number:i+1,part:'word/document.xml',fixtureRows,table:{parentElement:parent}}))},choices);
 const normal=read([...bolt('Coated bolt-set blind / spc'),...bolt('Std boltset standard flg','8138661531')]);
 assert.equal(normal.matrices.coated[0].title,'Coated bolt-set blind / spc');
 assert.equal(normal.matrices.coated[0].mappingTitle,'Coated boltset blind/spc');
 assert.equal(normal.matrices.standard.length,1);
 const unknown=read([...bolt('Coat boltset unusual form'),...bolt('Std boltset standard flg')]);
 assert.equal(unknown.matrices.coated.length,0);
 assert.equal(unknown.matrices.standard.length,1);
 const duplicate=read([...bolt('Coatedboltsetblindspc'),...bolt('Coated boltset blind/spc','8140170252')]);
 assert.equal(duplicate.matrices.coated.length,0);
 assert.equal(duplicate.boltHeadingReviews.length,2);
 const instrument=read(bolt('Coated boltset lapflg ins'));
 assert.equal(instrument.matrices.coated.length,0);
 assert.match(instrument.boltHeadingReviews[0].reason,/Instrument/);
 const pending=read([...bolt('Std boltset monoflg.'),...bolt('Std boltset standard flg')]);
 assert.equal(pending.matrices.standard.length,1);
 assert.equal(pending.boltHeadingReviews.length,1);
 const done=read([...bolt('Std boltset monoflg.'),...bolt('Std boltset standard flg')],{'fuzzy-1':'Std boltset monoflg. ball'});
 assert.equal(done.matrices.standard.length,2);
 assert.equal(done.matrices.standard[0].title,'Std boltset monoflg.');
 assert.equal(done.matrices.standard[0].mappingTitle,'Std boltset monoflg. ball');
 const master=Caps.parseVariantMaster(Caps.variantMasterColumns.join(',')+
    '\n12345,A,coated,Coated boltset blind/spc,STB1,TESTH,Independent test source');
 const policy=Caps.exportPolicy({variantMaster:master});
 assert.equal(Caps.resolveBoltVariant(policy,{classId:'12345',classRevision:'A'},'coated','Coatedboltsetblindspc','','').variantCode,'TESTH');
 for(const identity of [{classId:'99999',classRevision:'A'},{classId:'12345',classRevision:'B'}])
    assert.match(Caps.resolveBoltVariant(policy,identity,'coated','Coatedboltsetblindspc','','').error,/No exact/);
 assert.match(Caps.resolveBoltVariant(policy,{classId:'12345',classRevision:'A'},'coated','Coated boltset unknown catalogue form','','').error,/No exact/);
 console.log('Heading discovery controls: raw K, good next table, duplicate and instrument holds, explicit truncation review, exact scoped H.');
}

{
 const schema='caps-bolt-short-name-reference/v1', title='Coated boltset mrun flg';
 const example=(classId,revision,referenceRevision,code)=>({classId,revision,referenceRevision,family:'coated',title,code,count:4,reference:'Test pair evidence'});
 const raw=entries=>JSON.stringify({schema,entries});
 const rows=Caps.parseBoltShortNameReferences(raw([
    example('54321','M','M','TEST1'),example('12345','A','B','TEST2'),example('12345','A','A','TEST3'),
    {...example('54322','A','A','TEST3'),title:'Coated bolt-set mrun/flg'}
 ]));
 const options=Caps.boltShortNameOptions(rows,{classId:'12345',classRevision:'A'},'coated',title);
 assert.deepEqual(plain(options.map(r=>r.code)),['TEST3','TEST2','TEST1']);
 assert.equal(options[0].sources.length,2);
 assert.equal(Caps.boltShortNameOptions(rows,{classId:'12345',classRevision:'A'},'standard','Std boltset mrun flg.').length,0);
 assert.throws(()=>Caps.parseBoltShortNameReferences(raw([rows[0],rows[0]])),/Duplicate/);
 assert.throws(()=>Caps.parseBoltShortNameReferences(raw([{...rows[0],title:'Coated boltset lapflg ins'}])),/unsupported/);
 assert.throws(()=>Caps.parseBoltShortNameReferences(raw([{...rows[0],code:'<script>'}])),/unsupported/);
 assert.equal(Caps.resolveBoltVariant(Caps.exportPolicy(),{classId:'12345',classRevision:'A'},'coated',title,'','').variantCode,'');
 console.log('Short-name references rank exact pairs first and do not become approved master values.');
}

// MESC BW wall rule captures both nominal schedule columns (not a conversion
// of integer schedule designations), including expanded exact valve suffix.
{
 const valveMatrix={id:'vm',number:12,section:'Standard',kind:'wide',dns:['15','20','25','40']};
 const vdef=(code,desc,material='GRADE-B')=>row(code,desc,'DN 15-40',material);
 const vgrid=[row('Valves','Nominal Diameter (DN)'),row('Description','MESC','15','20','25','40'),
    row('GLOBE VLV BLLW. SEAL BW','773138','7531','7541','7551','7571'),
    row('GATE VLV BLLW. SEAL BW','772131','1531','1541','1551','1571'),
    row('GLOBE VLV SW','773107','6631','6641','6651','6671'),
    row('GLOBE VLV BWT','773107','7631','7641','7651','7671')];
 const defs=[vdef('GJAOB','VLV BLLW. SEAL BW'),vdef('GWAOB','GATE VLV BLLW. SEAL BW'),vdef('GJAOS','GLOBE VLV SW'),vdef('NOTBW','GLOBE VLV BWT')];
 const schedules=[row('DN','Schedule'),row('15','80'),row('20','20.0'),row('25','10S'),row('40','8.7')];
 const dv={...discovery,matrices:{...discovery.matrices,valves:[valveMatrix]},contexts:[{id:'vd',number:8,section:'Standard',family:'valves'}],
  tables:new Map([...discovery.tables,['vm',vgrid],['vd',defs],['schedule',schedules]])};
 const opts={matrixIds:['vm'],contextIds:['vd'],scheduleId:'schedule'};
 const check=(mut={})=>{const x={...dv,tables:new Map(dv.tables)};for(const [k,v] of Object.entries(mut))x.tables.set(k,v);return Caps.mescFirst(source,x,'valves',opts,null,Caps.exportPolicy());};
 const z=check();assert.equal(z.accepted.length,16);
 const actual=z.accepted.filter(r=>r.cells[6]==='GJAOB');assert.equal(actual.length,4);
 assert.deepEqual(plain(actual.map(r=>r.cells.slice(16,20))),[['80','80',null,null],['20.0','0.787',null,null],['10S','10S',null,null],['8.7','0.343',null,null]]);
 assert(actual.every(r=>r.cells[9]==='GLOBE VLV BLLW. SEAL BW'&&r.derived.valveTypePrefixRecovery.definitionDescription==='VLV BLLW. SEAL BW'));
 assert(z.accepted.filter(r=>['GJAOS','NOTBW'].includes(r.cells[6])).every(r=>r.cells.slice(16,20).every(x=>x===null)));
 for(const r of actual)for(const i of [16,17])assert.equal(r.fields.find(f=>f.index===i).sources[0].raw,r.cells[16]);
 const amb=check({vd:[...defs,vdef('OTHER','VLV BLLW. SEAL BW','GRADE-C')]});assert.equal(amb.accepted.filter(r=>r.cells[6]==='GJAOB').length,0);
 const competing=check({vm:[...vgrid,row('CHECK VLV BLLW. SEAL BW','771137','8531','8541','8551','8571')]});assert.equal(competing.accepted.filter(r=>r.cells[6]==='GJAOB').length,0);
 const missing=check({schedule:schedules.filter(r=>r[0].text!=='20')});assert.equal(missing.accepted.length,14);assert(missing.rows.filter(r=>r.at.dn===20&&r.description.endsWith(' BW')).every(r=>r.status==='held'));
 const duplicate=check({schedule:[...schedules,row('20','40')]});assert.equal(duplicate.accepted.length,14);
 const malformed=check({schedule:schedules.map(r=>r[0].text==='20'?row('20','unknown'):r)});assert.equal(malformed.accepted.length,14);
 const unselected=Caps.mescFirst(source,dv,'valves',{...opts,scheduleId:''},null,Caps.exportPolicy());assert.equal(unselected.accepted.length,8);assert(unselected.accepted.every(r=>!r.cells[16]));
 console.log('BW valve checks passed: integer schedule, decimal wall including .0, exact source facts, standalone token, exact suffix recovery, ambiguity/missing/duplicate/unselected holds.');
}

// Public, self-contained mapping contract: logical continuations are authentic source
// facts, not concatenated pseudo-cells. Test remains useful without private Word fixtures.
{
 const matrix={id:'logical-vm',number:12,section:'Standard',kind:'wide',dialect:'split-valves/v1',dns:['15'],start:2,definitionIds:['logical-vd']};
 const vm=[row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','15'),row('Ball valve test flgd','123456','0001')];
 const rec=(defRows)=>({row:1,code:'BVTEST',cellIds:defRows[0].map(c=>c.fact.id),continuationCellIds:defRows.slice(1).flatMap(r=>r.slice(1).filter(c=>c.text).map(c=>c.fact.id)),columns:[0,1,2,3].map(j=>({column:j+1,fragments:defRows.flatMap((r,i)=>r[j].text?[{kind:i===0?'primary':'continuation',row:i+1,column:j+1,cellId:r[j].fact.id,raw:r[j].fact.raw}]:[])}))});
 const prepare=(defs)=>{const d={...discovery,matrices:{...discovery.matrices,valves:[matrix]},contexts:[{id:'logical-vd',number:7,section:'Standard',family:'valves',dialect:'split-valves/v1'}],tables:new Map([...discovery.tables,['logical-vm',vm],['logical-vd',defs]])};return {d,src:{...source,structure:{provenanceMode:'audited-docx',blocks:[{kind:'material-definitions',tableId:'logical-vd',definitions:[rec(defs)]}]}}};};
 const opts={matrixIds:['logical-vm'],contextIds:['logical-vd'],scheduleId:''};
 const moved=prepare([row('BVTEST','','','Body: A'),row('','Ball valve test flgd','DN 15-40','Trim: B')]);
 const ok=Caps.mescFirst(moved.src,moved.d,'valves',opts,null,Caps.exportPolicy());
 assert.equal(ok.accepted.length,1);const r=ok.rows[0];assert.equal(r.status,'ready');assert.equal(r.cells[28],'Body: A\nTrim: B');const ac=r.fields.find(f=>f.index===28);assert.equal(ac.basis,'derived');assert.deepEqual(plain(ac.sources.map(f=>f.raw)),['Body: A','Trim: B']);assert.equal(ac.supporting[0].value,'Trim: B');assert.equal(ac.supporting[0].includedInOutput,true);assert.deepEqual(plain(r.logicalDefinition.continuations.map(f=>f.column)),[2,3,4]);
 assert.equal(ac.composition,'verbatim-word-fragments/v1');
 const trace=(value,state='exported')=>Pipeline.highlights({wordSha:'w',htmlSha:'h',files:[{scope:'individual'}],items:[
  {scope:'individual',stage:'csv',state,contributors:[],fields:[{...ac,value}]}]});
 const marked=trace(ac.value);assert.deepEqual(plain(marked.exported.map(f=>f.id)),plain(ac.sources.map(f=>f.id)));
 assert(!marked.notExported.some(f=>ac.sources.some(s=>s.id===f.id)));
 assert.equal(trace('FORGED').exported.length,0);
 assert.equal(trace(ac.value,'ready').exported.length,0);
 assert.equal(ok.accepted[0].derived.range.id,moved.d.tables.get('logical-vd')[1][2].fact.id);
 moved.src.structure.blocks[0].definitions[0].columns[3].fragments[1].raw='FORGED';
 assert.equal(Caps.mescFirst(moved.src,moved.d,'valves',opts,null,Caps.exportPolicy()).rows[0].status,'held');
 const repeated=prepare([row('BVTEST','Ball valve test flgd','DN 15-40','Body: A'),row('','','','Trim: B'),row('','','','Additional exact note')]);
 const combined=Caps.mescFirst(repeated.src,repeated.d,'valves',opts,null,Caps.exportPolicy());
 assert.equal(combined.rows[0].cells[28],'Body: A\nTrim: B\nAdditional exact note');
 assert.deepEqual(plain(combined.rows[0].fields.find(f=>f.index===28).sources.map(f=>f.raw)),['Body: A','Trim: B','Additional exact note']);
 const multiple=prepare([row('BVTEST','Ball valve test flgd','DN 15-40','Body: A'),row('','Extra interpretation','','Trim: B')]);
 const held=Caps.mescFirst(multiple.src,multiple.d,'valves',opts,null,Caps.exportPolicy());assert.equal(held.rows[0].status,'held');assert.match(held.rows[0].reason,/multiple nonempty fragments in column B/);
 const alpha=prepare([row('BVTEST','Ball valve test flgd','DN 15-40','Body: A'),row('','','','Trim: B')]);
 alpha.d.tables.set('logical-vm',[row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','15'),row('Ball valve test flgd','12ABCD','E001')]);
 const base=Caps.mescFirst(alpha.src,alpha.d,'valves',opts,null,Caps.exportPolicy());
 assert.equal(base.rows[0].status,'held');assert.equal(base.rows[0].wordCode,'12ABCD E001');assert.equal(base.rows[0].alphaCapsCode,'12ABCDE001');
 const chosen={...opts,valveAlphaApprovals:[base.rows[0].valveAlphaKey]};
 const allowed=Caps.mescFirst(alpha.src,alpha.d,'valves',chosen,null,Caps.exportPolicy());
 assert.equal(allowed.rows[0].status,'ready');assert.equal(allowed.rows[0].wordCode,'12ABCD E001');assert.equal(allowed.rows[0].cells[26],'12ABCDE001');
 assert.deepEqual(plain(allowed.rows[0].fields.find(f=>f.index===26).sources.map(f=>f.raw)),['12ABCD','E001']);
 assert.equal(allowed.rows[0].valveAlphaNormalization.capsCode,'12ABCDE001');
 const Verify=require('node:vm').runInContext('CapsFamilyVerify',sandbox);
 const actual=allowed.accepted[0], cmp=Verify.compare({family:'valves',classId:'12345',revision:'A',accepted:[actual]},
    {rows:[{number:2,cells:actual.cells}]});
 assert.equal(cmp.matched,1);assert.equal(cmp.conflicts.length,0);assert.equal(cmp.invalid.length,0);
 const other={...matrix,id:'logical-vm-duplicate',number:13,dns:['20']};
 alpha.d.matrices.valves.push(other);
 alpha.d.tables.set(other.id,[row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','20'),row('Ball valve test flgd','12ABCD','E001')]);
 assert.equal(Caps.mescFirst(alpha.src,alpha.d,'valves',chosen,null,Caps.exportPolicy()).rows[0].status,'held','Duplicate cleaned identifier must block even when second table unselected');
 alpha.d.matrices.valves.pop();alpha.d.tables.set('logical-vm',[row('Valves','Nominal Diameter (DN)'),row('Item Description','MESC','15'),row('Ball valve test flgd','12ABCD','E002')]);
 assert.equal(Caps.mescFirst(alpha.src,alpha.d,'valves',chosen,null,Caps.exportPolicy()).rows[0].status,'held','Stale selection must not admit a changed identifier');
 console.log('Logical-source mapper: exact B/C fragments, composed AC with all D facts, stale-fact rejection and multi-fragment review passed.');
}

// Generic dynamic component policy: independent, synthetic source facts, no private fixture.
{
 const schema=Caps.dynamicPolicySchema, family='misc', dialect='split-misc/v1';
 assert.equal(schema,'caps-component-policy/v2');
 const r0=row('Miscellaneous'), r1=row('New test component','123456','0001','0002');
 const h0=row('','Nominal pipe size'),h1=row('','','15','20'),h2=row('Item description','MESC','','');
 const def=row('QZ77','New test component','DN 15-20','Test material A');
 const m={id:'new-matrix',number:5,section:'Standard',kind:'wide',dns:['15','20'],start:1,
     headerId:'dn-header',headerTable:3,dialect,definitionIds:['new-def']};
 const grids=new Map([['class',[row('Carbon steel')]],['new-matrix',[r0,r1]],['dn-header',[h0,h1,h2]],['new-def',[def]]]);
 const audited={...source,revision:'source-a',htmlSha256:'html-a',structure:{provenanceMode:'audited-docx',blocks:[]},
     ledger:new Map([...grids.values()].flat(2).map(c=>[c.fact.id,c.fact]))};
 const d={...discovery,tables:grids,matrices:{...discovery.matrices,pipe:[],misc:[m]},schedules:[],
     contexts:[{family,id:'new-def',number:2,section:'Standard',dialect}]};
 const sel={matrixIds:[m.id],contextIds:['new-def'],scheduleId:''};
 const run=(s=sel,src=audited,dis=d)=>Caps.mescFirst(src,dis,family,s,null,Caps.exportPolicy());
 const pending=run();assert.equal(pending.rows.length,2);assert(pending.rows.every(r=>r.status==='held'&&r.dynamicProposal));
 const proposal=pending.rows[0].dynamicProposal;assert.equal(proposal.key,pending.rows[1].dynamicProposal.key);
 const file={schema,key:proposal.key,fileKey:proposal.fileKey,scope:'file',schedule:'none'};
 const fileSel={...sel,dynamicFilePolicies:{[proposal.fileKey]:file}};
 const ready=run(fileSel);assert.equal(ready.accepted.length,2);
 assert(ready.rows.every(r=>r.dynamicRule.scope==='file'&&r.cells[28]==='Test material A'&&r.cells.slice(16,20).every(v=>v===null)));
 assert.equal(run(fileSel,{...audited,revision:'source-b'}).accepted.length,0);
 const remembered={schema,key:proposal.key,scope:'remember',schedule:'none'}, savedSel={...sel,dynamicPolicies:{[proposal.key]:remembered}};
 assert.equal(run(savedSel,{...audited,revision:'source-b'}).accepted.length,2);
 // Rebuild fresh source facts, not an edited/stale adapter, and independently
 // compute SHA-256 of the declared canonical material/range definition.
 const fresh=(mat,range='DN 15-20',tail=null,rev='fresh-doc',section='Standard')=>{
    const defs=[row('QZ77','New test component',range,mat),...(tail===null?[]:[row('','','',tail)])];
    const map=new Map([...grids,['new-def',defs]]);
    const records=tail===null?[]:[{kind:'material-definitions',tableId:'new-def',definitions:[{
      row:1,cellIds:defs[0].map(c=>c.fact.id),columns:[0,1,2,3].map(j=>({column:j+1,
        fragments:defs.flatMap((r,i)=>r[j].text?[{kind:i?'continuation':'primary',row:i+1,column:j+1,cellId:r[j].fact.id,raw:r[j].fact.raw}]:[])}))
    }]}];
    const source={...audited,revision:rev,htmlSha256:'html-'+rev,structure:{provenanceMode:'audited-docx',blocks:records},
      ledger:new Map([...map.values()].flat(2).map(c=>[c.fact.id,c.fact]))};
    return {src:source,dis:{...d,contexts:d.contexts.map(c=>({...c,section})),tables:map}};
 };
 const changed=(f,s=savedSel)=>run(s,f.src,f.dis);
 const same=fresh('Test material A');
 assert.equal(changed(same).accepted.length,2);
 assert.equal(changed(same).rows[0].dynamicRule.key,proposal.key);
 const canonical=JSON.stringify([schema,family,dialect,'Standard','Standard','QZ77','New test component','New test component',15,20,
   [['QZ77'],['New test component'],['DN 15-20'],['Test material A']]]);
 assert.equal(proposal.definitionSignature,require('node:crypto').createHash('sha256').update(canonical).digest('hex'));
 assert(!proposal.key.includes('Test material A'));
 for(const f of [fresh('Test material B'),fresh('Test material A','DN 10-25'),fresh('Test material A','DN 15-20','Additional trim')]){
    const r=changed(f);assert.equal(r.accepted.length,0);assert.equal(r.rows.length,2);
    assert(r.rows.every(x=>x.status==='held'&&x.dynamicProposal&&x.dynamicProposal.key!==proposal.key));
 }
 const unicode='Alloy 825 · ¾ — 鋼 '+('long exact material definition '.repeat(10));
 const long=fresh(unicode), longProposal=changed(long).rows[0].dynamicProposal;
 const longCanonical=JSON.stringify([schema,family,dialect,'Standard','Standard','QZ77','New test component','New test component',15,20,
   [['QZ77'],['New test component'],['DN 15-20'],[unicode]]]);
 assert.equal(longProposal.definitionSignature,require('node:crypto').createHash('sha256').update(longCanonical).digest('hex'));
 const baseWithTail=fresh('Test material A','DN 15-20','Trim A');
 const tailProp=changed(baseWithTail).rows[0].dynamicProposal;
 const tailPolicy={...remembered,key:tailProp.key};
 const tailSel={...sel,dynamicPolicies:{[tailProp.key]:tailPolicy}};
 assert.equal(changed(baseWithTail,tailSel).accepted.length,2);
 assert.equal(changed(fresh('Test material A','DN 15-20','Trim B'),tailSel).accepted.length,0);
 const legacyKey=JSON.stringify(['caps-component-policy/v1',family,dialect,'QZ77','New test component']);
 assert.equal(run({...sel,dynamicPolicies:{[legacyKey]:{schema:'caps-component-policy/v1',key:legacyKey,scope:'remember',schedule:'none'}}}).accepted.length,0);
 assert.equal(changed(same,fileSel).accepted.length,0);
 // Two non-overlapping definitions with the same code and description must
 // require independent decisions, even within one physical Word source.
 const splitTable=new Map(grids);
 splitTable.set('new-def',[row('QZ77','New test component','DN 15','Test material A'),row('QZ77','New test component','DN 20','Test material B')]);
 const splitSrc={...audited,revision:'split-defs',htmlSha256:'split-html',ledger:new Map([...splitTable.values()].flat(2).map(c=>[c.fact.id,c.fact]))};
 const splitDis={...d,tables:splitTable}, splitResult=run(sel,splitSrc,splitDis);
 assert.equal(splitResult.rows.length,2);
 const keys=splitResult.rows.map(r=>r.dynamicProposal.key);assert.notEqual(keys[0],keys[1]);
 const one=run({...sel,dynamicPolicies:{[keys[0]]:{...remembered,key:keys[0]}}},splitSrc,splitDis);
 assert.equal(one.accepted.length,1);assert.equal(one.accepted[0].cells[28],'Test material A');
 assert.equal(one.rows.find(r=>r.at.dn===20).status,'held');


 for(const invalid of [{...remembered,schema:'old'}, {...remembered,schedule:'arbitrary'}, {...remembered,key:'different'}])
    assert.equal(run({...sel,dynamicPolicies:{[proposal.key]:invalid}}).accepted.length,0);
 assert.equal(run({...sel,dynamicPolicies:{[proposal.key]:{...remembered,schedule:'word'}}}).accepted.length,0);
 const wordSel={...sel,dynamicPolicies:{[proposal.key]:{...remembered,schedule:'word'}}};
 const scheduleGrid=[row('DN','Schedule'),row('15','40S'),row('20','80S')];
 const wordDis={...d,matrices:{...d.matrices,valves:[{id:'v',number:4,headerId:m.headerId,section:'Standard'}]},
     tables:new Map([...grids,['new-schedule',scheduleGrid]]),
     schedules:[{id:'new-schedule',number:1,start:1,dialect:'split-pipe/v1',section:'Standard',valveMatrixIds:['v']}]};
 const scheduled=run(wordSel,audited,wordDis);
 assert.deepEqual(plain(scheduled.accepted.map(r=>r.cells.slice(16,20))),[['40S','40S',null,null],['80S','80S',null,null]]);
 const missingSchedule={...wordDis,tables:new Map(wordDis.tables)};
 missingSchedule.tables.set('new-schedule',[scheduleGrid[0],scheduleGrid[1],row('20','')]);
 assert.equal(run(wordSel,audited,missingSchedule).accepted.length,1);
 const wrongSection={...wordDis,schedules:[{...wordDis.schedules[0],valveMatrixIds:[]}]};
 assert.equal(run(wordSel,audited,wrongSection).accepted.length,0);

 assert.equal(run({...sel,dynamicFilePolicies:{[proposal.fileKey]:{...file,schedule:'skip'}}}).accepted.length,0);
 assert.equal(run(savedSel,{...audited,structure:null}).accepted.length,0);
 assert.equal(run(savedSel,{...audited,ledger:new Map()}).accepted.length,0);
 const duplicate={...d,tables:new Map(grids)};duplicate.tables.set('new-def',[def,row('QZ77','New test component','DN 15-20','Test material B')]);
 assert.equal(run(savedSel,audited,duplicate).accepted.length,0);
 const foreign={...d,contexts:d.contexts.map(c=>({...c,section:'Alternative'}))};
 assert.equal(run(savedSel,audited,foreign).accepted.length,0);
 console.log('Dynamic component policy: SHA-256 definition signature, material/range/continuation invalidation, legacy policy, UTF-8 digest, unchanged cross-file reuse, explicit file/remember/skip, stale source, invalid policy, unavailable schedule, missing ledger, duplicate and foreign definition controls passed.');
}

// Shared policy signature must also guard dynamically discovered reducing/branch definitions.
{
 const family='reducing',dialect='split-branch-ranges/v1',component='NEWB';
 const prepare=(material,range='DN 20-50',section='Standard')=>{
   const m={id:'bmatrix',number:5,section,kind:'range',branch:0,min:1,max:3,first:4,components:[component],start:1,dialect,definitionIds:['bdef']};
   const tables=new Map([...discovery.tables,['bmatrix',[row('Branch','Run','','pipe',component),row('15','40','-','40','1234567802'),row('20','50','-','50','1234567803')]],
     ['bdef',[row(component,'New branch example',range,material)]]]);
   const s={...source,revision:'branch-'+serial,htmlSha256:'branch-html-'+serial,structure:{provenanceMode:'audited-docx',blocks:[]},
      ledger:new Map([...tables.values()].flat(2).map(c=>[c.fact.id,c.fact]))};
   return {s,d:{...discovery,tables,matrices:{...discovery.matrices,reducing:[m]},contexts:[{family,id:'bdef',number:2,section,dialect}],schedules:[]}};
 };
 const selection={matrixIds:['bmatrix'],contextIds:['bdef'],scheduleId:''};
 const run=(f,sel=selection)=>Caps.mescFirst(f.s,f.d,family,sel,null,Caps.exportPolicy());
 const a=prepare('Branch alloy A'), fresh=run(a);assert.equal(fresh.rows.length,2);
 assert(fresh.rows.every(r=>r.status==='held'&&r.dynamicProposal));
 const key=fresh.rows[0].dynamicProposal.key,policy={schema:Caps.dynamicPolicySchema,key,scope:'remember',schedule:'none'};
 const saved={...selection,dynamicPolicies:{[key]:policy}};
 assert.equal(run(prepare('Branch alloy A'),saved).accepted.length,2);
 for(const f of [prepare('Branch alloy B'),prepare('Branch alloy A','DN 15-60'),prepare('Branch alloy A','DN 20-50','Alternative')]){
   const result=run(f,saved);assert.equal(result.accepted.length,0);assert.equal(result.rows.length,2);
   assert(result.rows.every(r=>r.status==='held'&&r.dynamicProposal&&r.dynamicProposal.key!==key));
 }
 console.log('Shared reducing dynamic signature: same definition reused; changed material/range/section held independently.');
}

// Exact DN-only generic thermowell definition applies to listed lengths automatically.
{
 const family='thermowell',dialect='compact-thermowell/v1',title='Thermowell flgd DN 50';
 const heading=row(title),body=[heading,row('Length (mm)','MESC number'),row('230','1111111111'),row('333','1111111112')];
 const def=[row('QZTW','Thermowell flgd DN 50','DN 50','Generic source alloy'),
            row('QZNM','Thermowell flgd DN 50 L=230 mm','DN 50','Named source alloy')];
 const m={id:'generic-tw-matrix',number:30,section:'Standard',kind:'thermowell',start:2,size:50,length:null,nps:null,
     title,titleFact:heading[0].fact,dialect,definitionIds:['generic-tw-def']};
 const grids=new Map([['class',[row('Carbon steel')]], [m.id,body],['generic-tw-def',def]]);
 const audited={...source,revision:'tw-a',htmlSha256:'tw-html-a',structure:{provenanceMode:'audited-docx',blocks:[]},
     ledger:new Map([...grids.values()].flat(2).map(c=>[c.fact.id,c.fact]))};
 const d={...discovery,tables:grids,matrices:{...discovery.matrices,pipe:[],thermowell:[m]},schedules:[],
     contexts:[{family,id:'generic-tw-def',number:29,section:'Standard',dialect}]};
 const sel={matrixIds:[m.id],contextIds:['generic-tw-def'],scheduleId:''};
 const run=(s=sel,src=audited,dis=d)=>Caps.mescFirst(src,dis,family,s,null,Caps.exportPolicy());
 const accepted=run();assert.equal(accepted.accepted.length,2);assert.equal(accepted.rows[0].cells[6],'QZNM');
 const proposal=accepted.thermowellReview.find(r=>r.length===333);assert.equal(proposal.genericProposal.code,'QZTW');assert.equal(proposal.automaticGeneric,true);
 const r=accepted.rows[1];
 assert.equal(r.cells[6],'QZTW');assert.equal(r.cells[28],'Generic source alloy');assert.equal(r.fields.find(f=>f.index===6).basis,'source');
 assert.equal(r.fields.find(f=>f.index===6).review.codeSource.raw,'QZTW');
 assert.equal(r.fields.find(f=>f.index===9).supporting[0].value,333);
 assert.equal(r.fields.find(f=>f.index===6).review.authority,'automatic-exact-source-rule/v1');
 assert.equal(run(sel,{...audited,revision:'tw-b'}).accepted.length,2); // re-derive, no saved approval
 assert.equal(run(sel,{...audited,htmlSha256:'tw-html-b'}).accepted.length,2);
 assert.equal(run(sel,{...audited,ledger:new Map()}).accepted.length,1);
 assert.equal(run(sel,{...audited,structure:null}).accepted.length,1);
 assert.equal(run().rows.some(r=>r.lengthMm===999),false);
 const duplicate={...d,tables:new Map(grids)};duplicate.tables.set('generic-tw-def',[...def,row('QZTW','Thermowell flgd DN 50','DN 50','Conflicting source alloy')]);
 assert.equal(run(sel,audited,duplicate).accepted.length,1);
 const other={...m,id:'generic-tw-other',number:31},dupMesc={...d,matrices:{...d.matrices,thermowell:[m,other]},tables:new Map(grids)};
 dupMesc.tables.set(other.id,body);
 assert.equal(run(sel,audited,dupMesc).accepted.length,1); // even if duplicate matrix not selected
 const duplicateLength={...d,tables:new Map(grids)};
 duplicateLength.tables.set(m.id,[...body,row('333','1111111113')]);
 assert.equal(run(sel,audited,duplicateLength).accepted.length,1); // conflicting same length, never assume a second item
 assert.equal(Caps.mescBatch(audited,d,{thermowell:sel},null).exports.filter(x=>x.family===family).length,2);
 console.log('Automatic generic thermowell: unseen code and listed length, exact source proof, named priority, fresh source re-derivation, missing proof, duplicate definition/length/MESC and batch controls passed.');
}

// Advisory reducer series hints are not mapping admission and cannot count expanded,
// duplicate, unqualified or previously reviewed occurrences as independent witnesses.
{
 const a=cell('MAT-A'),b=cell('MAT-B'),ar=cell('DN 15-250'),br=cell('DN 200-600');
 const candidates=[{id:a.fact.id,material:'MAT-A',materialSource:a.fact,rangeSource:ar.fact},
                   {id:b.fact.id,material:'MAT-B',materialSource:b.fact,rangeSource:br.fact}];
 const make=(mesc,table,physicalRow,src,status='ready',extra={})=>{
    const fact=cell(mesc).fact;
    return {wordCode:mesc,component:'QZRG',at:{section:'Standard',table,row:physicalRow,column:4,dn:physicalRow*10,branchDn:15},
       evidence:{mesc:fact},status,fields:[{index:28,basis:'source',value:src.raw,sources:[src]}],...extra};
 };
 const target=make('1234560001',9,20,a.fact,'held',{definitionReviewKey:'review-1',definitionCandidates:candidates});
 const w1=make('1234560002',9,2,a.fact),w2=make('1234560003',10,3,a.fact);
 const dialects=new Map([[9,'split-reducing-pairs/v1'],[10,'split-reducing-pairs/v1'],[11,'split-branch-ranges/v1']]);
 const run=rows=>{
    const facts=[a.fact,b.fact,ar.fact,br.fact,...rows.flatMap(r=>[r.evidence.mesc,...r.fields.flatMap(f=>f.sources)])];
    return Caps.groupReducerSeriesHints(rows,dialects,new Map(facts.map(f=>[f.id,f])));
 };
 const g=run([target,w1,w2]);assert.equal(g.length,1);assert.equal(g[0].suggestedCandidateId,a.fact.id);assert.equal(g[0].witnesses.length,2);
 assert.equal(run([target,w1])[0].suggestedCandidateId,null);
 assert.equal(run([target,w1,w2,make('1234560004',9,4,b.fact)])[0].suggestedCandidateId,null);
 assert.equal(run([target,w1,w2,make('1234560002',9,4,a.fact)])[0].suggestedCandidateId,null);
 assert.equal(run([target,w1,{...w2,expandedRun:{}}])[0].suggestedCandidateId,null);
 assert.equal(run([target,w1,{...w2,definitionReview:{reference:'Earlier review'}}])[0].suggestedCandidateId,null);
 assert.equal(run([target,w1,w2,make('1234560004',9,4,b.fact,'held')])[0].suggestedCandidateId,null);
 const foreign=make('1234560004',9,4,b.fact);foreign.at.section='Alternative';
 assert.equal(run([target,w1,w2,foreign,make('1234560005',11,5,b.fact)])[0].suggestedCandidateId,a.fact.id);
 assert.equal(Caps.groupReducerSeriesHints([target,w1,w2],dialects,new Map()).length,0);
 console.log('Reducer series hints: exact independent distinct literals, conflicting witnesses, duplicate/expanded/reviewed rows, unresolved witnesses, foreign section/dialect and missing proof controls passed.');
}

// Common overlap selection must bind an exact category/size/occurrence and candidate set,
// including the legacy wide matrix, not just the split reducing dialect.
{
 const d={...discovery,tables:new Map(discovery.tables)};
 d.tables.set('definition',[row('PE','PIPE SML BE','DN 15-40','GRADE-A'),row('PE2','PIPE SML BE','DN 15-20','GRADE-B')]);
 d.tables.set('schedule',[row('DN','Schedule'),row('15','80'),row('20','80')]);
 const audited={...source,revision:'overlap-a',htmlSha256:'overlap-html-a',structure:{provenanceMode:'audited-docx',blocks:[]},
     ledger:new Map([...d.tables.values()].flat(2).filter(c=>c.fact).map(c=>[c.fact.id,c.fact]))};
 const run=(s=selection,src=audited,dis=d)=>Caps.mescFirst(src,dis,'pipe',s,null,Caps.exportPolicy());
 const pending=run();assert.equal(pending.accepted.length,0);assert.equal(pending.rows.filter(r=>r.definitionReviewKey).length,2);
 const dn15=pending.rows.find(r=>r.at.dn===15),dn20=pending.rows.find(r=>r.at.dn===20);
 assert.notEqual(dn15.definitionReviewKey,dn20.definitionReviewKey);
 const choose=(r,c,reference='User confirmed Word item')=>({[r.definitionReviewKey]:{candidateId:c.id,reference,decisionMode:'category-dn-dropdown'}});
 const s={...selection,definitionReviews:choose(dn15,dn15.definitionCandidates[1])};
 const result=run(s);assert.equal(result.accepted.length,1);assert.equal(result.accepted[0].cells[12],15);assert.equal(result.accepted[0].cells[28],'GRADE-B');
 assert.equal(result.rows.find(r=>r.at.dn===20).status,'held');assert.equal(result.rows[0].definitionReview.category,'pipe');
 assert.equal(run(s,{...audited,revision:'overlap-b'}).accepted.length,0);
 assert.equal(run(s,{...audited,htmlSha256:'changed'}).accepted.length,0);
 assert.equal(run(s,{...audited,ledger:new Map()}).accepted.length,0);
 assert.equal(run({...selection,definitionReviews:choose(dn15,{id:'unrecognized'})}).accepted.length,0);
 assert.equal(run({...selection,definitionReviews:choose(dn15,dn15.definitionCandidates[1],'')}).accepted.length,0);
 const changed={...d,tables:new Map(d.tables)};
 changed.tables.set('definition',[...d.tables.get('definition'),row('PE3','PIPE SML BE','DN 15-20','GRADE-C')]);
 const proof={...audited,ledger:new Map([...changed.tables.values()].flat(2).filter(c=>c.fact).map(c=>[c.fact.id,c.fact]))};
 assert.equal(run(s,proof,changed).accepted.length,0);
 const batch=Caps.mescBatch(audited,d,{pipe:s},null,Caps.exportPolicy());assert.equal(batch.exports.filter(r=>r.family==='pipe'&&r.definitionReview).length,1);
 console.log('Legacy wide overlap choice: exact distinct DNs, candidate-set key, user confirmation, stale hashes, missing proof, forged candidate, missing reference and batch parity passed.');
}

// Same physical range MESC can expand to different run DNs, and category/DN
// confirmation cannot leak from one expanded pair to another.
{
 const d={...reducing,tables:new Map(reducing.tables)};
 d.tables.set('rdef',[row('TERB','TEE RED. BW','DN 15-80','GRADE-R'),row('TERB','TEE RED. BW','DN 50-80','GRADE-S')]);
 const audited={...source,revision:'range-overlap-a',htmlSha256:'range-overlap-html',structure:{provenanceMode:'audited-docx',blocks:[]},
     ledger:new Map([...d.tables.values()].flat(2).filter(c=>c.fact).map(c=>[c.fact.id,c.fact]))};
 const s={...rsel,mescExpandRanges:true};
 const run=(selected=s)=>Caps.mescFirst(audited,d,'reducing',selected,null,Caps.exportPolicy());
 const pending=run().rows.filter(x=>x.wordCode==='7672306999');
 assert.deepEqual(plain(pending.map(x=>x.at.dn)),[50,80]);
 assert(pending.every(x=>x.definitionReviewKey&&x.status==='held'));
 assert.notEqual(pending[0].definitionReviewKey,pending[1].definitionReviewKey);
 const pick={candidateId:pending[0].definitionCandidates[1].id,reference:'Test-only category and run DN choice',decisionMode:'category-dn-dropdown'};
 const reviewed=run({...s,definitionReviews:{[pending[0].definitionReviewKey]:pick}}).rows.filter(x=>x.wordCode==='7672306999');
 assert.equal(reviewed[0].status,'ready');assert.equal(reviewed[0].cells[28],'GRADE-S');
 assert.equal(reviewed[1].status,'held');assert.equal(reviewed[0].definitionReview.dn,50);assert.equal(reviewed[0].definitionReview.branchDn,15);
 console.log('Legacy range overlap: physical MESC with two expanded run DNs stays independently selectable; no cross-size carryover.');
}

// Read-only final review queue partition: generic unknowns are never silently treated as ready.
{
 const sourceRows=[{status:'held',family:'valves',valveAlphaKey:'x',at:{table:1,row:1,column:3,dn:15},wordCode:'v'},
  {status:'held',family:'valves',at:{table:1,row:2,column:3,dn:15},wordCode:'unknown'},
  {status:'incomplete',family:'standard',at:{table:2,row:1,column:6,dn:40},wordCode:'bolt'},
  {status:'excluded',family:'standard',at:{table:2,row:2,column:6,dn:50},wordCode:'excluded'},
  {status:'ready',family:'standard',at:{table:2,row:3,column:6,dn:50},wordCode:'ready'}];
 const result={entries:[{family:'valves',rows:sourceRows.slice(0,2),notes:[]},
  {family:'standard',rows:sourceRows.slice(2),notes:['conflicting source evidence']}],totals:{held:2,incomplete:1,excluded:1}};
 const json=JSON.stringify(result), q=Caps.mescReviewQueue(result);
 assert.equal(JSON.stringify(result),json);assert.deepEqual(plain(q.groups.map(g=>[g.key,g.rows.length])),[['valve',1],['incomplete:standard',1],['other:valves',1]]);
 assert.equal(q.notes.length,1);assert.equal(q.excluded,1);assert.equal(q.groups.reduce((n,g)=>n+g.rows.length,0),3);
}
console.log('Final review queue partition: held, incomplete, excluded, source warning and unknown fallback kept separate.');
