const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const dir=path.join(__dirname,'../prototype/js'), sandbox=vm.createContext({});
for(const f of ['xy_caps_config.js','caps_class_profile.js','caps_family.js'])
 vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),sandbox,{filename:f});
const Caps=vm.runInContext('CapsFamily',sandbox);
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
assert.deepEqual(plain(baseline.accepted.map(r=>r.cells)),
 plain(Caps.map(source,discovery,'pipe',selection,null,Caps.exportPolicy()).accepted.map(r=>r.cells)));
assert.deepEqual(plain(go({...selection,contextIds:[]}).rows.map(r=>r.status)),['held','held']);
assert.deepEqual(plain(go({...selection,pipeScope:{matrix:{first:3,last:3,dns:['20']}}}).rows.map(r=>r.at.dn)),[20]);
assert.equal(go({...selection,pipeScope:{matrix:{first:1,last:3,dns:['20']}}}).notes.length,1);
assert.equal(Caps.mescFirst(source,discovery,'lap',selection,null).supported,false);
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
const scopedBolt=Caps.mescFirst(source,bolts,'standard',{...bs,matrixIds:['b2']},null,Caps.exportPolicy());
assert.deepEqual(plain(scopedBolt.accepted.map(x=>x.cells[7])),['BSS1']);
console.log('Special-family checks passed: run/branch pairs, held ranges and blank branch schedules, distinct boltset uses with shared MESC and Pipe DN.');
