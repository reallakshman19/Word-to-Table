/* Comparison and review-only suggestions. Applying a suggestion requires explicit UI approval. */
const CapsFamilyVerify = (() => {
    'use strict';
    const norm = v => String(v??'').trim().replace(/\s+/g,' ');
    const headings = CapsFamily.columns;
    // Exact positional signatures. These two material labels name different fields
    // in the two templates; matching them globally by label would swap the values.
    const shortOptionalLabels=Object.freeze({8:'Appl code',11:'Comp Group',27:'Mat. code',29:'Comp. code'});
    const conciseHeadings=headings.map((name,i)=>shortOptionalLabels[i]??name);
    const classicHeadings=conciseHeadings.map((name,i)=>({1:'Mat Description',28:'Class Material description'})[i]??name);
    const key = (family,row) => CapsFamily.isBoltFamily(family)?CapsFamily.boltKey(family,norm(row[10]),norm(row[20]),norm(row[26])):CapsFamily.rowKey(family,norm(row[6]),norm(row[12]),norm(row[14]),norm(row[26]));
    const valid = (family,row) => row.length===headings.length&&norm(row[6])&&/^[1-9]\d*$/.test(norm(row[CapsFamily.isBoltFamily(family)?20:12]))&&
        (family==='valves'?/^[A-Z0-9]{10}$/.test(norm(row[26])):/^\d{10}$/.test(norm(row[26])))&&(family!=='reducing'||/^[1-9]\d*$/.test(norm(row[14])));
    const numColumns = new Set([0,2,3,4,12,14,20,23,24,25]);
    const optional = new Set([8,27,29]);
    // Compare the literal specification and grade, not the hyphen between
    // them. Keep unlike grades (and extra qualifiers) as actual differences.
    const a106Grade=value=>/^ASTM A106[-\u2011]?([ABC])$/.exec(value)?.[1]??null;
    const a234Wpb=value=>/^ASTM A234[-\u2011]?WPB$/.test(value);
    function compare(result, reference, selectedClass='', scopedOut=null){
        const sourceClass=norm(result.classId);
        const alternate=norm(selectedClass);
        const classMapping=alternate&&alternate!==sourceClass?{
            source:sourceClass,reference:alternate,revision:result.revision
        }:null;
        const referenceClass=classMapping?.reference??sourceClass;
        const wanted=CapsFamily.families[result.family].group;
        const local=new Map(result.accepted.map(r=>[r.key,r]));
        const expected=new Map(), invalid=[], otherScope=[], otherScopeKinds={bolting:0,alternative:0}, unclassified=[];
        for(const row of reference.rows){
            if(result.family==='lap'){
                if(!CapsFamily.isLapItem(norm(row.cells[9]))||(norm(row.cells[11])&&norm(row.cells[11])!==wanted))continue;
            }else if(norm(row.cells[11])!==wanted)continue;
            if(CapsFamily.isBoltFamily(result.family)&&CapsFamily.boltFamilyForTitle(norm(row.cells[10]))!==result.family)continue;
            if(result.family==='flanges'&&/^LAP JOINT FLANGE(?:\s|$)/i.test(norm(row.cells[9]))){otherScope.push(row.number);continue;}
            if(result.family==='misc'){
                const desc=norm(row.cells[9]);
                const plug=desc==='PLUG BOSSET SW X THRD'&&norm(row.cells[6])==='BPAOW';
                const kind=norm(row.cells[7])||norm(row.cells[10])||desc==='Studbolt with nuts'?'bolting':
                    desc==='PLUG BOSSET SW X THRD'&&!plug?'alternative':null;
                if(kind){otherScope.push(row.number);otherScopeKinds[kind]++;continue;}
                if(!plug&&CapsFamily.miscSchedule(desc)===null&&!CapsFamily.isSplitMiscDescription(desc)){unclassified.push(row.number);continue;}
            }
            if(!valid(result.family,row.cells)||norm(row.cells[0])!==referenceClass||
                classMapping&&norm(row.cells[5])!==norm(result.revision)){invalid.push(row.number);continue;}
            const k=key(result.family,row.cells);
            if(!expected.has(k))expected.set(k,[]);
            expected.get(k).push(row);
        }
        const missing=[], outsideSelection=[], scopedRelabels=[], extra=[], conflicts=[], materialNotation=[], unresolvedBoltLength=[], unresolvedOptional=new Map(), revisionDifferences=new Map();
        let matched=0, referenceOverlaps=0;
        // Retain exact short-name matching as the primary identity. A unique
        // compact thermowell with the same explicit variant description, DN
        // and MESC can expose a code conflict instead of a missing/extra pair.
        const physical=row=>JSON.stringify([norm(row[9]).toLowerCase(),norm(row[12]),norm(row[26])]);
        const physicalRefs=new Map(), physicalLocal=new Map(), reconciled=new Set();
        const add=(map,k,v)=>map.set(k,[...(map.get(k)??[]),v]);
        if(result.family==='thermowell'){
            for(const items of expected.values())for(const row of items)add(physicalRefs,physical(row.cells),row);
            for(const r of result.accepted)add(physicalLocal,physical(r.cells),r);
        }
        const scopedCompact=new Map(), omittedCompact=new Map();
        if(result.family==='standard'&&result.selection?.compactBolt?.consolidate&&scopedOut){
            for(const r of result.accepted)if(r.derived?.compactKey)add(scopedCompact,r.derived.compactKey,r);
            for(const r of scopedOut.values())if(r.derived?.compactKey)add(omittedCompact,r.derived.compactKey,r);
        }
        for(const [k,items] of expected){
            let actual=local.get(k);
            if(items.length!==1){conflicts.push({key:k,referenceRows:items.map(r=>r.number),reason:'Duplicate reference key'});continue;}
            const row=items[0];
            if(!actual&&result.family==='thermowell'){
                const signature=physical(row.cells), candidates=physicalLocal.get(signature)??[];
                const candidate=candidates[0];
                if(physicalRefs.get(signature)?.length===1&&candidates.length===1&&
                    candidate.derived?.dialect==='compact-thermowell/v1'&&!expected.has(candidate.key)){
                    actual=candidate;
                    reconciled.add(candidate.key);
                }
            }else if(actual){
                if(classMapping)referenceOverlaps++;else matched++;
            }
            let relabelled=false;
            if(!actual){
                const evidence=scopedOut?.get(k);
                // The key identifies an assembly variant, DN and MESC. A
                // different physical boltset must not disappear as out of scope.
                const provenance=CapsFamily.isBoltFamily(result.family)&&evidence?
                    ([23,25].every(i=>norm(row.cells[i])&&Number(row.cells[i])===Number(evidence.cells[i]))&&
                        CapsFamily.boltInch(norm(row.cells[22]))===CapsFamily.boltInch(norm(evidence.cells[22]))?evidence.at:null):evidence;
                const group=evidence?.derived?.compactKey, alternatives=scopedCompact.get(group)??[];
                const candidate=alternatives[0];
                if(provenance&&omittedCompact.get(group)?.length===1&&alternatives.length===1&&
                    !expected.has(candidate.key)&&!reconciled.has(candidate.key)){
                    actual=candidate;relabelled=true;reconciled.add(candidate.key);
                    scopedRelabels.push({referenceRow:row.number,reference:row.cells[10],source:candidate.cells[10],
                        omittedAt:provenance,retainedAt:candidate.at});
                }else{
                    if(provenance)outsideSelection.push({key:k,referenceRow:row.number,at:provenance});
                    else missing.push({key:k,referenceRow:row.number});
                    continue;
                }
            }
            const differences=[];
            row.cells.forEach((value,i)=>{
                if(i===0&&classMapping||i===10&&relabelled)return; // comparison only; keep CSV values
                const a=norm(actual.cells[i]),b=norm(value);
                if(a===b||actual.derived?.compactKey&&[22,24].includes(i)&&CapsFamily.boltInch(a)&&CapsFamily.boltInch(a)===CapsFamily.boltInch(b)||numColumns.has(i)&&a!==''&&b!==''&&Number(a)===Number(b))return;
                const notation=i!==28?null:
                    result.family==='pipe'&&actual.derived?.dialect==='split-pipe/v1'&&a106Grade(a)&&a106Grade(a)===a106Grade(b)
                        ?'same ASTM A106 grade; optional hyphen only':
                    result.family==='fittings'&&actual.derived?.dialect==='split-fittings/v1'&&a234Wpb(a)&&a234Wpb(b)
                        ?'same ASTM A234 WPB grade; optional hyphen only':null;
                if(notation){
                    materialNotation.push({referenceRow:row.number,at:actual.at,source:a,reference:b,rule:notation});
                    return;
                }
                if(i===28&&actual.derived?.compactKey&&/^ASTM A193[-\u2011]?B7M\/A194[-\u2011]?2HM$/i.test(a)&&/^ASTM A193[-\u2011]?B7M\/A194[-\u2011]?2HM$/i.test(b)){
                    materialNotation.push({referenceRow:row.number,at:actual.at,source:a,reference:b,rule:'same stud/nut grades; hyphen notation only'});
                    return;
                }
                if(i===5){revisionDifferences.set(b,(revisionDifferences.get(b)||0)+1);return;}
                if(i===24&&CapsFamily.isBoltFamily(result.family)&&!a&&b){
                    unresolvedBoltLength.push({key:k,referenceRow:row.number,at:actual.at,lengthMm:actual.cells[23],reference:b});
                    return;
                }
                if(!a&&(optional.has(i)||result.family==='lap'&&i===11)){unresolvedOptional.set(headings[i],(unresolvedOptional.get(headings[i])||0)+1);return;}
                differences.push({field:headings[i],source:a,reference:b});
            });
            if(differences.length)conflicts.push({key:k,referenceRow:row.number,at:actual.at,differences});
        }
        for(const [k,r] of local)if(!expected.has(k)&&!reconciled.has(k))extra.push({key:k,at:r.at});
        return {matched,referenceOverlaps,referenceOnly:!!classMapping,missing,extra,conflicts,invalid,otherScope,...(scopedOut?{outsideSelection,scopedRelabels}:{}),...(result.family==='misc'?{otherScopeKinds,unclassified}:{}),
            ...(unresolvedBoltLength.length?{unresolvedBoltLength}:{}),...(classMapping?{classMapping}:{}),...(materialNotation.length?{materialNotation}:{}),
            revisionDifferences:Object.fromEntries(revisionDifferences),unresolvedOptional:Object.fromEntries(unresolvedOptional)};
    }
    async function read(file){
        if(!file||!file.name.toLowerCase().endsWith('.xlsx')||file.size>8*1024*1024)
            throw Error('Choose a reference XLSX up to 8 MiB.');
        const bytes=await file.arrayBuffer(), zip=await JSZip.loadAsync(bytes);
        const parse=async part=>{
            const f=zip.file(part);
            if(!f)return null;
            const xml=await f.async('string');
            if(xml.length>16*1024*1024||/<!DOCTYPE/i.test(xml))throw Error('Workbook part is unsupported or too large.');
            const doc=new DOMParser().parseFromString(xml,'application/xml');
            if(doc.querySelector('parsererror'))throw Error('Workbook contains unreadable XML.');
            return doc;
        };
        const tags=(e,n)=>e?[...e.getElementsByTagNameNS('*',n)]:[];
        const wb=await parse('xl/workbook.xml'), sheets=tags(wb,'sheet');
        if(sheets.length!==1)throw Error('Choose a reference workbook with one CAPS sheet.');
        const relationships=tags(await parse('xl/_rels/workbook.xml.rels'),'Relationship');
        const rel=relationships.find(x=>x.getAttribute('Id')===sheets[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));
        const name=rel?.getAttribute('Target')?.replace(/^\/?xl\//,'')??'';
        if(!/^worksheets\/[^/]+\.xml$/.test(name)||rel.getAttribute('TargetMode')==='External')throw Error('Unsupported CAPS worksheet location.');
        const ws=await parse('xl/'+name), shared=tags(await parse('xl/sharedStrings.xml'),'si').map(e=>tags(e,'t').map(x=>x.textContent).join(''));
        const extract=element=>{
            const result=Array(headings.length).fill('');
            for(const c of tags(element,'c')){
                const letters=/^([A-Z]+)\d+$/.exec(c.getAttribute('r')??'')?.[1];
                if(!letters)throw Error('Reference cell has no valid address.');
                const col=[...letters].reduce((n,l)=>26*n+l.charCodeAt(0)-64,0)-1;
                if(col>=headings.length)continue;
                if(tags(c,'f').length)throw Error('Reference formula cells must be pasted as values before comparison.');
                const raw=tags(c,'v')[0]?.textContent??'', type=c.getAttribute('t');
                result[col]=type==='s'?shared[Number(raw)]??'':type==='inlineStr'?tags(c,'t').map(t=>t.textContent).join(''):raw;
            }
            return result;
        };
        const xmlRows=tags(ws,'row');
        if(xmlRows.length>50000)throw Error('Reference CAPS sheet exceeds 50,000 rows.');
        const rows=xmlRows.map(el=>({number:Number(el.getAttribute('r')),cells:extract(el)}));
        const matches=signature=>rows.length&&signature.every((v,i)=>norm(v).toLowerCase()===norm(rows[0].cells[i]).toLowerCase());
        const profile=matches(headings)?'caps-family-30/v1':matches(conciseHeadings)?'caps-concise-30/v1':
            matches(classicHeadings)?'caps-classic-30/v1':null;
        if(!profile)throw Error('Reference headers do not match a supported 30-column CAPS profile.');
        return {profile,rows:rows.slice(1).filter(r=>r.cells.some(Boolean)),sha256:await XYInventory.hash(bytes)};
    }
    // Workbook references never change a Word field. Index only the selected
    // class and internal revision before matching assembly/DN/MESC. Keep the
    // dimensional Y witness independent of the material-qualified H witness.
    function ordinaryBoltMasterReferences(nominalRows,variantRows,reference,identity){
        const entries=Object.create(null), notes=Object.create(null), byKey=new Map(), groups=new Map();
        const classId=norm(identity.classId), revision=norm(identity.revision), rating=norm(identity.rating);
        const selectedClass=norm(identity.referenceClass);
        const key=(...parts)=>JSON.stringify(parts.map(norm));
        const groupKey=v=>key(v.family,v.assembly_title);
        let scoped=0, nominalCount=0, variantCount=0, materialConflicts=0;
        const referenceOnly=!!selectedClass&&selectedClass!==classId;
        if(!classId||!revision||!rating||!selectedClass||referenceOnly)
            return {entries,notes,scoped,nominalCount,variantCount,materialConflicts,referenceOnly};
        for(const r of reference.rows){
            const c=r.cells.map(norm);
            if(c[0]!==selectedClass||c[5]!==revision||c[4]!==rating||c[11]!=='OT'||c[9]!=='Studbolt with nuts')continue;
            const family=CapsFamily.boltFamilyForTitle(c[10]);
            if(!['standard','coated'].includes(family))continue;
            scoped++;
            const k=key(family,c[10],c[20],c[26]);
            if(!byKey.has(k))byKey.set(k,[]);
            byKey.get(k).push({c,number:r.number});
        }
        const cite=rows=>'CAPS '+selectedClass+' Rev '+revision+'; workbook '+reference.sha256.slice(0,12)+'; row'+
            (rows.length===1?' ':'s ')+rows.slice(0,12).join(', ')+(rows.length>12?' and '+(rows.length-12)+' more':'');
        const defs=new Map(variantRows.map(row=>[groupKey(row.values),row]));
        for(const row of nominalRows){
            const v=row.values, g=groupKey(v);
            if(!groups.has(g))groups.set(g,[]);
            const pool=byKey.get(key(v.family,v.assembly_title,v.pipe_dn,v.mesc))??[], hit=pool[0], c=hit?.c;
            if(pool.length!==1||norm(v.bolt_count)!==c[25]||norm(v.bolt_length_mm)!==c[23]||
                !CapsFamily.boltInch(c[22])||v.bolt_diameter_in!==CapsFamily.boltInch(c[22])){
                notes[row.key]=pool.length>1?'Conflict: duplicate workbook assembly/DN/MESC':'No unique dimensional match in the selected CAPS scope';
                groups.get(g).push(null);
                continue;
            }
            const inch=CapsFamily.boltInch(c[24]);
            if(inch){
                entries[row.key]={count:v.bolt_count,diameter:v.bolt_diameter_in,mm:v.bolt_length_mm,value:inch,reference:cite([hit.number])};
                nominalCount++;
            }else notes[row.key]='No valid nominal inch length in the matched workbook row';
            const def=defs.get(g), material=def?.wordDefinitions?.length===1?def.wordDefinitions[0]:null;
            const materialMismatch=!!material&&!!c[28]&&norm(material.material)!==c[28];
            if(materialMismatch)materialConflicts++;
            groups.get(g).push({hit,material,materialMismatch});
        }
        for(const row of variantRows){
            const matched=groups.get(groupKey(row.values))??[];
            const conflicts=matched.filter(x=>x?.materialMismatch);
            if(conflicts.length){
                const sample=conflicts[0];
                notes[row.key]='Conflict: Word '+norm(sample.material.material)+' vs CAPS '+sample.hit.c[28]+
                    ' (workbook row '+sample.hit.number+'; '+conflicts.length+' matching dimensional rows conflict)';
                continue;
            }
            if(!matched.length||matched.some(x=>!x?.material||x.material.code!==x.hit.c[6]||
                !x.hit.c[28]||!/^[A-Z0-9]{2,12}$/.test(x.hit.c[7]))){
                notes[row.key]='No complete matching assembly, dimensions, Word code and material in the selected CAPS scope';
                continue;
            }
            const codes=new Set(matched.map(x=>x.hit.c[7]));
            if(codes.size!==1){notes[row.key]='Conflict: multiple workbook variant codes for this assembly';continue;}
            entries[row.key]={wordCode:matched[0].material.code,variantCode:[...codes][0],reference:cite(matched.map(x=>x.hit.number))};
            variantCount++;
        }
        return {entries,notes,scoped,nominalCount,variantCount,materialConflicts};
    }
    function boltSuggestions(physical,reference,classId,revision,rating,wordClass=classId){
        const proposals=[], holds=[];
        if(!norm(wordClass)||norm(classId)!==norm(wordClass))
            return {proposals,holds:['Reference only: workbook class differs from the Word class.']};
        const sourceGroups=new Map(), workbookGroups=new Map(), lengthKeys=new Set();
        const add=(map,k,v)=>map.set(k,[...(map.get(k)??[]),v]);
        for(const v of physical.variants){
            add(sourceGroups,v.key,v);if(v.missingLength)lengthKeys.add(String(v.mm));
        }
        const code=v=>/^[A-Z0-9]{2,12}$/.test(v);
        const integer=v=>/^[1-9]\d{0,4}$/.test(v);
        for(const r of reference.rows){
            const c=r.cells.map(norm), group=CapsFamily.compactBoltGroup(c[10]), dia=CapsFamily.boltInch(c[22]);
            if(!group||c[0]!==classId||c[5]!==revision||c[4]!==String(rating)||c[11]!=='OT'||
                !/^Studbolt with nuts$/i.test(c[9])||![20,23,25].every(i=>integer(c[i]))||!dia||
                !/^\d{10}$/.test(c[26]))continue;
            const key=CapsFamily.compactKey(group,c[20],c[25],dia,c[23],c[26]);
            add(workbookGroups,key,{c,number:r.number});
        }
        const witnessed=[], unresolvedLengths=new Set();
        for(const [k,variants] of sourceGroups){
            const candidates=workbookGroups.get(k)??[], hit=candidates[0];
            if(candidates.length!==1||variants.filter(v=>norm(v.title).toLowerCase()===hit.c[10].toLowerCase()).length!==1){
                unresolvedLengths.add(String(variants[0].mm));
                holds.push('DN '+variants[0].pipe+' / '+variants[0].mesc+': no unique workbook match to a Word connection label.');
                continue;
            }
            witnessed.push({r:hit,v:variants[0]});
            if(variants.length>1)proposals.push({field:'labels',key:k,value:variants.find(v=>norm(v.title).toLowerCase()===hit.c[10].toLowerCase()).title,
                label:'DN '+variants[0].pipe+' · '+variants[0].mesc+' · '+variants[0].group,rows:[hit.number]});
        }
        const singleton=(field,key,label,values,read,validate)=>{
            const choices=new Set(values.map(x=>read(x.r.c)));
            const value=[...choices][0];
            if(choices.size===1&&validate(value))proposals.push({field,key,label,value,rows:values.map(x=>x.r.number)});
            else holds.push(label+': missing or conflicting workbook values.');
        };
        singleton('short','short','CAPS short name',witnessed,c=>c[6],code);
        for(const [group,label] of [['flange','Flange joint code'],['spacer','Blind/spacer code']])
            singleton('codes',group,label,witnessed.filter(x=>x.v.group===group),c=>c[7],code);
        const c1=proposals.find(x=>x.field==='codes'&&x.key==='flange');
        const c2=proposals.find(x=>x.field==='codes'&&x.key==='spacer');
        if(c1&&c2&&c1.value===c2.value){
            proposals.splice(proposals.indexOf(c1),1);proposals.splice(proposals.indexOf(c2),1);
            holds.push('Flange and blind/spacer require distinct CAPS codes.');
        }
        for(const mm of [...lengthKeys].sort((a,b)=>a-b)){
            if(unresolvedLengths.has(mm)){holds.push(mm+' mm nominal length: resolve the affected Word/workbook matches first.');continue;}
            singleton('lengths',mm,mm+' mm nominal length',witnessed.filter(x=>String(x.v.mm)===mm),c=>CapsFamily.boltInch(c[24]),Boolean);
        }
        return {proposals,holds};
    }

    // Comparison only: matched evidence is never an active lookup.
    function compactBoltReview(physical,reference,classId,revision,rating){
        const key=(title,k)=>JSON.stringify([norm(title).toLowerCase(),k]);
        const pool=new Map(),groups={flange:new Set(),spacer:new Set()},unqualified={flange:new Set(),spacer:new Set()},codeRows=new Map(),lengths=new Map();
        const def=physical.definitions?.length===1?physical.definitions[0]:null;
        for(const r of reference?.rows??[]){
            const c=r.cells.map(norm),group=CapsFamily.compactBoltGroup(c[10]),dia=CapsFamily.boltInch(c[22]);
            if(c[0]!==classId||c[5]!==revision||c[4]!==String(rating)||!group||!dia||c[11]!=='OT'||
                !/^Studbolt with nuts$/i.test(c[9])||![20,23,25].every(i=>/^[1-9]\d{0,4}$/.test(c[i]))||!/^\d{10}$/.test(c[26]))continue;
            const k=key(c[10],CapsFamily.compactKey(group,c[20],c[25],dia,c[23],c[26]));
            pool.set(k,[...(pool.get(k)??[]),{c,number:r.number}]);
        }
        let matched=0;
        for(const v of physical.variants){
            const hits=pool.get(key(v.title,v.key))??[];
            if(hits.length!==1)continue;
            matched++;
            const {c,number}=hits[0];
            if(/^[A-Z0-9]{2,12}$/.test(c[7])){
                const codeKey=JSON.stringify([v.group,c[7]]);
                if(def&&norm(def.code)===c[6]&&!!c[28]&&norm(def.material)===c[28]){
                    groups[v.group].add(c[7]);
                    codeRows.set(codeKey,[...(codeRows.get(codeKey)??[]),number]);
                }else unqualified[v.group].add(c[7]);
            }
            const inch=CapsFamily.boltInch(c[24]);
            if(inch){
                if(!lengths.has(v.mm))lengths.set(v.mm,new Map());
                const values=lengths.get(v.mm);
                values.set(inch,[...(values.get(inch)??[]),number]);
            }
        }
        return {matched,groups,unqualified,codeRows,lengths};
    }
    // Metric wall review is a comparison, not a source or export input.
    // A decimal point in Word means mm even when its fractional part is zero.
    const decimalWall=v=>/^(?:0|[1-9]\d{0,3})\.\d{1,6}$/.test(v)&&Number(v)>0;
    const reviewInches=v=>/^(?:0|[1-9]\d{0,3})(?:\.\d{1,6})?$/.test(v)&&Number(v)>0;
    function reducingInchReview(accepted,reference,referenceClass){
        if(!Array.isArray(accepted))return [];
        const candidates=new Map(), exactClass=norm(referenceClass);
        for(const record of reference?.rows??[]){
            const c=record.cells;
            if(!valid('reducing',c)||norm(c[11])!=='RF'||norm(c[0])!==exactClass)continue;
            const k=JSON.stringify([norm(c[5]),key('reducing',c)]);
            if(!candidates.has(k))candidates.set(k,[]);
            candidates.get(k).push(record);
        }
        return accepted.flatMap(row=>{
            const c=row.cells;
            const matches=candidates.get(JSON.stringify([norm(c[5]),key('reducing',c)]))??[];
            const hit=matches.length===1?matches[0]:null;
            const sameSpec=hit&&[4,9,28].every(i=>norm(c[i])&&norm(c[i])===norm(hit.cells[i]));
            return [[16,'Run','R'],[18,'Branch','T']].flatMap(([i,end,col])=>{
                const mm=norm(c[i]), inches=norm(c[i+1]), source=row.fields?.find(f=>f.index===i+1);
                if(!decimalWall(mm)||!reviewInches(inches)||source?.basis!=='derived'||
                    !source.sources?.some(f=>f?.id&&norm(f.raw)===mm))return [];
                const refMm=norm(hit?.cells[i]),refIn=norm(hit?.cells[i+1]);
                const paired=sameSpec&&decimalWall(refMm)&&Number(mm)===Number(refMm)&&reviewInches(refIn);
                return [{id:JSON.stringify([row.key,row.at.table,row.at.row,row.at.column,i]),component:c[6],
                    mesc:c[26],run:c[12],branch:c[14],end,col,mm,inches,wordSource:source.sources[0],
                    referenceAddress:paired?col+hit.number:null,referenceValue:paired?refIn:null,
                    referenceOnly:!!exactClass&&exactClass!==norm(c[0]),
                    state:paired?Number(inches)===Number(refIn)?'Match':'Different':!reference?'No workbook loaded':
                        matches.length>1?'Multiple workbook rows':hit?'Workbook wall/specification does not match':'No same-revision workbook row'}];
            });
        });
    }
    // Identifiers are a starting point; both ends and the full Word
    // specification must agree before this review shows workbook wall values.
    function reducingPairReview(accepted,reference,scope){
        const classId=norm(scope.classId), wordRevision=norm(scope.wordRevision), revision=norm(scope.revision||wordRevision);
        const historical=!!revision&&revision!==wordRevision;
        const wordClass=norm(scope.wordClass||(accepted??[])[0]?.cells?.[0]);
        const referenceOnly=!!classId&&classId!==wordClass;
        const family=scope.family==='fittings'?'fittings':'reducing',standard=family==='fittings';
        const group=CapsFamily.families[family].group;
        const referenceRows=new Map(), seen=new Set(), rows=[];
        let eligible=0;
        for(const record of reference?.rows??[]){
            const c=record.cells;
            if(!classId||!revision||!valid(family,c)||norm(c[11])!==group||norm(c[0])!==classId||norm(c[5])!==revision)continue;
            const k=key(family,c);
            if(!referenceRows.has(k))referenceRows.set(k,[]);
            referenceRows.get(k).push(record);eligible++;
        }
        const columns=standard?[16,17]:[16,17,18,19];
        for(const row of accepted??[]){
            const c=row.cells;
            if(!valid(family,c)||norm(c[5])!==wordRevision)continue;
            const k=key(family,c);
            const candidates=referenceRows.get(k)??[], hit=candidates.length===1?candidates[0]:null;
            if(candidates.length)seen.add(k);
            const usingSpecification=hit&&[4,9,28].every(i=>norm(c[i])&&norm(c[i])===norm(hit.cells[i]));
            const ref=usingSpecification?columns.map(i=>norm(hit.cells[i])):null;
            const word=columns.map(i=>norm(c[i]));
            const ends=(standard?[0]:[0,2]).map((start,i)=>{
                const a=word.slice(start,start+2),b=ref?.slice(start,start+2)??null;
                const mode=a[0]?decimalWall(a[0])?'metric wall':'schedule':'missing';
                // Do not read a plain workbook number as mm merely because the
                // Word side is decimal. Likewise, never substitute a schedule
                // for a reported wall thickness.
                const comparison=!b?'Not matched':!a[0]?'Word field missing':!b[0]?'Workbook field missing':
                    decimalWall(a[0])!==decimalWall(b[0])?'Different wall type':
                    mode==='metric wall'&&!a[1]?'Word inch value missing':
                    mode==='metric wall'&&!b[1]?'Workbook inch value missing':
                    mode==='metric wall'&&(!reviewInches(a[1])||!reviewInches(b[1]))?'Invalid metric inch evidence':
                    a.every((v,j)=>v===b[j]||mode==='metric wall'&&v&&b[j]&&Number(v)===Number(b[j]))?'Match':'Different';
                return {end:standard?'Fitting':i?'Branch':'Run',mode,word:a,workbook:b,state:comparison,
                    catalogueEligible:!historical&&!referenceOnly&&comparison==='Match',
                    source:[16+start,17+start].flatMap(j=>row.fields?.filter(f=>f.index===j).flatMap(f=>f.sources??[])??[])};
            });
            rows.push({component:norm(c[6]),description:norm(c[9]),mesc:norm(c[26]),run:norm(c[12]),branch:norm(c[14]),
                rating:norm(c[4]),material:norm(c[28]),referenceRating:norm(hit?.cells[4]),referenceMaterial:norm(hit?.cells[28]),
                wordAt:row.at,referenceRows:candidates.map(r=>r.number),status:!reference?'No workbook loaded':
                    !candidates.length?'No matching size pair':!hit?'Multiple workbook rows':!usingSpecification?'Specification conflict':
                    referenceOnly?'Base-class reference only':historical?'Historical comparison only':'Qualified identity',ends});
        }
        const materialHolds=standard?(scope.held??[]).filter(r=>r.definitionCandidates?.length>1).map(r=>{
            const candidates=r.definitionCandidates.map(d=>{
                const cells=[]; cells[6]=d.component;cells[12]=r.at.dn;cells[14]='';cells[26]=r.mesc;
                const k=key(family,cells);
                const matches=(referenceRows.get(k)??[]).filter(x=>norm(x.cells[4])===norm(scope.rating)&&
                    norm(x.cells[9])===norm(d.description)&&norm(x.cells[28])===norm(d.material));
                return {...d,referenceRows:matches.map(x=>x.number)};
            });
            return {mesc:r.mesc,dn:r.at.dn,wordAt:r.at,reason:r.reason,candidates};
        }):[];
        const workbookOnly=[...referenceRows.entries()].filter(([k])=>!seen.has(k)).flatMap(([,rs])=>rs.map(r=>({
            row:r.number,component:norm(r.cells[6]),mesc:norm(r.cells[26]),run:norm(r.cells[12]),branch:norm(r.cells[14])})));
        return {rows,eligible,workbookOnly,materialHolds,historical,referenceOnly,reviewOnly:true};
    }
    return {read,compare,boltSuggestions,compactBoltReview,reducingInchReview,reducingPairReview,ordinaryBoltMasterReferences};
})();