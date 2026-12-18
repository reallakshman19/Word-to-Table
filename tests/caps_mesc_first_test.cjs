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
