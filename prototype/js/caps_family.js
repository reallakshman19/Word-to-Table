/* Source-backed wide-matrix profile for Pipe and Flanges. No workbook values are used to generate CAPS rows. */
const CapsFamily = (() => {
    'use strict';
    const normalize = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    const dn = value => /^[1-9]\d{0,4}$/.test(value);
    const families = Object.freeze({
        pipe: { title: 'Pipe', matrix: 'Pipes', group: 'PI' },
        flanges: { title: 'Flanges', matrix: 'Flanges', group: 'FL' }
    });
    const columns = Object.freeze([
        'Class number','Class Material description','Ca (mm)','Ca (in)','Rating','Rev.',
        'Short name','Short name bolts','Appl code (NOT REQUIRED)','Comp Description','Comp Description bolts',
        'Comp Group(NOT REQUIRED)','Size 1 (DN)','Size 1 (NPS)','Size 2 (DN)','Size 2 (NPS)',
        'Wlth 1 (Schedule / mm)','Wlth 1 (Schedule / in)','Wlth 2 (Schedule / mm)','Wlth 2 (Schedule / in)',
        'Pipe dia (DN)','Pipe dia (NPS)','Bolt dia (in)','Bolt length (mm)','Bolt length (in)','Number of bolts',
        'MESC number','Mat. Code (Not required)','Mat Description','Comp. code  (Not required)'
    ]);
    const cell = (row, col) => row?.[col];
    const val = (row, col) => normalize(cell(row, col)?.text);
    function readTables(source) {
        return source.tables.filter(t=>t.part==='word/document.xml').map(table=>({
            table, rows: CapsExplicit.inspect(source,table)
        }));
    }
    function discover(source) {
        const tables=readTables(source);
        const matrices={pipe:[],flanges:[]}, contexts=[], schedules=[];
        let heading='';
        for(const [i,{table,rows}] of tables.entries()){
            const first=normalize(rows[0]?.[0]?.heading), second=val(rows[0],1);
            if(rows.length===1&&rows[0].length===1&&/^(?:pipe(?:s)?|flanges|table of schedules)$/i.test(first)) heading=first;
            else if(rows.length===1&&rows[0].length===1&&first) heading='';
            for(const [family,traits] of Object.entries(families)){
                if(first!==traits.matrix || normalize(rows[0]?.[1]?.heading)!=='Nominal Diameter (DN)')continue;
                const heads=rows[1]?.slice(2).map(x=>normalize(x.text))||[];
                if(val(rows[1],0)==='Item Description'&&val(rows[1],1)==='MESC'&&heads.length&&heads.every(dn)&&new Set(heads).size===heads.length){
                    matrices[family].push({id:table.id,number:table.number,title:first,dns:heads});
                }
            }
            if((heading==='Table of Schedules'&&val(rows[0],0)==='DN'&&second==='Schedule')||
                (first==='Table of Schedules'&&val(rows[1],0)==='DN'&&val(rows[1],1)==='Schedule')){
                const body=first==='Table of Schedules'?tables[i]:rows.length===1?tables[i+1]:tables[i];
                if(body?.rows.length)schedules.push({id:body.table.id,number:body.table.number,start:body===tables[i]?(first==='Table of Schedules'?2:1):0});
            }
            if(/^(?:pipes?|flanges)$/i.test(heading)&&rows.some(row=>row.length===4&&
                /^[A-Z0-9]{2,12}$/.test(val(row,0))&&/^DN \d+-\d+$/.test(val(row,2)))){
                contexts.push({family:/^pipe/i.test(heading)?'pipe':'flanges',id:table.id,number:table.number,title:heading});
            }
        }
        return {tables:new Map(tables.map(t=>[t.table.id,t.rows])), matrices, contexts, schedules};
    }
    // Explicit 30-column profile uses the application's DN/NPS lookup without the legacy numeric fallback.
    // The existing config's underscore for DN 20 is not a size; this profile declares the correct literal.
    const npsByDn=Object.freeze({...XYCapsDefaults.dn_to_nps_map,20:'\u00be'});
    function map(source, discovery, family, selection, inchesPlaces) {
        const traits=families[family];
        if(!traits)throw Error('This family does not yet have a source mapping.');
        if(![null,0,1,2,3,4,5,6].includes(inchesPlaces))throw Error('Select a corrosion-allowance precision from 0 to 6 decimal places.');
        const identity=source.classIdentity;
        if(!identity)throw Error('Word does not identify one piping class and revision.');
        const materialCell=cell(discovery.tables.get(identity.tableId)?.[0],0);
        const classMaterial=normalize(materialCell?.heading);
        const rating=source.classRating?.status==='mapped'?source.classRating:null;
        const allowance=source.classAllowance?.status==='mapped'?source.classAllowance:null;
        const caIn=allowance?CapsClassProfile.inches(allowance.mm,inchesPlaces):null;
        const issues=[], excluded=[], rows=[];
        for(const [condition,issue] of [
            [!classMaterial,'Class material description is not available from the class table.'],
            [!rating,'Rating is not uniquely stated in Word.'],
            [!allowance,'Corrosion allowance is not uniquely stated in Word.'],
            [allowance&&caIn===null,'Set the inch precision to export the converted corrosion allowance.']
        ])if(condition)issues.push({reason:issue});
        const matrixScopes=discovery.matrices[family].filter(x=>selection.matrixIds.includes(x.id));
        const contextScopes=discovery.contexts.filter(x=>x.family===family&&selection.contextIds.includes(x.id));
        const scheduleScope=discovery.schedules.find(x=>x.id===selection.scheduleId);
        const schedule=new Map();
        for(const row of (discovery.tables.get(scheduleScope?.id)||[]).slice(scheduleScope?.start??0)){
            const d=val(row,0), value=val(row,1);
            if(!dn(d)||!value){if(row.some(c=>normalize(c.text)))issues.push({table:scheduleScope.number,reason:'Unreadable schedule entry.'});continue;}
            if(!schedule.has(d))schedule.set(d,[]);
            schedule.get(d).push({value,from:cell(row,1)});
        }
        const contexts=contextScopes.flatMap(t=>discovery.tables.get(t.id).map((row,i)=>{
            const match=/^DN ([1-9]\d*)-([1-9]\d*)$/.exec(val(row,2));
            if(!match||row.length!==4||!val(row,0)||!val(row,1)||!val(row,3)||+match[1]>+match[2])return null;
            return {short:val(row,0),desc:val(row,1),lo:+match[1],hi:+match[2],mat:val(row,3),
                table:t.number,row:i+1,from:row};
        }).filter(Boolean));
        if(!matrixScopes.length||!contextScopes.length)issues.push({reason:'Select at least one matching matrix and component definition table.'});
        for(const m of matrixScopes){
            const grid=discovery.tables.get(m.id);
            for(const [i,row] of grid.slice(2).entries()){
                if(row.length!==m.dns.length+2){
                    issues.push({table:m.number,row:i+3,reason:'Matrix row width differs from the DN header.'});continue;
                }
                const description=val(row,0), stem=val(row,1);
                for(const [j,d] of m.dns.entries()){
                    const suffix=val(row,j+2), at={table:m.number,row:i+3,column:j+3,dn:+d};
                    if(suffix==='-'){excluded.push({...at,reason:'Explicit not-applicable marker'});continue;}
                    const issue=reason=>issues.push({...at,reason,source:cell(row,j+2)?.fact??null});
                    if(!description||!/^\d{1,9}$/.test(stem)||!/^\d+$/.test(suffix)||stem.length+suffix.length!==10){
                        issue('No exact ten-digit MESC from preserved stem and suffix.');continue;
                    }
                    const mesc=stem+suffix, matching=contexts.filter(x=>x.desc===description&&x.lo<=+d&&x.hi>=+d);
                    if(matching.length!==1){issue(matching.length?'Multiple component definitions match description and DN.':'No exact component definition for description and DN.');continue;}
                    const x=matching[0], needsSchedule=family==='pipe'||/^(?:WN|FLANGE SW)\s/.test(description);
                    const noSchedule=family==='flanges'&&/^(?:BLIND FLANGE|SPECTACLE BLIND|SPADE|SPACER RING)\s/.test(description);
                    if(!needsSchedule&&!noSchedule){issue('Schedule applicability has not been mapped for this flange description.');continue;}
                    const sch=schedule.get(d);
                    if(needsSchedule&&sch?.length!==1){issue('No unique schedule for this DN in the selected table.');continue;}
                    if(!Object.hasOwn(npsByDn,d)){issue('DN has no NPS entry in this profile.');continue;}
                    const scheduleValue=needsSchedule?sch[0].value:null;
                    if(!classMaterial||!rating||!allowance||caIn===null){issue('Class fields are unresolved.');continue;}
                    const output=[identity.classId,classMaterial,Number(allowance.mm),caIn,rating.rating,identity.classRevision,
                        x.short,null,null,description,null,traits.group,+d,npsByDn[d],null,null,scheduleValue,scheduleValue,
                        null,null,null,null,null,null,null,null,mesc,null,x.mat,null];
                    const direct=[identity.sources.classId,identity.sources.classRevision,materialCell.headingFact,x.from[0]?.fact,
                        x.from[3]?.fact,cell(row,0)?.fact,cell(grid[1],j+2)?.fact,needsSchedule?sch[0].from?.fact:null].filter(f=>f&&normalize(f.raw));
                    rows.push({key:JSON.stringify([x.short,+d,mesc]),cells:output,at,context:{table:x.table,row:x.row},
                        direct, derived:{stem:cell(row,1)?.fact,suffix:cell(row,j+2)?.fact,range:x.from[2]?.fact,
                            classMaterial:materialCell.headingFact,rating:rating.source,corrosion:allowance.source,
                            schedule:needsSchedule?sch[0].from?.fact:null,npsRule:'family-profile-dn-nps/v1',inchesPlaces}});
                }
            }
        }
        const keys=new Map();
        for(const r of rows)keys.set(r.key,(keys.get(r.key)||0)+1);
        const accepted=rows.filter(r=>{
            if(keys.get(r.key)===1)return true;
            issues.push({...r.at,reason:'Duplicate short name, DN and MESC in selected matrices.',key:r.key,
                notExported:r.direct});return false;
        });
        return {family,columns,accepted,issues,excluded,revision:identity.classRevision,
            classId:identity.classId,wordSha:source.revision,htmlSha:source.htmlSha256,
            selection:{...selection,inchesPlaces},profile:'caps-family-30/v1'};
    }
    return {families,columns,discover,map};
})();