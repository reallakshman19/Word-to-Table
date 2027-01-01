/* Source-backed family mappings for wide and reducing matrices. Only explicitly accepted export-profile values may supplement Word. */
const CapsFamily = (() => {
    'use strict';
    const normalize = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    const dn = value => /^[1-9]\d{0,4}$/.test(value);
    const families = Object.freeze({
        pipe: { title: 'Pipe', matrix: 'Pipes', group: 'PI' },
        flanges: { title: 'Flanges', matrix: 'Flanges', group: 'FL' },
        fittings: { title: 'Fittings', matrix: 'Fittings', group: 'FI' },
        valves: { title: 'Valves', matrix: 'Valves', group: 'VS' },
        misc: { title: 'Miscellaneous', matrix: 'Miscellaneous', group: 'OT', sections: ['Standard'] },
        thermowell: { title: 'Flanged Thermowells', group: 'LI', sections: ['Standard'] },
        coated: { title: 'Coated Boltsets', group: 'OT', sections: ['Standard'] },
        standard: { title: 'Standard Boltsets', group: 'OT', sections: ['Standard'] },
        reducing: { title: 'Reducing Fittings', group: 'RF' },
        lap: { title: 'Lap Joint Flanges', group: 'FL' }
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
    function reducingLayout(rows){
        const h=rows[0], units=rows[1];
        const hasUnit=i=>/^\(?DN\)?$/i.test(val(units,i));
        const layout=val(h,0)==='Run'&&/^[x×]$/i.test(val(h,1))&&val(h,2)==='Branch'&&val(h,3)===''&&
            [0,2].every(hasUnit)?{kind:'pair',run:0,branch:2,first:4}:
            val(h,0)==='Branch'&&val(h,1)==='Run min.'&&val(h,2)==='-'&&val(h,3)==='Run max.'&&val(h,4)===''&&
            [0,1,3].every(hasUnit)?{kind:'range',branch:0,min:1,max:3,first:5}:null;
        if(!layout)return null;
        const components=h.slice(layout.first).map(x=>normalize(x.text));
        return components.length&&components.every(x=>/^[A-Z0-9]{2,12}$/.test(x))&&new Set(components).size===components.length
            ?{...layout,components}:null;
    }
    const inScope=(family,section)=>!families[family].sections||families[family].sections.includes(section);
    function thermowellTitle(text){
        const form=/^Thermowell flgd DN [1-9]\d{0,4}(?: \(NPS\s*([^()]+)\)| L\s*=\s*([1-9]\d*)\s*mm)?$/i.exec(text);
        const size=form?capsThermowellDN(text):null;
        const length=form?.[2]?Number(form[2]):null;
        return size&&(!length||Number.isSafeInteger(length))?{size,length,nps:form[1]??null}:null;
    }
    const thermowellHeader=row=>row?.length===2&&/^Length\s*\(\s*mm\s*\)$/i.test(val(row,0))&&
        /^MESC(?:\s+(?:number|no\.?))?$/i.test(val(row,1));
    const isBoltFamily=family=>family==='coated'||family==='standard';
    const compactBoltGroup=title=>/^Std bolt set flange Joint with /i.test(title)?'flange':
        /^Std bolt set blind\/spacer (?:With )?/i.test(title)?'spacer':null;
    const boltHeadingRules=Object.freeze([
        ['coated','Coated boltset blind/spc',['blindspc','blindspacer']],
        ['coated','Coated boltset lapflg ins',['lapflgins','lapflangeinstrument']],
        ['coated','Coated boltset mrun flg',['mrunflg','meterrunflange','meterrunflg']],
        ['coated','Coated boltset orificeflg',['orificeflg','orificeflange']],
        ['coated','Coated boltset std flange',['stdflange','stdflg','standardflange','standardflg']],
        ['standard','Std boltset blind/spacer',['blindspc','blindspacer']],
        ['standard','Std boltset lap flg[inst]',['lapflginst','lapflangeinstrument']],
        ['standard','Std boltset monoflg. ball',['monoflgball','monoflangeball']],
        ['standard','Std boltset monoflg.sliml',['monoflgsliml','monoflangeslimline','monoflgslimline']],
        ['standard','Std boltset mrun flg.',['mrunflg','meterrunflange','meterrunflg']],
        ['standard','Std boltset orifice flg',['orificeflg','orificeflange']],
        ['standard','Std boltset standard flg',['stdflange','stdflg','standardflange','standardflg']]
    ]);
    const boltHeadingToken=s=>normalize(s).toLowerCase().replace(/[\s.\[\]\/\-\u2010-\u2015]/g,'');
    function boltHeadingMatch(raw){
        if(compactBoltGroup(raw))return {mode:'exact',family:'standard',title:raw};
        const text=boltHeadingToken(raw);
        const m=/^(?:(coated|standard|std))?boltset([a-z]*)$/.exec(text);
        if(!m)return null;
        const family=m[1]?(m[1]==='coated'?'coated':'standard'):null;
        const eligible=boltHeadingRules.filter(r=>!family||r[0]===family);
        const exact=eligible.filter(r=>r[2].includes(m[2]));
        if(family&&exact.length===1){
            const title=exact[0][1];
            return {mode:normalize(raw)===title?'exact':'normalized',family,title};
        }
        const candidates=exact.length?exact:eligible.filter(r=>m[2].length>=3&&r[2].some(alias=>alias.startsWith(m[2])));
        if(candidates.length||!family||!m[2])
            return {mode:'review',family,candidates:candidates.map(r=>({family:r[0],title:r[1]}))};
        return null;
    }
    const boltHeadingOrder=title=>{const i=boltHeadingRules.findIndex(r=>r[1]===title);return i<0?boltHeadingRules.length:i;};
    const boltInstrumentHeading=title=>/lapflg(?:ins|inst)$/.test(boltHeadingToken(title));
    const boltHeadingIdentity=title=>{
        const match=boltHeadingMatch(title);
        return normalize(match?.title??title).toLowerCase();
    };
    const compactBoltDialect='compact-standard-bolt/v1';
    const boltFamilyForTitle=value=>{
        if(/^Coated boltset\b/i.test(value))return 'coated';
        if(/^(?:Std|Standard) boltset\b/i.test(value)||compactBoltGroup(value))return 'standard';
        const match=boltHeadingMatch(value);
        return match?.title?match.family:null;
    };
    const boltHeader=row=>row?.length===6&&['dn','nr','inch','x','mm','mesc number'].every((v,i)=>val(row,i).toLowerCase()===v);
    const boltCode=value=>/^[A-Z0-9]{2,12}$/.test(value);
    const nominalBoltLengths=XYCapsDefaults.bolt_length_mm_to_in_map;
    const inchGlyphs=Object.freeze({'1/8':'\u215b','1/4':'\u00bc','3/8':'\u215c','1/2':'\u00bd',
        '5/8':'\u215d','3/4':'\u00be','7/8':'\u215e'});
    function explicitInches(value){
        const raw=normalize(value).replace(/(?<=\d)(?=[\u215b\u00bc\u215c\u00bd\u215d\u00be\u215e])/g,' ');
        const s=raw.normalize('NFKC').replace(/\u2044/g,'/');
        if(/^[1-9]\d{0,3}$/.test(s))return s;
        const match=/^(?:([1-9]\d{0,3}) )?([1-7]\/[248])$/.exec(s);
        return match&&Object.hasOwn(inchGlyphs,match[2])?(match[1]??'')+inchGlyphs[match[2]]:null;
    }

    const masterClassId=/^[0-9][A-Z0-9.-]{0,11}$/;
    const nominalMasterColumns=Object.freeze(['class_number','revision','family','assembly_title','pipe_dn','mesc',
        'bolt_count','bolt_diameter_in','bolt_length_mm','nominal_length_in','source_reference']);
    const nominalMasterKey=(classId,revision,family,title,pipe,mesc)=>JSON.stringify(
        [String(classId),revision,family,boltHeadingIdentity(title),String(pipe),mesc]);
    function readMasterCsv(csv,columns){
        if(typeof csv!=='string'||csv.length>1500000)throw Error('Choose a UTF-8 CSV under 1.5 MB.');
        const records=[];let row=[],cell='',state=0;
        const nextCell=()=>{row.push(cell);cell='';state=0;};
        const nextRow=()=>{nextCell();if(row.some(v=>v.trim()))records.push(row);row=[];};
        const data=csv.replace(/^\uFEFF/,'');
        for(let i=0;i<data.length;i++){
            const c=data[i];
            if(state===1){
                if(c==='"'&&data[i+1]==='"'){cell+='"';i++;}
                else if(c==='"')state=2;
                else cell+=c;
            }else if(c===',')nextCell();
            else if(c==='\n'||c==='\r'){nextRow();if(c==='\r'&&data[i+1]==='\n')i++;}
            else if(c==='"'&&state===0&&!cell)state=1;
            else if(state===2||c==='"')throw Error('Invalid CSV quoting at record '+(records.length+1)+'.');
            else cell+=c;
        }
        if(state===1)throw Error('Unclosed CSV quote.');
        if(cell||row.length||state===2)nextRow();
        const header=records.shift()?.map(v=>v.trim())??[];
        if(header.length!==columns.length||new Set(header).size!==header.length||
            columns.some(v=>!header.includes(v)))throw Error('Use the master CSV template headers.');
        if(!records.length||records.length>5000)throw Error('The CSV must contain 1 to 5,000 lookup rows.');
        return {header,records};
    }
    // Benchmark witnesses cannot authorize production, including restored v1 data.
    function benchmarkEvidence(evidence){
        if(!evidence)return false;
        if(typeof evidence==='object'&&(evidence.sourceType==='benchmark'||evidence.workbookSha))return true;
        const ref=typeof evidence==='string'?evidence:evidence.reference??'';
        return /\b(?:comparison (?:CAPS )?workbook|CAPS [\w.-]+ Rev [\w.-]+;|cross-revision review candidate|workbook (?:rows?\b|[a-f0-9]{12}\b)|[^\s]+\.xlsx\b)/i.test(ref);
    }
    function productionEntries(entries){
        if(!entries)return null;
        const safe=Object.entries(entries).filter(([,row])=>row&&!benchmarkEvidence(row));
        return safe.length?Object.fromEntries(safe):null;
    }
    function savedCompactProfile(saved){
        const next={codes:{},lengths:{},labels:{},evidence:{},reviewChoices:{},reviewHolds:{},quarantined:0};
        for(const [field,items] of Object.entries({short:{short:saved.short},codes:saved.codes,lengths:saved.lengths,labels:saved.labels})){
            for(const [key,value] of Object.entries(items??{})){
                if(typeof value!=='string'||!value)continue;
                const token=JSON.stringify([field,key]), ev=saved.evidence?.[token];
                if(benchmarkEvidence(ev)||!(saved.authorityVersion===2&&ev?.sourceType==='approved-input'||
                    /^(?:(?:Owner|DB) nominal length CSV:|User-entered (?:code|value) )/i.test(ev?.reference??''))){next.quarantined++;continue;}
                if(field==='short')next.short=value;else next[field][key]=value;
                next.evidence[token]=ev;
                if(field==='lengths'&&saved.reviewChoices?.[key]===true)next.reviewChoices[key]=true;
            }
        }
        if(saved.authorityVersion===2)next.reviewHolds=saved.reviewHolds??{};
        return next;
    }
    function parseNominalMaster(csv,{restoreLegacy=false}={}){
        const {header,records}=readMasterCsv(csv,nominalMasterColumns);
        const entries={};
        records.forEach((r,i)=>{
            const rowNumber=i+2, fail=reason=>{throw Error('CSV record '+rowNumber+': '+reason);};
            if(r.length!==header.length)fail('Wrong number of fields.');
            const [classId,revision,family,title,pipe,mesc,count,dia,mm,inch,reference]=nominalMasterColumns.map(h=>r[header.indexOf(h)].trim());
            const diameter=boltInch(dia),value=explicitInches(inch);
            if(!masterClassId.test(classId)||!/^[A-Z0-9.-]{1,16}$/.test(revision)||!isBoltFamily(family)||
                boltFamilyForTitle(normalize(title))!==family||title.length>160||!dn(pipe)||!dn(count)||!dn(mm)||
                !/^\d{10}$/.test(mesc)||!diameter||!value||!reference||reference.length>240||
                /[\r\n]/.test(reference))fail('Invalid identity, dimensions, nominal inches, or source reference.');
            if(restoreLegacy&&(!/^(?:Owner|DB) (?:supplied nominal length|nominal length CSV:)/i.test(reference)||benchmarkEvidence(reference)))return;
            if(benchmarkEvidence(reference))fail('Benchmark evidence is reference only; use an independently approved production source.');
            const key=nominalMasterKey(classId,revision,family,title,pipe,mesc);
            if(Object.hasOwn(entries,key))fail('Duplicate class/revision/family/title/DN/MESC key.');
            entries[key]={classId,revision,family,title,pipe,mesc,count,diameter,mm,value,reference,rowNumber};
        });
        return entries;
    }

    const variantMasterColumns=Object.freeze(['class_number','revision','family','assembly_title',
        'word_studbolt_code','caps_variant_code','source_reference']);
    const variantMasterKey=(classId,revision,family,title)=>JSON.stringify(
        [String(classId),revision,family,boltHeadingIdentity(title)]);
    function parseVariantMaster(csv,{restoreLegacy=false}={}){
        const {header,records}=readMasterCsv(csv,variantMasterColumns), entries={}, codes=new Set();
        records.forEach((r,i)=>{
            const rowNumber=i+2,fail=reason=>{throw Error('CSV record '+rowNumber+': '+reason);};
            if(r.length!==header.length)fail('Wrong number of fields.');
            const [classId,revision,family,title,wordCode,variantCode,reference]=variantMasterColumns.map(h=>r[header.indexOf(h)].trim());
            if(!masterClassId.test(classId)||!/^[A-Z0-9.-]{1,16}$/.test(revision)||
                !isBoltFamily(family)||boltFamilyForTitle(normalize(title))!==family||compactBoltGroup(title)||
                title.length>160||!boltCode(wordCode)||!boltCode(variantCode)||!reference||reference.length>240||
                /[\r\n]/.test(reference))fail('Invalid ordinary assembly, Word code, CAPS code, or source reference.');
            if(restoreLegacy)return; // Legacy code rows have no typed production approval.
            if(benchmarkEvidence(reference))fail('Benchmark evidence is reference only; use an independently approved production source.');
            const key=variantMasterKey(classId,revision,family,title);
            const unique=JSON.stringify([classId,revision,family,variantCode]);
            if(Object.hasOwn(entries,key))fail('Duplicate class/revision/family/assembly key.');
            if(codes.has(unique))fail('CAPS code assigned to two assemblies in the same class/revision/family.');
            codes.add(unique);
            entries[key]={classId,revision,family,title,wordCode,variantCode,reference,rowNumber};
        });
        return entries;
    }
    // A mapped heading takes the Word definition and CAPS code from the same choice.
    // Reuse the existing exact identity and syntax validation without exposing a CSV workflow.
    function compileBoltMappings(rows, choices){
        const entries=Object.create(null);
        for(const [i,row] of rows.entries()){
            const v=row.values, choice=choices.get(row.key);
            if(!choice||!boltCode(choice.variantCode)||!row.wordDefinitions.some(d=>d.code===choice.wordCode))continue;
            entries[row.key]={classId:v.class_number,revision:v.revision,family:v.family,title:v.assembly_title,
                wordCode:choice.wordCode,variantCode:choice.variantCode,reference:choice.reference||'CAPS mapping table: user selection',
                rowNumber:i+1,origin:'bolt-mapping-table'};
        }
        return entries;
    }
    function resolveBoltVariant(policy,identity,family,title,manualWord,manualVariant){
        if(!policy.variantMaster||!identity)return {wordCode:manualWord,variantCode:manualVariant};
        const key=variantMasterKey(identity.classId,identity.classRevision,family,title);
        const row=Object.hasOwn(policy.variantMaster,key)?policy.variantMaster[key]:null;
        if(!row)return {missingMapping:true,error:'No exact CAPS mapping for this Word heading. Select a code, then re-extract CAPS data.'};
        const {wordCode,variantCode,reference,rowNumber,origin}=row;
        return {wordCode,variantCode,reference,masterKey:key,importRecord:rowNumber,origin,
            ...(origin!=='bolt-mapping-table'&&(manualWord&&manualWord!==wordCode||manualVariant&&manualVariant!==variantCode)?
                {error:'Manual bolt codes conflict with the active variant master; clear the manual values or turn off the master.'}:{})};
    }

    function parseBoltShortNameReferences(text){
        if(typeof text!=='string'||text.length>80000)throw Error('Choose a reference JSON under 80 KB.');
        const data=JSON.parse(text);
        if(data?.schema!=='caps-bolt-short-name-reference/v1'||!Array.isArray(data.entries)||
            !data.entries.length||data.entries.length>250)throw Error('Not a CAPS short-name reference catalog.');
        const seen=new Set();
        return data.entries.map((row,i)=>{
            const {classId,revision,referenceRevision,family,title,code,count,reference}=row??{};
            if(![classId,revision,referenceRevision,family,title,code,reference].every(v=>typeof v==='string')||
                !masterClassId.test(classId)||![revision,referenceRevision].every(x=>/^[A-Z0-9.-]{1,16}$/.test(x))||
                !isBoltFamily(family)||!title||title.length>160||boltFamilyForTitle(title)!==family||
                compactBoltGroup(title)||boltInstrumentHeading(title)||!boltCode(code)||!reference||reference.length>180||
                !Number.isSafeInteger(count)||count<1||count>5000||/[\r\n]/.test(title+reference))
                throw Error('Invalid or unsupported reference entry '+(i+1)+'.');
            const key=JSON.stringify([classId,revision,referenceRevision,family,boltHeadingIdentity(title),code,reference]);
            if(seen.has(key))throw Error('Duplicate reference entry '+(i+1)+'.');
            seen.add(key);
            return {classId,revision,referenceRevision,family,title,code,count,reference};
        });
    }
    function boltShortNameOptions(entries,identity,family,title){
        if(!identity)return [];
        const key=boltHeadingIdentity(title),groups=new Map(),rev=identity.classRevision;
        const offer=row=>row.classId!==String(identity.classId)?2:row.revision===rev&&row.referenceRevision===rev?0:1;
        for(const row of entries)if(row.family===family&&boltHeadingIdentity(row.title)===key){
            if(!groups.has(row.code))groups.set(row.code,[]);
            groups.get(row.code).push({...row,rank:offer(row)});
        }
        return [...groups].map(([code,sources])=>({code,sources:sources.sort((a,b)=>a.rank-b.rank||b.count-a.count)}))
            .sort((a,b)=>a.sources[0].rank-b.sources[0].rank||b.sources[0].count-a.sources[0].count||a.code.localeCompare(b.code));
    }
    const instrumentMasterColumns=Object.freeze(['class_number','revision','family','pipe_dn','mesc','word_studbolt_code',
        'caps_variant_code','bolt_count','bolt_diameter_in','bolt_length_mm','nominal_length_in',
        'material_description','disposition','source_assemblies','source_reference']);
    const instrumentMasterKey=(classId,revision,family,pipe,mesc)=>JSON.stringify([String(classId),revision,family,String(pipe),mesc]);
    function parseInstrumentMaster(csv,{restoreLegacy=false}={}){
        const {header,records}=readMasterCsv(csv,instrumentMasterColumns), entries={};
        records.forEach((r,i)=>{
            const rowNumber=i+2,fail=reason=>{throw Error('CSV record '+rowNumber+': '+reason);};
            if(r.length!==header.length)fail('Wrong number of fields.');
            const [classId,revision,family,pipe,mesc,wordCode,variantCode,count,dia,mm,inch,material,disposition,rawUses,reference]=
                instrumentMasterColumns.map(h=>r[header.indexOf(h)].trim());
            const diameter=boltInch(dia),value=explicitInches(inch);
            const assemblies=rawUses?rawUses.split('|').map(normalize):[];
            if(!masterClassId.test(classId)||!/^[A-Z0-9.-]{1,16}$/.test(revision)||!isBoltFamily(family)||
                !dn(pipe)||!Object.hasOwn(npsByDn,pipe)||!dn(count)||!dn(mm)||!/^\d{10}$/.test(mesc)||
                !boltCode(wordCode)||!boltCode(variantCode)||!diameter||!value||!material||material.length>240||
                !reference||reference.length>240||/[\r\n]/.test(reference)||!['approved','reference-only'].includes(disposition)||
                assemblies.some(h=>!h||h.length>160)||new Set(assemblies).size!==assemblies.length)
                fail('Invalid instrument identity, dimensions, disposition, or source reference.');
            if(restoreLegacy&&disposition==='approved')return;
            if(disposition==='approved'&&benchmarkEvidence(reference))fail('Benchmark evidence is reference only.');
            if(disposition==='approved'&&(family!=='standard'||!assemblies.length))fail(
                'An approved row needs exact Standard Word assembly headings. Coated instrument references remain reference-only.');
            const key=instrumentMasterKey(classId,revision,family,pipe,mesc);
            if(Object.hasOwn(entries,key))fail('Duplicate instrument catalogue key.');
            entries[key]={classId,revision,family,pipe,mesc,wordCode,variantCode,count,diameter,mm,value,material,
                disposition,assemblies,reference,rowNumber};
        });
        return entries;
    }
    function instrumentCatalogue(discovery,selection,identity,master){
        const decisions={};
        if(!identity||!master)return decisions;
        const definitions=instrumentDefinitions(discovery,selection);
        for(const g of discovery.instrumentBolts??[]){
            const key=instrumentMasterKey(identity.classId,identity.classRevision,'standard',g.dn,g.mesc);
            const r=Object.hasOwn(master,key)?master[key]:null;
            if(!r||r.disposition!=='approved'||benchmarkEvidence(r))continue;
            const uses=g.uses.map(x=>normalize(x.heading)).sort(), claimed=[...r.assemblies].sort();
            const material=definitions.filter(x=>x.short===r.wordCode&&normalize(x.mat)===normalize(r.material));
            const error=g.count!==r.count||g.uses.some(x=>x.ambiguous||!x.headingFact?.id||!x.countFact?.id||!x.codeFact?.id)||
                JSON.stringify(uses)!==JSON.stringify(claimed)?
                'Instrument master does not match the exact Word assemblies and per-use count.':
                !g.suggestion||g.suggestion.diameter!==r.diameter||g.suggestion.mm!==r.mm?
                'Instrument master dimensions do not match consistent Word MESC evidence.':
                material.length!==1?'Instrument master material does not match one exact selected Word definition.':null;
            decisions[g.key]=error?{error}:{confirmed:true,dn:r.pipe,diameter:r.diameter,mm:r.mm,definition:material[0].id,
                code:r.variantCode,reference:r.reference,nominal:r.value,masterRecord:r.rowNumber,masterKey:key};
        }
        return decisions;
    }
    const policyVersion='caps-family-30/v1';
    function exportPolicy(input){
        return {version:policyVersion,includeGroup:input?.includeGroup!==false,
            nominalLookup:input?.nominalLookup===true,nominalDecisions:Object.fromEntries(Object.entries(input?.nominalDecisions??{}).filter(([,row])=>!benchmarkEvidence(row))), nominalMaster:productionEntries(input?.nominalMaster),variantMaster:productionEntries(input?.variantMaster),instrumentMaster:productionEntries(input?.instrumentMaster),
            boltMappingNominals:input?.boltMappingNominals??null,
            ...(input?.boltMappingSaved?{boltMappingSaved:input.boltMappingSaved}:{}),
            ...(input?.boltMappingAuthority?{boltMappingAuthority:input.boltMappingAuthority}:{})};
    }
    function resolveNominal(mm,policy,explicit,scope){
        const decision=Object.hasOwn(policy.nominalDecisions,mm)?policy.nominalDecisions[mm]:null;
        const preset=Object.hasOwn(nominalBoltLengths,mm)?nominalBoltLengths[mm]:null;
        if(decision?.mode==='blank')return {value:null,status:'left-blank',rule:'Explicitly left blank'};
        const override=decision?.mode==='override';
        const chosen=override?normalize(decision.value):normalize(explicit);
        const reference=override?normalize(decision.reference):null;
        if(override||chosen){
            const value=(!override||reference&&reference.length<=240)?explicitInches(chosen):null;
            return {value,status:value?'resolved':'invalid-input',rule:value?(override?'Referenced nominal bolt length override':
                'User-supplied nominal bolt length'):'Invalid nominal inch length input',
                input:chosen,authority:'user profile',...(override?{reference}:{})};
        }
        if(policy.nominalMaster&&scope){
            const {classId,revision,family,title,pipe,mesc,count,diameter}=scope;
            const key=nominalMasterKey(classId,revision,family,title,pipe,mesc);
            const row=Object.hasOwn(policy.nominalMaster,key)?policy.nominalMaster[key]:null;
            if(!row)return {value:null,status:'not-supplied',rule:'No exact row in active nominal length master'};
            const provenance={reference:row.reference,masterKey:key,importRecord:row.rowNumber};
            if(row.mm!==mm||row.count!==count||row.diameter!==boltInch(diameter))
                return {value:null,status:'invalid-input',rule:'Master bolt dimensions conflict with Word',...provenance};
            return {value:row.value,status:'resolved',rule:'CSV master nominal bolt length',authority:'imported master',...provenance};
        }
        if(policy.nominalLookup&&preset)return {value:preset,status:'resolved',preset:true,
            rule:'Versioned nominal bolt length lookup'};
        return {value:null,status:preset?'lookup-not-selected':'not-supplied',rule:'Nominal inch length not supplied'};
    }
    const nominalReviewSchema='caps-bolt-nominal-review/v1';
    // Keep the current catalogue and saved browser edit as separate authorities.
    // The receiving field is Y only; the physical Word length (X) is never changed.
    function nominalMappingReview(mm,policy,identity){
        const entry=policy.boltMappingSaved?.[mm]??(policy.boltMappingNominals?.[mm]?.edited===true?
            {value:policy.boltMappingNominals[mm].value}:null);
        if(!entry)return null;
        const raw=entry.value,value=typeof raw==='string'?explicitInches(raw):null;
        if(raw==='')return {value:null,status:'left-blank',rule:'Nominal bolt length cleared in Boltset mapping',
            reference:'Browser edit for this class and revision',authority:'user profile'};
        if(!value)return {value:null,status:'invalid-input',rule:'Invalid saved nominal bolt length; review this browser edit.'};
        const authority=policy.boltMappingAuthority, available=authority?.status==='available'&&/^[a-f0-9]{64}$/.test(authority.sha256??'');
        const rawDb=typeof policy.boltMappingNominals?.[mm]==='string'?policy.boltMappingNominals[mm]:null;
        const db=available&&rawDb!==null?explicitInches(rawDb):null;
        const status=available?'available':authority?.status==='loading'?'loading':'unavailable';
        const dbRow=available&&Number.isInteger(authority.rows?.[mm])?authority.rows[mm]:null;
        const key=JSON.stringify([nominalReviewSchema,identity?.classId??null,identity?.revision??identity?.classRevision??null,
            mm,status,available?authority.sha256:null,db,dbRow,value]);
        const witness={key,schema:nominalReviewSchema,classId:identity?.classId??null,revision:identity?.revision??identity?.classRevision??null,
            mm,savedRaw:raw,savedValue:value,dbRaw:rawDb,dbValue:db,dbStatus:status,dbRow,
            dbSha:available?authority.sha256:null,dbWorkbookSha:available?authority.workbookSha??null:null};
        const reviewed=entry.review?.schema===nominalReviewSchema&&entry.review.key===key&&
            typeof entry.review.reference==='string'&&entry.review.reference.trim()&&entry.review.reference.length<=240;
        if(available&&db===value)return {value:db,status:'resolved',rule:'Repository nominal bolt length table',
            reference:'DB nominal mm to inch pairs in CAPS mapping JSON',authority:'mapping table',
            ...(reviewed&&entry.review.choice==='db'?{nominalReview:{...witness,choice:'db',reference:entry.review.reference,previousValue:entry.review.previousValue??null}}:{})};
        // A failed/in-flight fetch cannot authorize an old value; a successfully
        // loaded catalogue with no pair can be reconciled only with a fresh reference.
        if(available&&identity?.classId&&witness.revision&&reviewed&&entry.review.choice==='override')
            return {value,status:'resolved',rule:'Explicitly reconciled nominal bolt length override',
                reference:'Browser edit; '+entry.review.reference,authority:'user profile',nominalReview:{...witness,choice:'override',reference:entry.review.reference},
                nominalConflict:{...witness,disposition:'override-reviewed'}};
        // Owner-selected authority: a qualified exact current DB pair wins
        // by default. Retain the different saved value as an optional review,
        // never as a blocker or as an implied engineering/user approval.
        if(available&&db!==null)
            return {value:db,status:'resolved',rule:'Repository nominal bolt length table',
                reference:'DB nominal mm to inch pairs in CAPS mapping JSON',authority:'mapping table',
                nominalReview:{...witness,choice:'db-default',reference:'Exact current DB default; saved value retained for optional review'},
                nominalConflict:{...witness,disposition:'db-default'}};
        const why=status==='loading'?'current DB is loading':status==='unavailable'?'current DB is unavailable':
            db===null?'current DB has no exact nominal pair':'current DB is '+db+' in';
        return {value:null,status:'authority-conflict',rule:'Saved nominal bolt length '+value+' in for '+mm+' mm conflicts or awaits authority: '+why+'. Review before export.',
            nominalConflict:witness};
    }
    const validBoltRow=row=>row.length===6&&[0,1,4].every(i=>dn(val(row,i)))&&val(row,3).toLowerCase()==='x'&&/^\d{10}$/.test(val(row,5));
    const boltInch=value=>explicitInches(normalize(value).replace(/\s*\/\s*/g,'/'));
    const compactDefinition=r=>r.length===4&&boltCode(val(r,0))&&/^Studbolt with nuts$/i.test(val(r,1))&&
        /^[-\u2011\u2013]{1,3}$/.test(val(r,2))&&val(r,3);
    const compactKey=(group,pipe,count,diameter,mm,mesc)=>JSON.stringify([group,+pipe,+count,diameter,+mm,mesc]);
    function compactBoltSource(discovery,selection){
        const variants=[],defs=new Map();
        for(const m of discovery.matrices.standard.filter(t=>t.dialect===compactBoltDialect&&selection.matrixIds.includes(t.id))){
            for(const id of m.definitionIds.filter(x=>selection.contextIds.includes(x))){
                discovery.tables.get(id).forEach((r,i)=>{if(compactDefinition(r))defs.set(id+':'+i,{code:val(r,0),material:val(r,3)});});
            }
            const grid=discovery.tables.get(m.id);
            for(const [i,r] of grid.slice(m.start).entries()){
                const dia=boltInch(val(r,2));if(!validBoltRow(r)||!dia||!Object.hasOwn(npsByDn,val(r,0)))continue;
                variants.push({key:compactKey(m.group,val(r,0),val(r,1),dia,val(r,4),val(r,5)),
                    group:m.group,title:m.title,pipe:+val(r,0),mm:+val(r,4),mesc:val(r,5),
                    missingLength:!Object.hasOwn(nominalBoltLengths,val(r,4)),table:m.number,row:m.start+i+1});
            }
        }
        return {variants,definitions:[...defs.values()]};
    }
    function missingBoltLengths(discovery,includeKnown=false){
        const result=new Map();
        for(const family of ['coated','standard'])for(const m of discovery.matrices[family]){
            for(const row of discovery.tables.get(m.id).slice(m.start)){
                const mm=val(row,4);
                if(validBoltRow(row)&&(includeKnown||!Object.hasOwn(nominalBoltLengths,mm)))result.set(mm,(result.get(mm)??0)+1);
            }
        }
        return [...result].sort(([a],[b])=>+a-+b);
    }
    const boltKey=(family,title,pipeDn,mesc)=>JSON.stringify([family,normalize(title).toLowerCase(),+pipeDn,mesc]);
    // A split DN header anchors Pipe directly. Flanges and Fittings may
    // continue that axis only in the recognized contiguous sibling sequence.
    function splitDnHeader(entry) {
        const r=entry?.rows;
        if(r?.length!==3||r[0].length!==2||val(r[0],0)!==''||
            normalize(r[0][1]?.heading)!=='Nominal pipe size'||val(r[1],0)!==''||val(r[1],1)!==''||
            val(r[2],0)!=='Item description'||val(r[2],1)!=='MESC'||r[2].length!==r[1].length||
            r[2].slice(2).some(x=>normalize(x.text)))return null;
        const dns=r[1].slice(2).map(x=>normalize(x.text));
        return dns.length&&dns.every(dn)&&dns.every((d,i)=>!i||+d>+dns[i-1])?dns:null;
    }
    const splitFlangeDescriptions=new Set(['Blind flange','Spacer ring','Spade','Spectacle blind','Welding neck flange']);
    const splitFittingDescriptions=new Set(['Cap bw','Elbow 45 deg LR bw','Elbow 90 deg LR bw','Tee equal bw']);
    const splitReducingCodes=Object.freeze({RECB:'Reducer concentric bw',REEB:'Reducer eccentric bw',TERB:'Tee reducing bw'});
    const splitValveDialect='split-valves/v1';
    const splitMiscDialect='split-misc/v1';
    const socketPlugDialect='socket-welded-misc-plug/v1';
    const socketPlugDescription='PLUG BOSSET SW X THRD';
    const socketPlugDefinition=row=>row?.length===4&&val(row,0)==='BPAOW'&&
        val(row,1)===socketPlugDescription&&splitDefinitionRange(row)&&val(row,3);
    const scopedSource=(family,record)=>inScope(family,record.section)||
        family==='misc'&&record.section==='Alternative'&&record.dialect===socketPlugDialect;
    const splitMiscDescriptions=Object.freeze({'Orifice flange set':'ORFS','Gasket spiral wound':'GKSW','Meterrun':'MTRR'});
    const isSplitMiscDescription=description=>Object.hasOwn(splitMiscDescriptions,description);
    // Structure is independent of engineering policy. Exact known pairs below
    // retain legacy qualification; previously unseen pairs require confirmation.
    const splitComponentDefinition=row=>row?.length===4&&boltCode(val(row,0))&&
        !!val(row,1)&&!!splitDefinitionRange(row)&&!!val(row,3);
    const splitMiscDefinition=splitComponentDefinition;
    // SHA-256 for a small, canonical, UTF-8 definition signature. Mapping is
    // synchronous in both routes; keep the source material out of persisted keys.
    // This standard digest is independently checked against Node/WebCrypto.
    const dynamicSchema='caps-component-policy/v2';
    const digestDefinition=text=>{
        const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
        const bytes=encodeURIComponent(text).replace(/%([0-9A-F]{2})/g,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
        const n=bytes.length, padded=new Uint8Array(Math.ceil((n+9)/64)*64), data=new DataView(padded.buffer);
        for(let i=0;i<n;i++)padded[i]=bytes.charCodeAt(i);
        padded[n]=128;data.setUint32(padded.length-8,Math.floor(n/0x20000000));data.setUint32(padded.length-4,n*8);
        const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
        const w=new Uint32Array(64), r=(x,b)=>(x>>>b)|(x<<(32-b));
        for(let off=0;off<padded.length;off+=64){
            for(let i=0;i<16;i++)w[i]=data.getUint32(off+4*i);
            for(let i=16;i<64;i++){
                const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(b,17)^r(b,19)^(b>>>10)))>>>0;
            }
            let [a,b,c,d,e,f,g,j]=h;
            for(let i=0;i<64;i++){
                const t=(j+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0;
                const u=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
                j=g;g=f;f=e;e=(d+t)>>>0;d=c;c=b;b=a;a=(t+u)>>>0;
            }
            [a,b,c,d,e,f,g,j].forEach((v,i)=>{h[i]=(h[i]+v)>>>0;});
        }
        return h.map(x=>x.toString(16).padStart(8,'0')).join('');
    };
    function dynamicDefinitionSignature(source,family,m,x,description){
        // Exact current source text, per column and fragment in source order.
        // Positions and file-local IDs are evidence checks, not signature inputs.
        const facts=x.logical?.columns?.map(c=>c.map(f=>f.fact))??x.from.map(c=>[c.fact]);
        if(facts.length!==4||facts.some(c=>!c.length))return null;
        for(const f of x.materialContinuation??[])if(!facts[3].some(g=>g?.id===f?.id))facts[3].push(f);
        if(!facts.flat().every(f=>f?.id&&typeof f.raw==='string'&&source.ledger.has(f.id)&&
            (source.ledger.get(f.id)?.raw===undefined||source.ledger.get(f.id).raw===f.raw)))return null;
        return digestDefinition(JSON.stringify([dynamicSchema,family,m.dialect,m.section,x.section,x.short,description,x.desc,
            x.lo,x.hi,facts.map(c=>c.map(f=>f.raw))]));
    }
    const dynamicKey=(family,dialect,short,description,signature)=>JSON.stringify([dynamicSchema,family,dialect,short,description,signature]);
    function dynamicComponentDecision(source,selection,family,m,x,description,codeFact,definitionFact,at,mesc){
        const supported=family==='misc'&&m.dialect===splitMiscDialect||
            family==='reducing'&&m.dialect===splitBranchDialect;
        if(!supported||source.structure?.provenanceMode!=='audited-docx'||!source.revision||!source.htmlSha256||
            !boltCode(x.short)||!description||!/^[0-9]{10}$/.test(mesc)||
            ![...x.from.map(c=>c.fact),codeFact,definitionFact].every(f=>f?.id&&source.ledger.has(f.id)))return null;
        const definitionSignature=dynamicDefinitionSignature(source,family,m,x,description);
        if(!definitionSignature)return null;
        const key=dynamicKey(family,m.dialect,x.short,description,definitionSignature);
        const fileKey=JSON.stringify([source.revision,source.htmlSha256,key]);
        const file=selection.dynamicFilePolicies?.[fileKey], saved=selection.dynamicPolicies?.[key];
        const valid=(v,scope)=>v?.schema===dynamicSchema&&v.key===key&&v.scope===scope&&
            (scope!=='file'||v.fileKey===fileKey)&&['none','word',...(scope==='file'?['skip']:[])].includes(v.schedule);
        const decision=valid(file,'file')?file:valid(saved,'remember')?saved:null;
        return {key,fileKey,definitionSignature,family,dialect:m.dialect,component:x.short,description,
            occurrence:{at,mesc,material:componentMaterial(x).value,lo:x.lo,hi:x.hi,definition:x.from[3].fact},
            decision};
    }
    const splitValveBody=row=>row?.length===4&&boltCode(val(row,0))&&val(row,1)&&
        splitDefinitionRange(row)&&/^Body:\s*\S/i.test(val(row,3));
    const valveContinuation=row=>row?.length===4&&row.slice(0,3).every(c=>c.text==='');
    // The structural resolver never manufactures source facts. Bind its logical
    // record to the exact physical cells for mapping, while keeping fragments separate.
    function logicalDefinitionView(structure,tableId,grid,i){
        if(structure?.provenanceMode!=='audited-docx')return null;
        const block=structure.blocks?.find(b=>b.kind==='material-definitions'&&b.tableId===tableId);
        const record=block?.definitions?.find(d=>d.row===i+1);
        if(!record)return null; // Existing source-only dialects remain supported.
        const row=grid[i],factId=c=>c?.fact?.id??c?.headingFact?.id;
        if(row?.length!==4||record.cellIds?.length!==4||!record.cellIds.every((id,j)=>factId(row[j])===id)||record.columns?.length!==4)
            return {invalid:true,reason:'Resolved definition does not match its physical primary row.'};
        const seen=new Set(),columns=[];
        for(let j=0;j<4;j++){
            const c=record.columns[j];if(c.column!==j+1||!Array.isArray(c.fragments))return {invalid:true,reason:'Invalid logical definition column.'};
            const fragments=[];
            for(const f of c.fragments){
                const physical=grid[f.row-1]?.[j],fact=physical?.fact;
                const validKind=f.kind==='primary'?f.row===i+1:f.kind==='continuation'&&f.row>i+1&&!val(grid[f.row-1],0);
                if(!validKind||f.column!==j+1||!fact?.id||fact.id!==f.cellId||fact.raw!==f.raw||seen.has(f.cellId))
                    return {invalid:true,reason:'Logical continuation is stale or does not match the preserved Word cell.'};
                seen.add(f.cellId);fragments.push({kind:f.kind,cell:physical,fact,row:f.row,column:f.column});
            }
            columns.push(fragments);
        }
        if(columns[0].length!==1||columns[0][0].kind!=='primary')return {invalid:true,reason:'Logical definition has no unique physical primary key.'};
        const effective=row.slice(),ambiguous=[];
        for(const j of [1,2,3]){
            if(!val(row,j)){
                // A sole physical fragment can fill a formerly empty logical column.
                // For D, an explicit Body is distinct from Trim; never use a trim-only cell as body.
                const f=columns[j].filter(x=>j!==3||!/^Trim:\s*/i.test(normalize(x.fact.raw)));
                if(f.length===1)effective[j]=f[0].cell;
                else if(f.length>1)ambiguous.push(j+1);
            }
            if(j!==3&&columns[j].length>1&&!ambiguous.includes(j+1))ambiguous.push(j+1);
        }
        const continued=columns.flatMap(c=>c.filter(x=>x.kind==='continuation'));
        return {row:effective,columns,continued,ambiguous,recordId:record.cellIds[0]};
    }
    // Compose AC from the exact D-column fragments of one proven logical definition.
    // The inserted newline is a formatting separator only; no material is inferred.
    function componentMaterial(x,preserve=true){
        const primary=x.from[3]?.fact, logical=x.logical?.columns[3]?.map(f=>f.fact);
        const facts=[...new Map((logical?.length?logical:[primary,...(x.materialContinuation??[])])
            .filter(f=>f?.id&&normalize(f.raw)).map(f=>[f.id,f])).values()];
        const fragments=facts.filter(f=>f.id!==primary?.id);
        return {value:facts.length>1?facts.map(f=>f.raw).join('\n'):preserve?x.from[3].text:x.mat,
            facts:facts.length?facts:[primary].filter(Boolean),fragments};
    }
    function boltDefinitionView(source,t,grid,i){
        const logical=logicalDefinitionView(source.structure,t.id,grid,i);
        if(logical?.invalid||logical?.ambiguous.length)return null;
        const row=logical?.row??grid[i], facts=[row[3]?.fact,...(logical?.columns[3]??[])
            .filter(f=>f.kind==='continuation'&&f.fact.id!==row[3]?.fact?.id).map(f=>f.fact)].filter(Boolean);
        const material=facts.length>1?facts.map(f=>f.raw).join('; '):row[3]?.text??'';
        return {row,table:t.number,i,material,facts};
    }
    const splitReducingDialect='split-reducing-pairs/v1';
    const splitBranchDialect='split-branch-ranges/v1';
    const splitBranchCodes=new Set(['BN3F','BN3P','BN3T','BR3B','BR6B','BROB','BRSB']);
    const standaloneReducing=m=>[splitReducingDialect,splitBranchDialect].includes(m.dialect);
    const scheduleToken=value=>/^[1-9]\d{0,2}S?$/i.test(value);
    const compactThermowellDialect='compact-thermowell/v1';
    function compactThermowellDefinition(row){
        const t=thermowellTitle(val(row,1)), range=splitDefinitionRange(row);
        if(row?.length!==4||!t||t.nps!==null||!boltCode(val(row,0))||!val(row,3))return null;
        const exact=range&&+range[1]===t.size&&+(range[2]??range[1])===t.size;
        // The dash marks a missing redundant DN field on named rows; the
        // DN and length must still both be explicit in the description.
        return (t.length===null?exact:exact||/^[-‐‑–]{1,3}$/.test(val(row,2)))?t:null;
    }
    const splitDefinitionRange=row=>/^DN ([1-9]\d*)(?:[-\u2011]([1-9]\d*))?$/.exec(val(row,2));

    // Discovery is keyword-first. Evidence joins happen only after the row role
    // has been established from its own table and its immediately owned heading.
    const lapItem = text => /^lap[ -]+joint[ -]+flang(?:e|es)(?:\s+(?:(?:cl(?:ass)?\.?\s*)\d+(?:\/\d+)?)(?:\s+(?:rf|ff|rtj))?)?$/i.test(text);
    const lapHeading = text => /^(?:temp(?:orary)?\.?\s+)?instr(?:ument)?\.?\s+conn(?:ection)?\.?\s+DN\s*([1-9]\d{0,4})\b/i.exec(text);
    function lapColumns(rows, aliases) {
        for(const [i,row] of rows.entries()){
            const names=row.map(c=>normalize(c.text??c.heading).toLowerCase().replace(/[.()]/g,'').replace(/\s+/g,' '));
            const hits=aliases.map(re=>names.flatMap((name,col)=>re.test(name)?[col]:[]));
            if(hits.slice(0,3).every(match=>match.length===1)&&hits.every(match=>match.length<=1))
                return {start:i+1,cols:hits.map(match=>match[0]??-1)};
        }
        return null;
    }
    function discoverLap(tables) {
        const definitions=[],uses=[],byNode=new Map(tables.map(e=>[e.table.table,e]));
        const firstFact=e=>e?.rows[0]?.[0]?.headingFact??e?.rows[0]?.[0]?.fact;
        const firstText=e=>normalize(e?.rows[0]?.[0]?.heading??e?.rows[0]?.[0]?.text);
        const headingTable=e=>e?.rows.length===1&&!!firstText(e)&&e.rows[0].slice(1).every(c=>!normalize(c.heading??c.text));
        function previous(entry, skipBranch){
            for(let node=entry.table.table.previousElementSibling;node;node=node.previousElementSibling){
                const next=byNode.get(node);
                if(next){
                    if(skipBranch&&headingTable(next)&&/^branch\s*:/i.test(firstText(next)))continue;
                    return headingTable(next)?next:null;
                }
                if(normalize(node.textContent))return null;
            }
            return null;
        }
        for(const entry of tables){
            const {table,rows}=entry;
            if(!rows.some(row=>row.some(c=>lapItem(normalize(c.text)))))continue;
            const before=previous(entry,true), heading=firstText(entry), prior=firstText(before);
            const trace=lapHeading(heading)?entry:lapHeading(prior)?before:null;
            const title=trace?firstText(trace):'';
            const isDef=/^flanges?(?: definitions)?$/i.test(heading)||/^flanges?(?: definitions)?$/i.test(prior);
            const defLayout=isDef&&lapColumns(rows,[/^(?:short name|short code)$/, /^(?:(?:component|comp|item) )?description$/, /^(?:material|(?:mat|material) description)$/, /^(?:dn|size(?: 1)? dn|nominal size)$/]);
            const useLayout=trace&&lapColumns(rows,[/^(?:(?:component|comp|item) )?description$/, /^(?:qty|quantity)$/, /^mesc(?: (?:no|number|code))?$/, /^(?:dn|size(?: 1)? dn|nominal size)$/]);
            for(const [i,row] of rows.entries()){
                if(isDef&&i>=(defLayout?.start??0)){
                    const [s,d,m,n]=defLayout?.cols??[0,1,3,2];
                    const name=val(row,d),short=val(row,s),mat=val(row,m);
                    if((defLayout||row.length===4)&&lapItem(name)&&/^[A-Z0-9]{3,12}$/.test(short)&&mat)
                        definitions.push({table:table.number,row:i+1,id:table.id,name,short,mat,
                            dn:/^(?:DN\s*)?([1-9]\d{0,4})$/i.exec(val(row,n))?.[1]??null,
                            shortFact:cell(row,s)?.fact,materialFact:cell(row,m)?.fact,dnFact:cell(row,n)?.fact});
                }
                if(!trace||i<(useLayout?.start??0))continue;
                const [d,q,m,n]=useLayout?.cols??[0,1,2,-1];
                const name=val(row,d),quantity=val(row,q),code=val(row,m);
                if(!(useLayout||row.length===3)||!lapItem(name)||!/^[1-9]\d*$/.test(quantity))continue;
                uses.push({id:table.id,table:table.number,row:i+1,column:m+1,name,quantity,code,
                    mesc:/^\d{10}$/.test(code)?code:null,heading:title,headingFact:firstFact(trace),headerDn:lapHeading(title)[1],
                    dn:/^(?:DN\s*)?([1-9]\d{0,4})$/i.exec(val(row,n))?.[1]??null,dnFact:cell(row,n)?.fact,
                    descriptionFact:cell(row,d)?.fact,codeFact:cell(row,m)?.fact});
            }
        }
        const groups=new Map();
        for(const use of uses){
            const desc=use.name.toLowerCase().replace(/-/g,' ');
            const key=JSON.stringify([desc,use.mesc??[use.id,use.row]]);
            if(!groups.has(key))groups.set(key,{key,name:use.name,mesc:use.mesc,uses:[]});
            groups.get(key).uses.push(use);
        }
        return [...groups.values()].map(g=>{
            const defs=definitions.filter(d=>d.name.toLowerCase().replace(/-/g,' ')===g.name.toLowerCase().replace(/-/g,' '));
            const unique=(values)=>[...new Set(values.filter(Boolean))];
            const headerDns=unique(g.uses.map(u=>u.headerDn)), ownedDns=unique([...g.uses.map(u=>u.dn),...defs.map(d=>d.dn)]);
            const definition=defs.length&&new Set(defs.map(d=>JSON.stringify([d.short,d.mat]))).size===1?defs[0]:null;
            return {...g,defs,definition,headerDns,ownedDns,
                suggestedDn:ownedDns.length===1?ownedDns[0]:!ownedDns.length&&headerDns.length===1?headerDns[0]:null,
                sourceDn:ownedDns.length===1?ownedDns[0]:null,
                dnFacts:ownedDns.length===1?[...g.uses,...defs].filter(v=>v.dn===ownedDns[0]).map(v=>v.dnFact):g.uses.map(u=>u.headingFact)};
        });
    }


    function discoverInstrumentBolts(discovery){
        const groups=new Map();
        const flangeUses=discovery.lapCandidates.flatMap(g=>g.uses), usesPerTable=new Map();
        for(const use of flangeUses)usesPerTable.set(use.id,1+(usesPerTable.get(use.id)??0));
        for(const use of flangeUses){
            if(!use.headingFact?.id)continue;
            const grid=discovery.tables.get(use.id)??[];
            const boltRows=grid.map((row,i)=>({row,i})).filter(({row})=>row.length===3&&
                /^Studbolt with nuts$/i.test(val(row,0))&&/^[1-9]\d*$/.test(val(row,1))&&/^\d{10}$/.test(val(row,2)));
            // Without an unambiguous assembly relation, don't assign a set to a flange.
            const ambiguous=boltRows.length!==1||usesPerTable.get(use.id)!==1;
            for(const {row,i} of boltRows){
                const mesc=val(row,2), key=JSON.stringify([use.headerDn,mesc]);
                if(!groups.has(key))groups.set(key,{key,mesc,dn:use.headerDn,uses:[],matches:[]});
                groups.get(key).uses.push({table:use.table,row:i+1,heading:use.heading,headingFact:use.headingFact,
                    count:val(row,1),countFact:cell(row,1).fact,codeFact:cell(row,2).fact,descriptionFact:cell(row,0).fact,
                    ambiguous});
            }
        }
        if(!groups.size)return [];
        const byCode=new Map();
        for(const x of groups.values()){
            if(!byCode.has(x.mesc))byCode.set(x.mesc,[]);
            byCode.get(x.mesc).push(x);
        }
        for(const m of discovery.matrices.standard){
            for(const [i,row] of (discovery.tables.get(m.id)??[]).slice(m.start).entries()){
                if(!byCode.has(val(row,5))||!validBoltRow(row))continue;
                const diameter=boltInch(val(row,2)),mm=val(row,4);
                if(!diameter||!dn(mm))continue;
                for(const g of byCode.get(val(row,5)))g.matches.push({table:m.number,row:m.start+i+1,title:m.title,
                    pipe:val(row,0),count:val(row,1),diameter,mm,diameterFact:cell(row,2).fact,mmFact:cell(row,4).fact,
                    mescFact:cell(row,5).fact});
            }
        }
        return [...groups.values()].map(g=>{
            const sizes=new Set(g.matches.map(x=>JSON.stringify([x.diameter,x.mm])));
            const counts=new Set(g.uses.map(x=>x.count));
            return {...g,suggestion:sizes.size===1?g.matches[0]:null,conflicts:sizes.size>1,
                count:counts.size===1&&!g.uses.some(x=>x.ambiguous)?g.uses[0].count:null};
        });
    }
    function instrumentDefinitions(discovery,selection){
        return discovery.contexts.filter(t=>t.family==='standard'&&selection.contextIds.includes(t.id))
            .flatMap(t=>(discovery.tables.get(t.id)??[]).flatMap((row,i)=>{
                const short=val(row,0), mat=val(row,3);
                return row.length===4&&boltCode(short)&&/^Studbolt with nuts$/i.test(val(row,1))&&
                    (!val(row,2)||/^[-\u2011\u2013]{1,3}$/.test(val(row,2)))&&mat&&cell(row,3)?.fact?.id&&!/\b(?:coated|zn[- ]ni|plated|electro\s*pl|galvani[sz]ed|ptfe)\b/i.test(mat)?
                    [{id:t.id+':'+i,short,mat,table:t.number,row:i+1,facts:[cell(row,0).fact,cell(row,1).fact,cell(row,3).fact]}]:[];
            }));
    }
    function instrumentDecision(g,input,definitions){
        const ref=normalize(input?.reference),code=normalize(input?.code),size=normalize(input?.dn),
            rawDiameter=normalize(input?.diameter),diameter=boltInch(rawDiameter)??explicitInches(rawDiameter),
            mm=normalize(input?.mm);
        const exact=definitions.filter(d=>d.id===input?.definition);
        if(!g.count)return {error:'Assembly studbolt association or quantity is ambiguous.'};
        if(!input?.confirmed)return {error:'Confirm this instrument assembly boltset in Standard Boltsets.'};
        if(!exact.length||!boltCode(code)||!ref||ref.length>240||!Object.hasOwn(npsByDn,size)||!diameter||!dn(mm))
            return {error:'Provide pipe DN, bolt diameter, metric length, a Word material definition, a CAPS variant code and a source reference.'};
        const declared=g.suggestion?.diameter===diameter&&g.suggestion?.mm===mm;
        return {ref,code,size,diameter,mm,definition:exact[0],declared};
    }
    const instrumentTitle='Std boltset lap flg[inst]';

    function discover(source,headingChoices={}) {
        const tables=readTables(source);
        const matrices=Object.fromEntries(Object.keys(families).map(k=>[k,[]])), contexts=[], schedules=[];
        const discoveryIssues=[], boltHeadingReviews=[], standaloneSchedules=[], splitValveContexts=[], splitMiscContexts=[], compactThermowellContexts=[];
        let heading='', section='Standard', underBolting=false;
        // Bind the two explicit Word sections, not page-level HTML wrappers.
        let socketBlock=null, socketDefinitions=[];
        for(const [i,{table,rows}] of tables.entries()){
            const title=normalize(rows[0]?.[0]?.heading);
            if(rows.length===1&&rows[0].length===1&&
                title==='ALTERNATIVE COMPONENT MATERIAL DESCRIPTION (SOCKET WELDED)'){
                socketBlock='definitions';socketDefinitions=[];
            }else if(rows.length===1&&rows[0].length===1&&title==='ALTERNATIVE PIPING COMPONENTS (SOCKET WELDED)'){
                socketBlock=socketBlock==='definitions'?'matrices':null;
            }else if(rows.length===1&&rows[0].length===1&&
                /^(?:ALTERNATIVE (?:COMPONENT MATERIAL DESCRIPTION|PIPING COMPONENTS|REDUCING)|PIPING COMPONENTS$|REDUCING\/)/i.test(title)){
                socketBlock=null;socketDefinitions=[];
            }
            if(socketBlock==='definitions'&&
                normalize(tables[i-1]?.rows[0]?.[0]?.heading)==='Miscellaneous'&&
                tables[i-1].rows.length===1&&tables[i-1].rows[0].length===1&&
                rows.some(socketPlugDefinition)){
                const c={family:'misc',id:table.id,number:table.number,title:'Socket-welded plug bosset definition',
                    section:'Alternative',dialect:socketPlugDialect};
                socketDefinitions.push(c.id);contexts.push(c);
            }
            if(socketBlock==='matrices'&&title==='Miscellaneous'&&
                normalize(rows[0]?.[1]?.heading)==='Nominal Diameter (DN)'&&
                val(rows[1],0)==='Item Description'&&val(rows[1],1)==='MESC'){
                const dns=rows[1].slice(2).map(x=>normalize(x.text));
                if(dns.length&&dns.every(dn)&&dns.every((d,k)=>!k||+d>+dns[k-1])&&
                    rows.slice(2).some(row=>val(row,0)===socketPlugDescription)){
                    matrices.misc.push({id:table.id,number:table.number,title:'Socket-welded Miscellaneous',
                        dns,section:'Alternative',kind:'wide',dialect:socketPlugDialect,
                        definitionIds:[...socketDefinitions]});
                }
            }
        }
        for(const [i,{table,rows}] of tables.entries()){
            // New resolver events use the same preserved scope semantics as ordinary heading tables.
            for(const event of source.structure?.eventsByTable?.[table.id]??[]){
                if(event.kind==='bolting')underBolting=true;
                else if(['assemblies','alternative-assemblies','components','definitions','reducing','schedule','alternative-components','alternative-definitions','alternative-reducing'].includes(event.kind))underBolting=false;
                if(['alternative-components','alternative-definitions','alternative-reducing'].includes(event.kind))section='Alternative';
                else if(['components','reducing'].includes(event.kind))section='Standard';
            }
            const first=normalize(rows[0]?.[0]?.heading), second=val(rows[0],1);
            const match=boltHeadingMatch(first);
            const picked=match?.mode==='review'?match.candidates.find(c=>c.title===headingChoices[table.id]):null;
            const boltFamily=picked?.family??match?.family??boltFamilyForTitle(first);
            const boltTitle=picked?.title??match?.title??first;
            if(first==='Pipe'&&rows[0].length===1){
                const header=tables[i-1], dns=splitDnHeader(header);
                if(dns&&header.table.table.parentElement===table.table.parentElement&&
                    rows[1]?.length===dns.length+2&&val(rows[1],0)==='Pipe'&&val(rows[1],1)){
                    matrices.pipe.push({id:table.id,number:table.number,title:first,dns,section,kind:'wide',
                        start:1,headerId:header.table.id,headerTable:header.table.number,dialect:'split-pipe/v1'});
                }
                if(rows[1]?.length===4&&rows[1].every(c=>c.text==='')&&rows.slice(2).some(row=>
                    row.length===4&&val(row,0)==='PIPE'&&val(row,1)==='Pipe'&&splitDefinitionRange(row)&&val(row,3))){
                    contexts.push({family:'pipe',id:table.id,number:table.number,title:first,section,dialect:'split-pipe/v1'});
                }
            }
            if(first==='Flanges'&&rows[0].length===1){
                const prior=tables[i-1];
                const pipe=matrices.pipe.find(m=>m.dialect==='split-pipe/v1'&&m.id===prior?.table.id&&m.section===section);
                if(pipe&&prior.table.table.parentElement===table.table.parentElement&&
                    rows[1]?.length===pipe.dns.length+2&&splitFlangeDescriptions.has(val(rows[1],0))){
                    matrices.flanges.push({id:table.id,number:table.number,title:first,dns:pipe.dns,section,kind:'wide',
                        start:1,headerId:pipe.headerId,headerTable:pipe.headerTable,dialect:'split-flanges/v1'});
                }
                if(rows[1]?.length===4&&rows[1].every(c=>c.text==='')&&rows.slice(2).some(row=>
                    row.length===4&&boltCode(val(row,0))&&splitFlangeDescriptions.has(val(row,1))&&splitDefinitionRange(row)&&val(row,3))){
                    contexts.push({family:'flanges',id:table.id,number:table.number,title:first,section,dialect:'split-flanges/v1'});
                }
            }
            if(first==='Fittings'&&rows[0].length===1){
                const prior=tables[i-1];
                const flange=matrices.flanges.find(m=>m.dialect==='split-flanges/v1'&&m.id===prior?.table.id&&m.section===section);
                if(flange&&flange.number+1===table.number&&flange.headerTable+3===table.number&&
                    prior.table.table.parentElement===table.table.parentElement&&rows.slice(1).some(row=>
                        row.length===flange.dns.length+2&&splitFittingDescriptions.has(val(row,0)))){
                    matrices.fittings.push({id:table.id,number:table.number,title:first,dns:flange.dns,section,kind:'wide',
                        start:1,headerId:flange.headerId,headerTable:flange.headerTable,dialect:'split-fittings/v1'});
                }
                if(rows[1]?.length===4&&rows[1].every(c=>c.text==='')&&rows.slice(2).some(row=>
                    row.length===4&&boltCode(val(row,0))&&splitFittingDescriptions.has(val(row,1))&&splitDefinitionRange(row)&&val(row,3))){
                    contexts.push({family:'fittings',id:table.id,number:table.number,title:first,section,dialect:'split-fittings/v1'});
                }
            }
            if(first==='Valves'&&rows[0].length===1){
                const header=tables[i-1], dns=splitDnHeader(header);
                if(dns&&header.table.number+1===table.number&&header.table.table.parentElement===table.table.parentElement&&
                    rows.slice(1).some(row=>row.length===dns.length+2&&val(row,0)&&/^[A-Z0-9]{6}$/.test(val(row,1)))){
                    matrices.valves.push({id:table.id,number:table.number,title:first,dns,section,kind:'wide',
                        start:1,headerId:header.table.id,headerTable:header.table.number,dialect:splitValveDialect});
                }
                if(rows[1]?.length===4&&rows[1].every(c=>c.text==='')&&rows.slice(2).some(splitValveBody))
                    splitValveContexts.push({family:'valves',id:table.id,number:table.number,title:first,section,dialect:splitValveDialect});
            }
            if(first==='Miscellaneous'&&rows[0].length===1&&inScope('misc',section)){
                // A recognized Valves sibling carries the immediately preceding verified DN axis.
                const prior=tables[i-1];
                const valve=matrices.valves.find(m=>m.dialect===splitValveDialect&&m.id===prior?.table.id&&m.section===section);
                if(valve&&valve.number+1===table.number&&valve.headerTable+2===table.number&&
                    prior.table.table.parentElement===table.table.parentElement&&rows.slice(1).some(row=>
                        row.length===valve.dns.length+2&&!!val(row,0)&&
                            (/^\d{6}$/.test(val(row,1))&&row.slice(2).some(c=>/^\d{4}$/.test(normalize(c.text)))||isSplitMiscDescription(val(row,0))))){
                    matrices.misc.push({id:table.id,number:table.number,title:first,dns:valve.dns,section,kind:'wide',
                        start:1,headerId:valve.headerId,headerTable:valve.headerTable,dialect:splitMiscDialect});
                }
                if(rows[1]?.length===4&&rows[1].every(c=>c.text==='')&&rows.slice(2).some(splitMiscDefinition))
                    splitMiscContexts.push({family:'misc',id:table.id,number:table.number,title:first,section,dialect:splitMiscDialect});
            }
            if(first==='Reducing fittings'&&rows[0].length===1&&rows[1]?.length===4&&rows[1].every(c=>c.text==='')){
                const definitionRows=rows.slice(2).filter(row=>row.length===4&&splitDefinitionRange(row)&&val(row,3));
                const dialects=[
                    ...(definitionRows.some(r=>Object.hasOwn(splitReducingCodes,val(r,0)))?[splitReducingDialect]:[]),
                    ...(definitionRows.some(r=>splitBranchCodes.has(val(r,0)))?[splitBranchDialect]:[])
                ];
                if(dialects.length||definitionRows.some(splitComponentDefinition))
                    contexts.push({family:'reducing',id:table.id,number:table.number,title:first,section,dialects});
            }
            // These physical columns are Branch DN, run start, separator, and run end.
            const branchCodes=rows[0].slice(4).map((_,i)=>val(rows[0],i+4));
            const resolvedBranch=source.structure?.blocks?.find(b=>b.tableId===table.id&&b.kind==='branch-range'&&
                b.columns.firstMesc===5&&b.componentHeaders?.length===branchCodes.length&&b.componentHeaders.every((k,j)=>k===branchCodes[j]));
            if(['Branch','Run','','pipe'].every((name,k)=>val(rows[0],k)===name)&&branchCodes.length&&
                new Set(branchCodes).size===branchCodes.length&&(branchCodes.every(k=>splitBranchCodes.has(k))||resolvedBranch)){
                matrices.reducing.push({id:table.id,number:table.number,title:'Branch with run DN range',section,kind:'range',
                    branch:0,min:1,max:3,first:4,components:branchCodes,start:1,dialect:splitBranchDialect});
            }
            const componentCodes=rows[0].slice(3).map((_,i)=>val(rows[0],i+3));
            if(val(rows[0],0)==='Run'&&val(rows[0],1)==='x'&&val(rows[0],2)==='Br'&&
                componentCodes.length===3&&new Set(componentCodes).size===3&&componentCodes.every(k=>Object.hasOwn(splitReducingCodes,k))){
                matrices.reducing.push({id:table.id,number:table.number,title:'Run x Branch (DN)',section,kind:'pair',
                    run:0,branch:2,first:3,components:componentCodes,start:1,dialect:splitReducingDialect});
            }
            if(rows[0].length===2&&val(rows[0],0)==='DN'&&second==='Schedule'&&rows.length>1&&
                rows.slice(1).every(r=>r.length===2&&dn(val(r,0)))&&
                new Set(rows.slice(1).map(r=>val(r,0))).size===rows.length-1&&rows.slice(1).some(r=>val(r,1))){
                standaloneSchedules.push({id:table.id,number:table.number,start:1,dialect:'split-pipe/v1',section});
            }
            if(rows.length===1&&rows[0].length===1&&first){
                if(/^BOLTING$/i.test(first))underBolting=true;
                else if(/^(?:ASSEMBLIES|ALTERNATIVE(?: \b.*)?|PIPING COMPONENTS|COMPONENT MATERIAL DESCRIPTION|REDUCING\/.*|TABLE OF SCHEDULES|INSTRUMENTS)$/i.test(first))
                    underBolting=false;
                if(/^ALTERNATIVE (?:COMPONENT MATERIAL DESCRIPTION|PIPING COMPONENTS|REDUCING\/(?:PIPING|BRANCH) COMPONENTS)\b/i.test(first))section='Alternative';
                else if(/^(?:PIPING COMPONENTS|REDUCING\/(?:PIPING|BRANCH) COMPONENTS)$/i.test(first))section='Standard';
                heading=/^(?:pipes?|flanges|fittings|valves|miscellaneous|reducing fittings|instruments|table of schedules)$/i.test(first)?first:'';
            }
            const compactGroup=compactBoltGroup(first);
            if((underBolting||compactGroup&&rows[0].length===1&&boltHeader(rows[1]))&&(boltFamily||match?.mode==='review')&&rows[0].length<=2&&!second){
                const jointHeader=boltHeader(rows[1]);
                const header=jointHeader?tables[i]:rows.length===1?tables[i+1]:null;
                const hi=jointHeader?1:0;
                const sameParent=other=>other?.table.table.parentElement===table.table.parentElement;
                const hasHeader=header&&sameParent(header)&&boltHeader(header.rows[hi]);
                const body=hasHeader?(header.rows.length>hi+1?header:tables[i+(jointHeader?1:2)]):null;
                const start=body===header?hi+1:0;
                const structured=body&&sameParent(body)&&body.rows[start]?.length===6;
                const scoped=structured?body.rows.slice(start).filter(r=>val(r,5)&&val(r,5)!=='-'):[];
                const checked=scoped.length>0&&scoped.every(r=>validBoltRow(r)&&boltInch(val(r,2))&&Object.hasOwn(npsByDn,val(r,0)));
                if(structured&&boltInstrumentHeading(boltTitle)){
                    boltHeadingReviews.push({id:table.id,number:table.number,bodyTable:body.table.number,raw:first,family:boltFamily,
                        candidates:[],count:scoped.length,cells:scoped.map(r=>[0,1,2,4,5].map(i=>val(r,i))),
                        reason:'Instrument boltset requires verified assembly uses. Review it separately; ordinary H mapping does not apply.'});
                }else if(match?.mode==='review'&&(!picked||!checked)){
                    if(structured)boltHeadingReviews.push({id:table.id,number:table.number,bodyTable:body.table.number,
                        raw:first,family:match.family,candidates:checked?match.candidates.filter(c=>!boltInstrumentHeading(c.title)):[],count:scoped.length,
                        cells:scoped.map(r=>[0,1,2,4,5].map(i=>val(r,i))),
                        reason:checked?'Confirm the boltset family and subgroup.':'The adjacent Word bolt table has incomplete or invalid values.'});
                }else if(structured&&boltFamily&&inScope(boltFamily,section)&&(match?.mode!=='normalized'||checked)){
                    matrices[boltFamily].push({id:body.table.id,number:body.table.number,title:first,mappingTitle:boltTitle,titleTable:table.number,
                        rawTitle:first,matchedHeading:picked?'confirmed':match?.mode??'exact',
                        titleFact:rows[0][0].headingFact,section,kind:'bolt',start,headerTable:header.table.number,
                        headers:header.rows[hi].map(x=>x.fact??x.headingFact),...(compactGroup?{dialect:compactBoltDialect,group:compactGroup}:{})});
                }else discoveryIssues.push({family:boltFamily,table:table.number,reason:'Boltset title has no adjacent DN / nr / inch / x / mm / MESC number table.'});
            }
            if(first==='Instruments'&&rows[0].length===1&&inScope('thermowell',section)&&
                rows[1]?.length===4&&rows[1].every(c=>c.text==='')){
                const parsed=rows.slice(2).map(compactThermowellDefinition).filter(Boolean);
                // A source-owned exact DN-only definition is sufficient even when
                // no named length definitions exist. Admission still verifies
                // the unique physical length/MESC and exact source evidence.
                const sizes=[...new Set(parsed.filter(x=>x.length===null).map(x=>x.size))];
                if(sizes.length)compactThermowellContexts.push({family:'thermowell',id:table.id,number:table.number,
                    title:first,section,sizes,dialect:compactThermowellDialect});
            }
            const title=thermowellTitle(first);
            if(title&&inScope('thermowell',section)&&rows[0].length<=2&&!second){
                // The native source uses adjacent sibling tables. Also accept the same rows
                // in one table; never search across unrelated tables for a header or body.
                const sameParent=other=>other?.table.table.parentElement===table.table.parentElement;
                const headInTitle=thermowellHeader(rows[1]);
                const head=headInTitle?tables[i]:rows.length===1?tables[i+1]:null;
                const hi=headInTitle?1:0;
                const headOk=head&&sameParent(head)&&thermowellHeader(head.rows[hi]);
                const body=headOk?(head.rows.length>hi+1?head:tables[i+(headInTitle?1:2)]):null;
                const start=body===head?hi+1:0;
                const bodyOk=body&&sameParent(body)&&body.rows[start]?.length===2&&
                    !thermowellTitle(normalize(body.rows[start][0]?.heading))&&!thermowellHeader(body.rows[start]);
                if(bodyOk){
                    matrices.thermowell.push({id:body.table.id,number:body.table.number,title:first,section,kind:'thermowell',
                        start,...title,titleTable:table.number,headerTable:head.table.number,titleFact:rows[0][0].headingFact,
                        compactCandidate:headInTitle&&body===head&&title.length===null&&title.nps===null,
                        headers:head.rows[hi].map(x=>x.fact??x.headingFact)});
                }else discoveryIssues.push({family:'thermowell',table:table.number,reason:'Thermowell title has no adjacent Length (mm) / MESC header and two-column data table.'});
            }
            const reducing=reducingLayout(rows);
            if(reducing)matrices.reducing.push({id:table.id,number:table.number,
                title:reducing.kind==='pair'?'Run × Branch (DN)':'Branch with run DN range',section,...reducing});
            for(const [family,traits] of Object.entries(families)){
                if(!inScope(family,section)||first!==traits.matrix || normalize(rows[0]?.[1]?.heading)!=='Nominal Diameter (DN)')continue;
                const heads=rows[1]?.slice(2).map(x=>normalize(x.text))||[];
                if(val(rows[1],0)==='Item Description'&&val(rows[1],1)==='MESC'&&heads.length&&heads.every(dn)&&new Set(heads).size===heads.length){
                    matrices[family].push({id:table.id,number:table.number,title:first,dns:heads,section,kind:'wide'});
                }
            }
            if((heading==='Table of Schedules'&&val(rows[0],0)==='DN'&&second==='Schedule')||
                (first==='Table of Schedules'&&val(rows[1],0)==='DN'&&val(rows[1],1)==='Schedule')){
                const body=first==='Table of Schedules'?tables[i]:rows.length===1?tables[i+1]:tables[i];
                if(body?.rows.length)schedules.push({id:body.table.id,number:body.table.number,start:body===tables[i]?(first==='Table of Schedules'?2:1):0});
            }
            const contextFamily={pipe:'pipe',pipes:'pipe',flanges:'flanges',fittings:'fittings',valves:'valves',miscellaneous:'misc',instruments:'thermowell','reducing fittings':'reducing'}[heading.toLowerCase()];
            if(contextFamily&&inScope(contextFamily,section)&&rows.some(row=>row.length===4&&
                /^[A-Z0-9]{2,12}$/.test(val(row,0))&&/^DN \d+-\d+$/.test(val(row,2)))){
                contexts.push({family:contextFamily,id:table.id,number:table.number,title:heading,section});
            }
            if(first==='Miscellaneous'&&rows[1]?.length===4&&rows[1].every(c=>!c.text)&&rows.some(compactDefinition)&&inScope('standard',section)){
                contexts.push({family:'standard',id:table.id,number:table.number,title:'Studbolt definitions',section,dialect:compactBoltDialect});
            }
            if(heading.toLowerCase()==='miscellaneous'&&rows.some(r=>
                r.length===4&&boltCode(val(r,0))&&/^Studbolt with nuts$/i.test(val(r,1))&&val(r,2)==='-'&&val(r,3))){
                for(const family of ['coated','standard'])if(inScope(family,section))
                    contexts.push({family,id:table.id,number:table.number,title:'Studbolt definitions',section});
            }else if(first==='Miscellaneous'&&source.structure?.blocks?.some(b=>b.tableId===table.id&&b.kind==='material-definitions')){
                // A merged title/header/body can carry both standard and coated studbolts.
                // Require the resolver's exact physical record, including coating continuation.
                for(const family of ['coated','standard'])if(inScope(family,section)&&
                    !contexts.some(c=>c.id===table.id&&c.family===family)&&rows.some((_,i)=>{
                        const d=boltDefinitionView(source,{id:table.id,number:table.number},rows,i);
                        return d&&compactDefinition(d.row)&&draftCoating.test(d.material)===(family==='coated');
                    }))contexts.push({family,id:table.id,number:table.number,title:'Studbolt definitions',section});
            }
        }
        const tableParents=new Map(tables.map(({table})=>[table.id,table.table.parentElement]));
        for(const m of matrices.standard.filter(t=>t.dialect===compactBoltDialect))
            m.definitionIds=contexts.filter(c=>c.dialect===compactBoltDialect&&c.section===m.section&&c.number<m.number&&
                tableParents.get(c.id)===tableParents.get(m.id)).map(c=>c.id);
        for(const m of matrices.valves.filter(x=>x.dialect===splitValveDialect))
            m.definitionIds=splitValveContexts.filter(c=>c.number<m.headerTable&&
                c.section===m.section&&tableParents.get(c.id)===tableParents.get(m.id)).map(c=>c.id);
        const valveDefinitionIds=new Set(matrices.valves.flatMap(m=>m.definitionIds??[]));
        contexts.push(...splitValveContexts.filter(c=>valveDefinitionIds.has(c.id)));
        for(const m of matrices.misc.filter(x=>x.dialect===splitMiscDialect))
            m.definitionIds=splitMiscContexts.filter(c=>c.number<m.headerTable&&
                c.section===m.section&&tableParents.get(c.id)===tableParents.get(m.id)).map(c=>c.id);
        const miscDefinitionIds=new Set(matrices.misc.flatMap(m=>m.definitionIds??[]));
        contexts.push(...splitMiscContexts.filter(c=>miscDefinitionIds.has(c.id)));
        for(const m of matrices.thermowell.filter(x=>x.compactCandidate)){
            const ids=compactThermowellContexts.filter(c=>c.number<m.titleTable&&c.section===m.section&&
                c.sizes.includes(m.size)&&tableParents.get(c.id)===tableParents.get(m.id)).map(c=>c.id);
            if(ids.length){m.dialect=compactThermowellDialect;m.definitionIds=ids;}
        }
        const compactDefinitionIds=new Set(matrices.thermowell.flatMap(m=>m.definitionIds??[]));
        contexts.push(...compactThermowellContexts.filter(c=>compactDefinitionIds.has(c.id)));
        const splitPipe=matrices.pipe.some(m=>m.dialect==='split-pipe/v1');
        const splitReducing=matrices.reducing.filter(standaloneReducing);
        if(splitPipe||splitReducing.length||matrices.valves.some(m=>m.dialect===splitValveDialect)){
            const parents=tableParents;
            // Discover unknown branch codes from the audited matrix heading, not from a code list.
            // Add only exact preceding definition tables within the same section and parent.
            for(const m of splitReducing.filter(v=>v.dialect===splitBranchDialect)){
                const audited=source.structure?.blocks?.some(b=>b.tableId===m.id&&b.kind==='branch-range'&&
                    b.componentHeaders?.length===m.components.length&&b.componentHeaders.every((code,i)=>code===m.components[i]));
                if(!audited)continue;
                for(const {table,rows} of tables){
                    if(table.number>=m.number||parents.get(table.id)!==parents.get(m.id)||
                        val(rows[0],0)!=='Reducing fittings'||rows[0].length!==1||
                        rows[1]?.length!==4||!rows[1].every(c=>c.text===''))continue;
                    // Definition tables discovered in the ordinary scope pass retain their true section.
                    const c=contexts.find(c=>c.id===table.id&&c.family==='reducing');
                    if(!c||c.section!==m.section)continue;
                    if(rows.slice(2).some(r=>splitComponentDefinition(r)&&m.components.includes(val(r,0))&&
                        !Object.hasOwn(splitReducingCodes,val(r,0)))&&!c.dialects.includes(splitBranchDialect))
                        c.dialects.push(splitBranchDialect);
                }
            }
            for(const m of splitReducing){
                m.definitionIds=contexts.filter(c=>c.dialects?.includes(m.dialect)&&c.number<m.number&&
                    c.section===m.section&&parents.get(c.id)===parents.get(m.id)).map(c=>c.id);
            }
            for(const schedule of standaloneSchedules)if(!schedules.some(s=>s.id===schedule.id)){
                const fittingMatrixIds=matrices.fittings.filter(m=>m.dialect==='split-fittings/v1'&&
                    schedule.section===m.section&&schedule.number<m.headerTable&&parents.get(schedule.id)===parents.get(m.id))
                    .map(m=>m.id);
                const reducingMatrixIds=splitReducing.filter(m=>m.definitionIds.length&&m.section===schedule.section&&
                    schedule.number<m.number&&parents.get(schedule.id)===parents.get(m.id)).map(m=>m.id);
                const valveMatrixIds=matrices.valves.filter(m=>m.dialect===splitValveDialect&&
                    schedule.section===m.section&&schedule.number<m.headerTable&&parents.get(schedule.id)===parents.get(m.id)).map(m=>m.id);
                schedules.push({...schedule,fittingMatrixIds,reducingMatrixIds,valveMatrixIds});
            }
        }
        for(let i=contexts.length-1;i>=0;i--)if(contexts[i].dialects?.length===0)contexts.splice(i,1);
        for(const family of ['coated','standard']){
            const counts=new Map();
            const key=m=>JSON.stringify([m.section,boltHeadingIdentity(m.mappingTitle??m.title)]);
            for(const m of matrices[family])if(!m.dialect&&boltHeadingMatch(m.mappingTitle??m.title)?.title)
                counts.set(key(m),(counts.get(key(m))??0)+1);
            matrices[family]=matrices[family].filter(m=>{
                if((counts.get(key(m))??0)<2)return true;
                const cells=(tables.find(t=>t.table.id===m.id)?.rows??[]).slice(m.start)
                    .filter(r=>val(r,5)&&val(r,5)!=='-').map(r=>[0,1,2,4,5].map(i=>val(r,i)));
                boltHeadingReviews.push({id:m.id,number:m.titleTable,bodyTable:m.number,raw:m.rawTitle??m.title,
                    family,candidates:[],count:cells.length,cells,reason:'More than one Word table maps to this heading. No table was merged.'});
                discoveryIssues.push({family,table:m.titleTable,reason:'Duplicate boltset heading; review the Word source tables.'});
                return false;
            });
        }
        const lapCandidates=discoverLap(tables);
        matrices.lap=[...new Map(lapCandidates.flatMap(g=>g.uses).map(u=>[u.id,{id:u.id,number:u.table,title:u.heading}])).values()];
        const discovery={tables:new Map(tables.map(t=>[t.table.id,t.rows])), matrices, contexts, schedules, discoveryIssues,boltHeadingReviews,lapCandidates};
        discovery.instrumentBolts=discoverInstrumentBolts(discovery);
        return discovery;
    }
    // The wide source workflow shares scoping rules without sharing family selections.
    function valveBundles(discovery){
        const contexts=discovery.contexts.filter(c=>c.family==='valves');
        return discovery.matrices.valves.map(matrix=>({matrix,definitions:contexts.filter(c=>
            c.section===matrix.section&&c.dialect===matrix.dialect&&
            (!matrix.definitionIds||matrix.definitionIds.includes(c.id)))}));
    }
    const sourceScopes=Object.freeze({pipe:'pipe',flanges:'flange',fittings:'fitting',reducing:'reducing'});
    const splitScheduleForFitting=(schedule,matrix)=>schedule.dialect==='split-pipe/v1'&&
        matrix.dialect==='split-fittings/v1'&&schedule.fittingMatrixIds.includes(matrix.id);
    const splitScheduleForReducing=(s,m)=>s.dialect==='split-pipe/v1'&&s.reducingMatrixIds.includes(m.id);
    const schedulesFor=(discovery,family)=>discovery.schedules.filter(s=>!s.dialect||
        family==='pipe'&&discovery.matrices.pipe.some(m=>m.dialect==='split-pipe/v1')||
        family==='fittings'&&discovery.matrices.fittings.some(m=>splitScheduleForFitting(s,m))||
        family==='reducing'&&discovery.matrices.reducing.some(m=>splitScheduleForReducing(s,m))||
        family==='valves'&&discovery.matrices.valves.some(m=>s.valveMatrixIds?.includes(m.id)));
    // Explicit 30-column profile uses the application's DN/NPS lookup without the legacy numeric fallback.
    // The existing config's underscore for DN 20 is not a size; this profile declares the correct literal.
    const npsByDn=Object.freeze({...XYCapsDefaults.dn_to_nps_map,20:'\u00be'});
    const canonicalNps=value=>String(value??'').replace(/[¼½¾]/g,v=>' '+v.normalize('NFKC')).replace(/⁄/g,'/')
        .trim().replace(/(\d)[ .-]+(\d+\/\d+)$/,'$1 $2').replace(/\s*\/\s*/g,'/');
    const rowKey=(family,short,run,branch,mesc)=>JSON.stringify(family==='reducing'?[short,+run,+branch,mesc]:[short,+run,mesc]);
    function miscSchedule(description){
        if(/^(?:ORIFICE FLANGE SET CL [0-9]+ RF|STRAINER Y-TYPE BW CL [0-9]+)$/.test(description))return true;
        if(/^(?:GASKET SPW CL [0-9]+(?:\/[0-9]+)?|GASKET CAMPROFILE LAT\. CL [0-9]+|METERRUN CL [0-9]+ (?:LJ|WN RF)\/ WN RF|PLUG HEX\. HEAD NPT|STRAINER Y-TYPE FL CL [0-9]+)$/.test(description))return false;
        return null;
    }
    // The ordinary Word matrix has a second, terse vocabulary. A known pair
    // answers schedule applicability only; it never translates the Word code,
    // description, MESC or material. Split layouts retain their own policies.
    const legacyWordSchedulePairs=Object.freeze({
        flanges:new Map([
            ['BLFL',['Blind flange',false]], ['SBNF',['Spectacle blind',false]],
            ['SPFL',['Spade acc. Shell dwg',false]], ['SPNF',['Spade',false]],
            ['SPRT',['Spacer ring acc. Shell dwg',false]], ['SRNF',['Spacer ring',false]],
            ['WNFL',['Welding neck flange',true]]
        ]),
        fittings:new Map([
            ['CAPB',['Cap bw',true]], ['E45B',['Elbow 45 deg LR bw',true]],
            ['E90B',['Elbow 90 deg LR bw',true]], ['TEEB',['Tee equal bw',true]]
        ]),
        reducing:new Map([
            ['BNLF',['Branch fitting flgd',true]], ['BN3P',['Branch fitting plain',true]],
            ['BROB',['Branch outlet bw',true]], ['BRSB',['Branch outlet bw',true]],
            ['CIWB',['Contour insert welded-in bw',true]], ['RECB',['Reducer concentric bw',true]],
            ['REEB',['Reducer eccentric bw',true]], ['TERB',['Tee reducing bw',true]]
        ]),
        misc:new Map([
            ['GKMA',['Gasket camprofile',false]], ['GKSW',['Gasket spiral wound',false]],
            ['MTRR',['Meterrun',false]], ['ORFS',['Orifice flange set',true]],
            ['SCYB',['Cast Strainer Y-type',true]], ['STYB',['Strainer Y-type',true]]
        ])
    });
    function legacyWordScheduleRule(family,description,dialect,short){
        const pair=dialect==null&&Object.hasOwn(legacyWordSchedulePairs,family)
            ?legacyWordSchedulePairs[family].get(short):null;
        return pair?.[0]===description?pair[1]:null;
    }
    // Match a standalone end-preparation term, not an incidental substring in a code.
    const hasButtWeld=description=>/\b(?:BW|BUTT[- ]WELD(?:ED)?)\b/i.test(description??'');
    const valvesNeedSchedule=discovery=>!!discovery?.matrices?.valves?.some(m=>
        (discovery.tables.get(m.id)??[]).slice(m.start??2).some(row=>hasButtWeld(val(row,0))));
    function scheduleRule(family,description,dialect,short){
        if(family==='valves'&&hasButtWeld(description))return true;
        const legacy=legacyWordScheduleRule(family,description,dialect,short);
        if(legacy!==null)return legacy;
        if(family==='misc'&&dialect===socketPlugDialect)return description===socketPlugDescription&&short==='BPAOW'?false:null;
        if(family==='misc')return dialect===splitMiscDialect?(splitMiscDescriptions[description]===short?false:null):miscSchedule(description);
        if(family==='pipe')return true;
        // Non-BW valves have no pipe-schedule fields; BW uses the exact class DN wall.
        if(family==='valves'||family==='thermowell')return false;
        if(family==='flanges'){
            // The split flange specification lists no wall-thickness/schedule field.
            // Its shared DN axis is not a reference to the Pipe schedule table.
            if(dialect==='split-flanges/v1')return splitFlangeDescriptions.has(description)?false:null;
            if(/^(?:WN|FLANGE SW)\s/.test(description))return true;
            if(/^(?:BLIND FLANGE|SPECTACLE BLIND|SPADE|SPACER RING)\s/.test(description))return false;
        }
        if(family==='fittings'){
            if(dialect==='split-fittings/v1')return splitFittingDescriptions.has(description)?true:null;
            if(/^(?:CAP|COUPLING|ELBOW|TEE EQUAL|UNION)\b.*\bBW$/.test(description))return true;
            if(/^(?:CAP|COUPLING|ELBOW|TEE EQUAL|UNION)\b.*\bSW$/.test(description))return false;
        }
        if(family==='reducing'){
            if(dialect===splitBranchDialect)return splitBranchCodes.has(short)&&
                (short==='BN3F'?description==='Branch fitting flgd':/^Branch (?:outlet bw|fitting thrd|fiti{1,2}ng plain|fitting plain)$/.test(description))?true:null;
            if(dialect===splitReducingDialect)return Object.values(splitReducingCodes).includes(description)?true:null;
            if(short==='CIAOB'&&description==='WELD-IN CON. INS. BW')return true;
            if(/^(?:BRANCH (?:FLGD|NIPPLE|OUTLET)|BOSSET|REDUCER|SWAGE)\b/.test(description)||
                /^TEE RED\..*\bBW$/.test(description))return true;
            if(/^(?:COUPLING|INSERT|TEE) RED\..*\bSW$/.test(description))return false;
        }
        return null;
    }
    // Legacy DN tables mix schedule designations (including integers)
    // with decimal metric wall thickness. Never convert 10, 10S, etc. as mm.
    const legacyMetricWallPattern=/^(0|[1-9]\d{0,3})\.(\d{1,6})$/;
    const legacyWallToken=value=>scheduleToken(value)||legacyMetricWallPattern.test(value);
    function legacyScheduleWall(value){
        const decimal=legacyMetricWallPattern.exec(value??'');
        if(!decimal)return {mm:value,inches:value,converted:false};
        const numerator=BigInt(decimal[1]+decimal[2])*10000n;
        const denominator=254n*10n**BigInt(decimal[2].length);
        const thousandths=(2n*numerator+denominator)/(2n*denominator);
        if(thousandths===0n)return null;
        const digits=thousandths.toString().padStart(4,'0');
        return {mm:value,inches:digits.slice(0,-3)+'.'+digits.slice(-3),converted:true};
    }
    const inchPrecisions=Object.freeze([0,1,2,3,4,5,6]);
    function corrosionDecision(source, inchesPlaces){
        if(inchesPlaces!==null&&!inchPrecisions.includes(inchesPlaces))
            throw Error('Select a corrosion-allowance precision from 0 to 6 decimal places.');
        const allowance=source.classAllowance?.status==='mapped'?source.classAllowance:null;
        if(!allowance)return {status:'unresolved',inchesPlaces};
        const outputInches=CapsClassProfile.inches(allowance.mm,inchesPlaces);
        return {status:outputInches===null?'precision-required':'resolved',sourceMm:allowance.mm,
            source:allowance.source,outputInches,inchesPlaces,
            rounding:inchesPlaces===null?'exact':'decimal half-up'};
    }
    function field(cells,index,rule,facts=[],basis='derived'){
        return {index,value:cells[index],rule,basis,sources:facts.filter(f=>f?.id)};
    }
    function commonFields(cells,identity,material,rating,corrosion){
        return [
            field(cells,0,'Word class ID',[identity.sources.classId],'source'),
            field(cells,1,'Word class description',[material],'source'),
            field(cells,2,'Word class corrosion allowance in mm',[corrosion.source]),
            field(cells,3,'Corrosion allowance converted to inches at the selected precision',[corrosion.source]),
            field(cells,4,'Numeric rating from the Word class rating',[rating.source]),
            field(cells,5,'Word class revision',[identity.sources.classRevision],'source'),
            ...(cells[11]==null?[]:[field(cells,11,'Component family export rule',[],'rule')])
        ];
    }

    // Explicit, source-bound catalogue review, not deduplication of assembly quantities.
    function lapCatalogueKey(g){
        const d=g.suggestedDn, uses=g.uses??[];
        if(uses.length<2||!g.definition||!g.mesc||g.sourceDn||g.ownedDns?.length!==0||
            g.headerDns?.length!==1||g.headerDns[0]!==d||!Object.hasOwn(npsByDn,d))return null;
        if(uses.some(u=>u.mesc!==g.mesc||u.dn||u.headerDn!==d||
            !u.headingFact?.id||!u.codeFact?.id||!u.descriptionFact?.id||!/^[1-9]\d*$/.test(u.quantity)))return null;
        if(new Set(uses.map(u=>u.codeFact.id)).size!==uses.length||
            new Set(uses.map(u=>u.headingFact.id)).size!==uses.length)return null;
        return JSON.stringify([g.mesc,g.definition.short,g.definition.mat,d,
            uses.map(u=>[u.table,u.row,u.column,u.quantity,u.codeFact.id,u.headingFact.id,u.descriptionFact.id])]);
    }
    // A connection heading is not evidence of flange DN. A manual catalogue review
    // binds the unique Word definition and every distinct physical use to an external reference.
    function lapReferenceKey(g){
        const uses=g.uses??[], defs=g.defs??[];
        if(uses.length<2||!g.definition||!g.mesc||g.sourceDn||g.ownedDns?.length!==0||
            !defs.length||defs.some(x=>x.short!==g.definition.short||x.mat!==g.definition.mat||!x.shortFact?.id||!x.materialFact?.id)||
            uses.some(u=>u.mesc!==g.mesc||u.dn||!u.headingFact?.id||!u.codeFact?.id||!u.descriptionFact?.id||
                !/^[1-9]\d*$/.test(u.quantity)))return null;
        if(new Set(uses.map(u=>u.codeFact.id)).size!==uses.length||
            new Set(uses.map(u=>JSON.stringify([u.table,u.row,u.column]))).size!==uses.length)return null;
        return JSON.stringify(['lap-reference/v1',g.mesc,g.definition.short,g.definition.mat,
            defs.map(x=>[x.table,x.row,x.shortFact.id,x.materialFact.id]),
            uses.map(u=>[u.table,u.row,u.column,u.quantity,u.headerDn,u.heading,u.codeFact.id,u.headingFact.id,u.descriptionFact.id])]);
    }
    function lapReferenceChoice(g,choice,source){
        const key=lapReferenceKey(g);
        return !!key&&choice?.mode==='input'&&choice.catalogueKey===key&&
            Object.hasOwn(npsByDn,choice.dn)&&!!normalize(choice.reference)&&normalize(choice.reference).length<=240&&
            (!source||(!!source.revision&&!!source.htmlSha256&&choice.wordSha===source.revision&&choice.htmlSha===source.htmlSha256));
    }
    function mapLap(source,discovery,selection,inchesPlaces,policy) {
        const identity=source.classIdentity;
        if(!identity)throw Error('Word does not identify one piping class and revision.');
        const mat=cell(discovery.tables.get(identity.tableId)?.[0],0);
        const classMaterial=normalize(mat?.heading);
        const rating=source.classRating?.status==='mapped'?source.classRating:null;
        const corrosion=corrosionDecision(source,inchesPlaces);
        const revision=normalize(selection.lapRevision)||identity.classRevision;
        if(!/^[A-Za-z0-9][A-Za-z0-9.-]{0,19}$/.test(revision))throw Error('Enter a valid export revision.');
        const issues=[],accepted=[],waitingForClass=[],excluded=[];
        const missing=[!classMaterial?'class material':'',!rating?'class rating':'',
            corrosion.status!=='resolved'?'corrosion allowance or inch precision':''].filter(Boolean);
        if(missing.length)issues.push({scope:'class',reason:'Resolve '+missing.join(', ')+' before export.'});
        for(const g of discovery.lapCandidates){
            const use=g.uses[0],at={table:use.table,row:use.row,column:use.column};
            const input=Object.hasOwn(selection.lapInputs??{},g.key)?selection.lapInputs[g.key]:null;
            const sources=g.uses.flatMap(u=>[u.descriptionFact,u.codeFact]).filter(f=>f?.id);
            const problem=reason=>issues.push({...at,reason,source:use.descriptionFact,notExported:sources});
            if(!g.mesc){problem('No full numeric MESC in Word. Row remains available for review.');continue;}
            if(!g.definition){problem('No unique Word short name and material for this flange.');continue;}
            const size=normalize(input?.dn);
            const confirmed=input?.mode==='header'&&size===g.suggestedDn&&!g.sourceDn&&g.ownedDns.length===0&&g.headerDns.length===1;
            const boundReference=lapReferenceChoice(g,input,source);
            const manual=input?.mode==='input'&&!!normalize(input.reference)&&normalize(input.reference).length<=240&&
                (g.uses.length===1||boundReference);
            const d=g.sourceDn??((confirmed||manual)?size:null);
            if(!d||!dn(d)||!Object.hasOwn(npsByDn,d)){problem('Confirm flange DN from the header or enter a supported DN with a source reference.');continue;}
            const x=g.definition, key=rowKey('lap',x.short,d,null,g.mesc);
            if(missing.length){waitingForClass.push({at,key,source:use.codeFact});continue;}
            const out=Array(30).fill(null);
            const values={0:identity.classId,1:classMaterial,2:Number(corrosion.sourceMm),3:corrosion.outputInches,
                4:rating.rating,5:revision,6:x.short,9:use.name,11:policy.includeGroup?families.lap.group:null,
                12:Number(d),13:npsByDn[d],26:g.mesc,28:x.mat};
            for(const [index,value] of Object.entries(values))out[index]=value;
            const sizeFacts=g.sourceDn||confirmed?g.dnFacts:[];
            const sizeRule=g.sourceDn?'Flange DN explicitly stated in Word':confirmed?'User confirmed instrument connection DN from Word heading':
                'User confirmed flange DN | Reference: '+normalize(input.reference);
            const fields=commonFields(out,identity,mat?.headingFact,rating,corrosion)
                .filter(f=>f.index!==5&&out[f.index]!=null);
            fields.push(field(out,5,revision===identity.classRevision?'Word class revision':'User-entered export revision',
                    [identity.sources.classRevision],revision===identity.classRevision?'source':'input'),
                field(out,6,'Word flange short name',g.defs.map(v=>v.shortFact),'source'),
                field(out,9,'Word assembly component description',g.uses.map(u=>u.descriptionFact),'source'),
                field(out,12,sizeRule,sizeFacts,g.sourceDn?'source':'input'),
                field(out,13,'DN/NPS lookup',sizeFacts),
                field(out,26,'Full MESC in Word',g.uses.map(u=>u.codeFact),'source'),
                field(out,28,'Word flange material',g.defs.map(v=>v.materialFact),'source'));
            accepted.push({key,cells:out,at,fields,context:{table:x.table,row:x.row},
                direct:[...sources,...g.defs.flatMap(v=>[v.shortFact,v.materialFact])].filter(f=>f?.id),
                derived:{lapEvidence:g.uses,flangeDn:{value:d,mode:g.sourceDn?'word':input.mode,reference:input?.reference??null},
                    ...(boundReference?{lapReferenceKey:input.catalogueKey}:{}),wordRevision:identity.classRevision}});
        }
        return {family:'lap',columns,accepted,issues,excluded,waitingForClass,corrosion,revision,
            classId:identity.classId,wordSha:source.revision,htmlSha:source.htmlSha256,selection:{...selection,inchesPlaces},profile:policyVersion,exportPolicy:policy};
    }

    // MESC-first and the established mapper share the same lexical rule.
    function wideMesc(stemRaw,suffix,dialect){
        const stem=dialect&&/^\d{6} \d$/.test(stemRaw)?stemRaw.replace(' ',''):stemRaw;
        const split=dialect===splitValveDialect||dialect===splitMiscDialect||dialect===socketPlugDialect;
        const ok=split?/^\d{6}$/.test(stemRaw)&&/^\d{4}$/.test(suffix):
            /^\d{1,9}$/.test(stem)&&/^\d+$/.test(suffix)&&stem.length+suffix.length===10;
        return ok?stem+suffix:null;
    }

    // Separate opt-in path: a lexical candidate never changes the numeric mapper's default.
    function valveAlphaKey(evidence,stem,suffix,dn){
        if(!/^[A-Z0-9]{6}$/.test(stem)||!/^[A-Z0-9]{4}$/.test(suffix)||!/[A-Z]/.test(stem+suffix)||
            !Object.hasOwn(npsByDn,dn))return null;
        const facts=[evidence.stem,evidence.mesc,evidence.size];
        const values=[stem,suffix,String(dn)];
        if(facts.some((f,i)=>!f?.id||String(f.raw).trim()!==values[i]))return null;
        return JSON.stringify([...facts.map(f=>f.id),stem+' '+suffix,String(dn)]);
    }
    function qualifiedValveAlphaKeys(discovery,selection){
        // Count across the entire source; filtering a bundle/DN must not hide a collision.
        const full=mescBasis(discovery,'valves',{matrixIds:discovery.matrices.valves.map(v=>v.id)});
        const counts=new Map();
        // The receiving identity is the exact two source fragments concatenated,
        // not a whitespace-decorated display label. Count before scoped filtering.
        for(const row of full.rows)if(row.valveAlphaKey)counts.set(row.alphaCapsCode,(counts.get(row.alphaCapsCode)??0)+1);
        const eligible=full.rows.filter(row=>row.valveAlphaKey&&counts.get(row.alphaCapsCode)===1);
        const wanted=new Set(Array.isArray(selection.valveAlphaApprovals)?selection.valveAlphaApprovals:[]);
        return new Set(eligible.filter(row=>wanted.has(row.valveAlphaKey)).map(row=>row.valveAlphaKey));
    }
    function valveAlphaReview(source,discovery,selection,inchesPlaces,settings){
        const base=mescBasis(discovery,'valves',selection).rows.filter(x=>x.valveAlphaKey);
        if(!base.length)return [];
        const proposed={...selection,valveAlphaApprovals:base.map(r=>r.valveAlphaKey)};
        const eligible=qualifiedValveAlphaKeys(discovery,proposed);
        const checked=mescFirst(source,discovery,'valves',proposed,inchesPlaces,settings);
        const matched=new Map(checked.rows.filter(r=>r.valveAlphaKey).map(r=>[r.valveAlphaKey,r]));
        return base.map(r=>!eligible.has(r.valveAlphaKey)?{...r,reason:'Identifier repeats in the Word source; check the duplicate before export.'}:
            matched.get(r.valveAlphaKey)??r);
    }
    const mescFirstFamilies=Object.freeze(['pipe','flanges','fittings','valves','misc','reducing','coated','standard','thermowell','lap']);
    const physicalMescKey=at=>JSON.stringify([at?.section??null,at?.table,at?.row,at?.column,at?.dn,at?.branchDn??null]);
    const rangePositionKey=at=>physicalMescKey({...at,dn:null,branchDn:null});
    // Enumerate the Word MESC position and size before reading any definition.
    function specialMescBasis(discovery,family,selection,source){
        const rows=[],notes=[];
        if(isBoltFamily(family)){
            const seen=new Map();
            for(const group of ['standard','coated'])for(const m of discovery.matrices[group]){
                const grid=discovery.tables.get(m.id)??[];
                for(const [i,row] of grid.slice(m.start).entries())if(validBoltRow(row)&&boltInch(val(row,2))){
                    const code=val(row,5),items=seen.get(code)??[];
                    items.push({family:group,diameter:boltInch(val(row,2)),mm:val(row,4),location:'table '+m.number+' row '+(m.start+i+1),title:m.title});seen.set(code,items);
                }
            }
            for(const [mesc,items] of seen)if(items.some(x=>x.family===family)&&new Set(items.map(x=>x.diameter+'|'+x.mm)).size>1)
                notes.push('WARNING: MESC '+mesc+' has conflicting Word bolt dimensions: '+items.map(x=>x.title+' ('+x.location+'): '+x.diameter+' in × '+x.mm+' mm').join('; ')+'. Source values retained; resolve before accepting catalogue identity.');
        }
        const add=(mesc,at,evidence,description,shape,reason=null)=>{
            if(!mesc||mesc==='-')return;
            if(!reason&&!/^\d{10}$/.test(mesc))reason='The numeric CAPS layout requires an exact ten-digit MESC.';
            if(!reason&&Object.values(evidence).some(f=>!f?.id))reason='The Word MESC, size or assembly title is missing exact source evidence.';
            rows.push({mesc:/^\d{10}$/.test(mesc)?mesc:null,wordCode:mesc,at,evidence,description,...shape,
                status:reason?'held':'candidate',reason});
        };
        for(const m of discovery.matrices[family].filter(x=>inScope(family,x.section)&&selection.matrixIds.includes(x.id))){
            const grid=discovery.tables.get(m.id);
            if(!grid){notes.push('Word table '+m.number+' is not available.');continue;}
            if(isBoltFamily(family)&&m.kind==='bolt'){
                for(const [i,row] of grid.slice(m.start).entries()){
                    const mesc=val(row,5), pipe=val(row,0), pipeDn=dn(pipe)?+pipe:null;
                    const at={table:m.number,row:m.start+i+1,column:6,section:m.section,dn:pipeDn};
                    const evidence={mesc:cell(row,5)?.fact??null,size:cell(row,0)?.fact??null,title:m.titleFact??null};
                    add(mesc,at,evidence,m.title,{kind:'bolt',variant:m.title,nps:npsByDn[pipe]??null,
                        count:val(row,1),boltDiameter:val(row,2),lengthMm:val(row,4)},
                        !validBoltRow(row)||!Object.hasOwn(npsByDn,pipe)?'The Word bolt row has an unsupported size or incomplete dimensions.':null);
                }
                continue;
            }
            if(family==='thermowell'&&m.kind==='thermowell'){
                for(const [i,row] of grid.slice(m.start).entries()){
                    const length=val(row,0),mesc=val(row,1),d=+m.size;
                    const at={table:m.number,row:m.start+i+1,column:2,section:m.section,dn:Number.isSafeInteger(d)&&d>0?d:null};
                    const evidence={mesc:cell(row,1)?.fact??null,size:m.titleFact??null,length:cell(row,0)?.fact??null};
                    const valid=row.length===2&&dn(length)&&Object.hasOwn(npsByDn,d)&&
                        (m.length==null||Number(m.length)===Number(length));
                    add(mesc,at,evidence,m.title,{kind:'thermowell',variant:m.title,nps:npsByDn[d]??null,lengthMm:dn(length)?+length:null},
                        valid?null:'Word thermowell length or nominal size conflicts with the source header.');
                }
                continue;
            }
            if(family!=='reducing'||!['pair','range'].includes(m.kind))continue;
            const start=m.start??2,pair=m.kind==='pair';
            const scope=selection.reducingScope?.[m.id];
            if(scope&&(!Number.isInteger(scope.first)||!Number.isInteger(scope.last)||scope.first<start+1||
                scope.first>scope.last||scope.last>grid.length||[scope.run,scope.branch].some(d=>d!=null&&(typeof d!=='string'||!dn(d))))){
                notes.push('Word table '+m.number+' has an invalid saved run/branch scope.');continue;
            }
            for(const [i,row] of grid.slice(start).entries()){
                const rowNumber=start+i+1,loCol=pair?m.run:m.min,hiCol=pair?m.run:m.max;
                if(scope&&(rowNumber<scope.first||rowNumber>scope.last))continue;
                if(row.length!==m.first+m.components.length){
                    notes.push('Word table '+m.number+' row '+rowNumber+' does not match its reducing header width.');continue;
                }
                const lo=val(row,loCol),hi=val(row,hiCol),branch=val(row,m.branch),separator=val(row,pair?1:2);
                const sizes=[lo,hi,branch].every(dn),range=sizes&&lo!==hi;
                if(scope&&((scope.branch!=null&&branch!==scope.branch)||(scope.run!=null&&sizes&&(+scope.run<+lo||+scope.run>+hi))))continue;
                const valid=sizes&&+lo<=+hi&&+branch<+lo&&
                    (pair?/^[x×]$/i.test(separator):m.dialect===splitBranchDialect?/^[-\u2011]$/.test(separator):separator==='-');
                const reason=!valid?'Invalid Word run/branch size or separator.':range?
                    'Run range stays unexpanded here. Review it in the existing range-expansion workflow.':
                    ![lo,branch].every(d=>Object.hasOwn(npsByDn,d))?'No supported CAPS size for this run/branch pair.':null;
                for(const [j,component] of m.components.entries()){
                    const col=m.first+j,mesc=val(row,col);
                    const at={table:m.number,row:rowNumber,column:col+1,section:m.section,dn:sizes&&!range?+lo:null,branchDn:sizes?+branch:null};
                    const evidence={mesc:cell(row,col)?.fact??null,size:cell(row,loCol)?.fact??null,branch:cell(row,m.branch)?.fact??null,
                        ...(range?{max:cell(row,hiCol)?.fact??null}:{})};
                    add(mesc,at,evidence,component,{kind:'reducing',component,nps:sizes&&!range?npsByDn[lo]??null:null,
                        branchNps:sizes?npsByDn[branch]??null:null,runRange:range?[+lo,+hi]:null,
                        ...(valid&&range?{rangePending:true}:{})},reason);
                }
            }
        }
        if(family==='lap')for(const g of discovery.lapCandidates??[]){
            const choice=selection.lapInputs?.[g.key], key=lapCatalogueKey(g);
            const grouped=!!key&&choice?.catalogueKey===key&&choice.mode==='header'&&choice.dn===g.suggestedDn;
            const manualGroup=lapReferenceChoice(g,choice,source);
            if(grouped||manualGroup){
                const u=g.uses[0], d=choice.dn;
                const lapUses=g.uses.map(v=>({at:{table:v.table,row:v.row,column:v.column},quantity:v.quantity,heading:v.heading,
                    mesc:v.codeFact,size:v.headingFact,description:v.descriptionFact}));
                add(g.mesc,{...lapUses[0].at,dn:+d},{mesc:u.codeFact,size:u.headingFact},g.name,
                    {kind:'lap',variant:u.heading,sizeMode:manualGroup?'confirmed-reference':'confirmed-word-heading',nps:npsByDn[d],lapUses,
                        ...(manualGroup?{lapReferenceKey:choice.catalogueKey,lapReference:normalize(choice.reference)}:{})});
                continue;
            }
            for(const u of g.uses??[]){
            const own=dn(u.dn)?u.dn:null, heading=dn(u.headerDn)?u.headerDn:null;
            const confirmed=!own&&choice?.mode==='header'&&choice.dn===heading&&g.suggestedDn===heading&&!g.sourceDn;
            const d=own??(confirmed?heading:null), suggestion=d?null:heading;
            const at={table:u.table,row:u.row,column:u.column,dn:d?+d:null};
            const evidence={mesc:u.codeFact??null,size:own?u.dnFact??null:u.headingFact??null};
            const problem=g.uses.length!==1?'Multiple Word uses share this lap-joint mapping; review them separately.':
                !d?'No explicit flange DN on this Word assembly row and no confirmed Word heading size.':
                !Object.hasOwn(npsByDn,d)?'Word flange DN is not supported by CAPS.':null;
            add(g.mesc??u.code,at,evidence,u.name,{kind:'lap',variant:u.heading,requestedDn:suggestion,
                sizeMode:own?'word':confirmed?'confirmed-word-heading':null,nps:d?npsByDn[d]??null:null},problem);
            }
        }
        if(family==='standard')for(const g of discovery.instrumentBolts??[]){
            const catalogue=selection.instrumentCatalogue?.[g.key];
            const uses=catalogue?.confirmed?g.uses.slice(0,1):g.uses;
            for(const u of uses){
            const choice=selection.instrumentInputs?.[g.key];
            const d=dn(g.dn)?g.dn:null;
            const reason=catalogue?.error??(!catalogue?.confirmed&&(g.uses.length!==1||u.ambiguous)?'Multiple or ambiguous instrument assembly uses; review them separately.':
                !d||!Object.hasOwn(npsByDn,d)?'The instrument heading DN is not supported by CAPS.':
                !catalogue?.confirmed&&!choice?.confirmed?'Confirm the instrument assembly dimensions and material in Standard Boltsets.':
                (catalogue??choice)?.dn!==d?'The confirmed pipe DN differs from this Word assembly heading.':null);
            add(g.mesc,{table:u.table,row:u.row,column:3,dn:d?+d:null},
                {mesc:u.codeFact??null,size:u.headingFact??null,count:u.countFact??null},u.heading,
                {kind:'instrument-bolt',variant:catalogue?.confirmed?instrumentTitle:u.heading,nps:d?npsByDn[d]??null:null,count:u.count,
                    ...(catalogue?.confirmed?{instrumentUses:g.uses,catalogueSource:{reference:catalogue.reference,record:catalogue.masterRecord,key:catalogue.masterKey}}:{})},reason);
            }
        }
        return {supported:true,rows,notes};
    }

    const referencePairColumns=Object.freeze(['Bolt length (mm)','Bolt length (in)']);
    function parseNominalReferencePairs(csv) {
        const {header,records}=readMasterCsv(csv,referencePairColumns);
        const pairs=Object.create(null);
        for(const [i,row] of records.entries()){
            const [mm,inch]=referencePairColumns.map(h=>row[header.indexOf(h)]?.trim());
            const value=explicitInches(inch);
            if(row.length!==2||!dn(mm??'')||!value||Object.hasOwn(pairs,mm))
                throw Error('Reference CSV record '+(i+2)+': use a unique metric length and a valid nominal inch value.');
            pairs[mm]=value;
        }
        return pairs;
    }
    const draftSpecs=Object.freeze({
        nominal:{columns:nominalMasterColumns,parse:parseNominalMaster},
        variant:{columns:variantMasterColumns,parse:parseVariantMaster},
        instrument:{columns:instrumentMasterColumns,parse:parseInstrumentMaster}
    });
    const draftCoating=/\b(?:coated|zn[- ]ni|plated|electro\s*pl|galvani[sz]ed|ptfe)\b/i;
    // Exact owner workbook evidence, never an admission decision. No nearest-match or class-specific fallback.
    function instrumentWorkbookPrefill(source,discovery,g,definitions,refs,prior){
        const db=refs.boltWorkbook,mm=g.suggestion?.mm;
        if(db?.schema!=='caps-bolt-mappings/v1'||!Array.isArray(db.materialMappings)||prior||!definitions.length||!g.count||!g.suggestion||g.conflicts||!g.uses.length||
            g.uses.some(u=>u.ambiguous||u.count!==g.count||!u.headingFact?.id||!u.countFact?.id||!u.codeFact?.id)||
            !g.matches?.length||g.matches.some(m=>!m.diameterFact?.id||!m.mmFact?.id||!m.mescFact?.id))return null;
        const material=normalize(discovery.tables.get(source.classIdentity?.tableId)?.[0]?.[0]?.heading);
        if(!material)return null;
        // Resolve the exact database short name against logical Word material, including
        // column-D continuation evidence: a coated definition must never stand in for standard.
        const candidates=db.materialMappings.filter(r=>normalize(r.classMaterial)===material&&
            boltHeadingIdentity(r.title)===boltHeadingIdentity(instrumentTitle)&&definitions.some(d=>d.short===r.wordCode));
        if(!candidates.length||candidates.some(r=>!boltCode(r.variantCode)||!Number.isInteger(r.sourceRow)||r.sourceRow<1)||
            new Set(candidates.map(r=>JSON.stringify([r.wordCode,r.variantCode]))).size!==1)return null;
        const matching=definitions.filter(d=>d.short===candidates[0].wordCode);
        if(matching.length!==1)return null;
        const definition=matching[0],context=discovery.contexts.find(t=>t.number===definition.table&&t.family==='standard');
        const logical=context&&boltDefinitionView(source,context,discovery.tables.get(context.id),definition.row-1);
        if(!logical||draftCoating.test(logical.material)||normalize(logical.material)!==normalize(definition.mat))return null;
        const inch=explicitInches(db.nominalInches?.[mm]),nominalRow=db.nominalSourceRows?.[mm];
        if(!inch||!Number.isInteger(nominalRow)||nominalRow<1||
            refs.pairs?.[mm]&&explicitInches(refs.pairs[mm])!==inch)return null;
        const variant=candidates[0].variantCode,wordRows=candidates.map(r=>r.sourceRow).join(', ');
        const loc=g.uses.map(u=>'T'+u.table+' R'+u.row).join(' / ');
        const dims=g.matches.map(m=>'T'+m.table+' R'+m.row).join(', ');
        const reference='DB bolt master: short names bolts row '+wordRows+
            '; boltlength mm vs in row '+nominalRow+'; Word '+loc+'; dimensions '+dims+
            '; definition T'+definition.table+' R'+definition.row;
        if(reference.length>200)return null;
        return {variant,inch,reference,definition};
    }
    function buildMasterDraft(kind,source,discovery,selections,refs={}) {
        if(!Object.hasOwn(draftSpecs,kind))throw Error('Unsupported lookup type.');
        const identity=source.classIdentity,{classId,classRevision:revision}=identity??{};
        if(!classId||!revision)return {rows:[],held:0};
        const results=[], id={class_number:String(classId),revision};
        const pick=(key)=>Object.hasOwn(refs.entries??{},key)?refs.entries[key]:null;
        const clip=s=>String(s).slice(0,235);
        const evidence=(at)=>'Word table '+at.table+', row '+at.row;
        const nominal=(mm,exact)=>{
            const pair=refs.pairs?.[mm];
            if(pair&&exact&&pair!==exact.value)return ['', 'Conflict: imported references disagree'];
            return exact?[exact.value,'Reference: '+exact.reference]:pair?[pair,'Reference pairs: '+normalize(refs.pairLabel||'nominal inch table')]:['',''];
        };
        let held=0;
        for(const family of ['standard','coated']){
            const sel=selections[family];if(!sel)continue;
            if(kind==='instrument'){
                if(family==='coated')continue;
                const defs=instrumentDefinitions(discovery,sel);
                for(const g of discovery.instrumentBolts??[]){
                    const usable=g.uses.length>0&&
                        !g.uses.some(u=>!u.headingFact?.id||!u.codeFact?.id)
                        && new Set(g.uses.map(u=>normalize(u.heading))).size===g.uses.length;
                    if(!usable||!g.dn||!g.mesc){held++;continue;}
                    const prior=pick(instrumentMasterKey(classId,revision,family,g.dn,g.mesc));
                    const prefill=instrumentWorkbookPrefill(source,discovery,g,defs,refs,prior);
                    const def=prefill?.definition??(defs.length===1?defs[0]:null);
                    const match=prior&&def&&prior.wordCode===def.short&&normalize(prior.material)===normalize(def.mat)
                        &&(!g.count||prior.count===g.count)&&(!g.suggestion||
                            prior.diameter===g.suggestion.diameter&&prior.mm===g.suggestion.mm)
                        &&prior.assemblies.map(normalize).sort().join('|')===g.uses.map(u=>normalize(u.heading)).sort().join('|')?prior:null;
                    const [inch,authority]=prefill?[prefill.inch,'Exact Word and DB bolt master — confirmation required']:
                        nominal(g.suggestion?.mm??match?.mm,match);
                    const loc=g.uses.map(evidence).join(' / ');
                    results.push({key:instrumentMasterKey(classId,revision,family,g.dn,g.mesc),loc,label:g.uses.map(u=>u.heading).join(' / '),
                        ...(prefill?{exactInstrumentPrefill:true}:{}),
                        wordDefinitions:defs.map(d=>({code:d.short,material:d.mat})),
                        editable:['caps_variant_code','nominal_length_in','source_reference','disposition',
                            ...(def?[]:['word_studbolt_code']),...(g.count?[]:['bolt_count']),
                            ...(g.suggestion?[]:['bolt_diameter_in','bolt_length_mm'])],
                        domains:{disposition:['reference-only','approved']},authority:authority||'Needs CAPS reference',
                        values:{...id,family,pipe_dn:g.dn,mesc:g.mesc,word_studbolt_code:def?.short??'',caps_variant_code:match?.variantCode??prefill?.variant??'',
                            bolt_count:g.count??match?.count??'',bolt_diameter_in:g.suggestion?.diameter??match?.diameter??'',
                            bolt_length_mm:g.suggestion?.mm??match?.mm??'',nominal_length_in:inch,
                            material_description:def?.mat??'',disposition:'reference-only',source_assemblies:g.uses.map(u=>normalize(u.heading)).join('|'),
                            source_reference:prefill?.reference??clip(authority?authority+'; '+loc:loc+'; confirm reference for missing CAPS values')}});
                }
                continue;
            }
            const matrices=discovery.matrices[family].filter(m=>m.kind==='bolt'&&(kind==='nominal'||!m.dialect)&&
                inScope(family,m.section)&&sel.matrixIds.includes(m.id)&&m.titleFact?.id);
            if(kind==='variant'){
                for(const m of [...matrices].sort((a,b)=>boltHeadingOrder(a.mappingTitle??a.title)-boltHeadingOrder(b.mappingTitle??b.title))){
                    const loc='Word assembly table '+m.number;
                    const defs=[...new Map(discovery.contexts.filter(t=>t.family===family&&t.section===m.section&&sel.contextIds.includes(t.id)).map(t=>[t.id,t])).values()]
                        .flatMap(t=>(discovery.tables.get(t.id)??[]).flatMap((physical,i,grid)=>{
                            const view=boltDefinitionView(source,t,grid,i);if(!view)return [];
                            const {row,material}=view,code=val(row,0);
                            return row.length===4&&boltCode(code)&&/^Studbolt with nuts$/i.test(val(row,1))&&val(row,2)==='-'&&
                                material&&cell(row,0)?.fact?.id&&cell(row,3)?.fact?.id&&draftCoating.test(material)===(family==='coated')?
                                [{code,material,loc:'definition table '+t.number+', row '+(i+1)}]:[];
                        }));
                    const unique=defs.filter(d=>defs.filter(e=>e.code===d.code).length===1);
                    const def=unique.length===1?unique[0]:null;
                    const mappingTitle=m.mappingTitle??m.title;
                    const key=variantMasterKey(classId,revision,family,mappingTitle),prior=pick(key);
                    const match=prior&&unique.some(d=>d.code===prior.wordCode)?prior:null;
                    results.push({key,loc,label:m.title,mappingLabel:mappingTitle,wordDefinitions:unique,matrixId:m.id,rawTitle:m.rawTitle??m.title,
                        titleTable:m.titleTable,matchedHeading:m.matchedHeading,previewRows:(discovery.tables.get(m.id)??[]).slice(m.start)
                            .filter(r=>val(r,5)&&val(r,5)!=='-').map(r=>[0,1,2,4,5].map(i=>val(r,i))),
                        editable:['caps_variant_code','source_reference',...(def?[]:['word_studbolt_code'])],
                        authority:match?'Reference: '+match.reference:(refs.notes?.[key]??'Needs CAPS variant reference'),
                        values:{...id,family,assembly_title:mappingTitle,word_studbolt_code:def?.code??match?.wordCode??'',
                            caps_variant_code:match?.variantCode??'',source_reference:clip(match?match.reference:
                                loc+(def?'; '+def.loc:'')+'; confirm CAPS variant reference')}});
                }
                continue;
            }
            const allowed=new Set(matrices.map(m=>m.number));
            for(const row of specialMescBasis(discovery,family,sel).rows){
                if(row.kind!=='bolt'||!allowed.has(row.at.table))continue;
                if(row.status!=='candidate'){held++;continue;}
                const m=String(row.lengthMm),pipe=String(row.at.dn),diameter=boltInch(row.boltDiameter);
                if(!diameter){held++;continue;}
                const key=nominalMasterKey(classId,revision,family,row.description,pipe,row.mesc),prior=pick(key);
                const compatible=prior?.count===row.count&&prior.diameter===diameter&&prior.mm===m?prior:null;
                const [inch,authority]=nominal(m,compatible);
                const loc=evidence(row.at);
                results.push({key,loc,label:row.description,editable:['nominal_length_in','source_reference'],
                    authority:authority||refs.notes?.[key]||'Needs nominal reference',
                    values:{...id,family,assembly_title:row.description,pipe_dn:pipe,mesc:row.mesc,bolt_count:row.count,
                        bolt_diameter_in:diameter,bolt_length_mm:m,nominal_length_in:inch,
                        source_reference:clip(authority?authority+'; '+loc:loc+'; confirm nominal reference')}});
            }
        }
        const counts=new Map();
        for(const r of results)counts.set(r.key,(counts.get(r.key)??0)+1);
        return {rows:results.filter(r=>counts.get(r.key)===1),held:held+results.filter(r=>counts.get(r.key)!==1).length};
    }
    function compileMasterDraft(kind,draftRows){
        if(!Object.hasOwn(draftSpecs,kind))throw Error('Unsupported lookup type.');
        const spec=draftSpecs[kind];
        const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
        let omitted=0;const staged=[];
        for(const row of draftRows){
            const v=row.values;
            if(!spec.columns.every(c=>c==='source_assemblies'||normalize(String(v[c]??'')))||
                v.source_reference.includes('; confirm ')||
                row.authority.startsWith('Conflict:')&&!row.edited){
                omitted++;continue;
            }
            if(row.wordDefinitions&&!row.wordDefinitions.some(d=>d.code===v.word_studbolt_code)){
                omitted++;continue;
            }
            staged.push(spec.columns.map(c=>quote(v[c])).join(','));
        }
        if(!staged.length)return {csv:null,entries:null,omitted};
        const csv=spec.columns.join(',')+'\n'+staged.join('\n')+'\n';
        return {csv,entries:spec.parse(csv),omitted};
    }
    // Merge exactly reviewed identities, keeping unrelated records and quarantined legacy input.
    function mergeReviewedMaster(kind,saved,reviewedCsv){
        if(!Object.hasOwn(draftSpecs,kind))throw Error('Unsupported lookup type.');
        const spec=draftSpecs[kind],rows=new Map();
        function collect(csv,options){
            const parsed=spec.parse(csv,options);
            const {header,records}=readMasterCsv(csv,spec.columns);
            const indexes=spec.columns.map(c=>header.indexOf(c));
            for(const [key,entry] of Object.entries(parsed))
                rows.set(key,indexes.map(i=>records[entry.rowNumber-2][i]));
        }
        let legacyBackup;
        if(saved!==null){
            if(saved.trimStart().startsWith('{')){
                const stored=JSON.parse(saved);
                if(stored.schema!=='caps-approved-master/v2'||typeof stored.csv!=='string')
                    throw Error('Unrecognized saved lookup; nothing was replaced.');
                collect(stored.csv);
                legacyBackup=stored.legacyBackup;
            }else{
                collect(saved,{restoreLegacy:true});
                legacyBackup=saved;
            }
        }
        collect(reviewedCsv);
        const quote=x=>'"'+x.replace(/"/g,'""')+'"';
        const csv=spec.columns.join(',')+'\n'+[...rows.values()].map(row=>row.map(quote).join(',')).join('\n')+'\n';
        // Check cross-record duplicates and scope rules before any browser write.
        return {entries:spec.parse(csv),stored:{schema:'caps-approved-master/v2',csv,...(legacyBackup===undefined?{}:{legacyBackup})}};
    }
    function mescUseKey(row){
        if(row.kind==='bolt')return boltKey(row.family,row.variant,row.at.dn,row.mesc);
        if(row.kind==='reducing')return JSON.stringify([row.component,row.at.dn,row.at.branchDn,row.mesc]);
        if(row.kind==='thermowell')return JSON.stringify([row.mesc,row.at.dn,row.lengthMm]);
        if(row.kind==='instrument-bolt'||row.kind==='lap')return JSON.stringify([row.kind,row.variant,row.at.dn,row.mesc]);
        return JSON.stringify([row.mesc,row.at.dn]);
    }
    const fieldHas=(row,index,fact)=>!!fact?.id&&row.fields?.find(f=>f.index===index)?.sources?.some(s=>s.id===fact.id);
    function sameMescSeed(result,row,family){
        if(String(result.cells[26])!==row.mesc)return false;
        if(row.kind==='instrument-bolt')return result.derived?.instrument===true&&
            result.derived.assemblyUses?.length===(row.instrumentUses?.length??1)&&
            (!row.instrumentUses||row.instrumentUses.every(u=>fieldHas(result,26,u.codeFact)&&
                fieldHas(result,20,u.headingFact)&&fieldHas(result,25,u.countFact)))&&Number(result.cells[20])===row.at.dn&&
            Number(result.cells[25])===Number(row.count)&&fieldHas(result,26,row.evidence.mesc)&&
            fieldHas(result,20,row.evidence.size)&&fieldHas(result,25,row.evidence.count);
        if(row.kind==='bolt')return result.key===boltKey(family,row.variant,row.at.dn,row.mesc)&&
            Number(result.cells[20])===row.at.dn&&result.cells[10]===row.variant&&
            fieldHas(result,26,row.evidence.mesc)&&fieldHas(result,20,row.evidence.size)&&fieldHas(result,10,row.evidence.title);
        if(row.kind==='lap'&&row.sizeMode==='confirmed-reference')return Number(result.cells[12])===row.at.dn&&
            result.derived?.flangeDn?.mode==='input'&&normalize(result.derived.flangeDn.reference)===row.lapReference&&
            result.derived?.lapReferenceKey===row.lapReferenceKey&&result.derived.lapEvidence?.length===row.lapUses?.length&&
            row.lapUses.every(u=>fieldHas(result,26,u.mesc)&&fieldHas(result,9,u.description)&&
                result.derived.lapEvidence.some(v=>v.table===u.at.table&&v.row===u.at.row&&v.column===u.at.column&&
                    v.quantity===u.quantity&&v.codeFact?.id===u.mesc.id&&v.headingFact?.id===u.size.id));
        if(Number(result.cells[12])!==row.at.dn||!fieldHas(result,12,row.evidence.size))return false;
        if(row.kind==='lap')return result.derived?.lapEvidence?.length===(row.lapUses?.length??1)&&
            result.derived?.flangeDn?.mode===(row.sizeMode==='word'?'word':'header')&&fieldHas(result,26,row.evidence.mesc)&&
            (!row.lapUses||row.lapUses.every(u=>fieldHas(result,26,u.mesc)&&fieldHas(result,12,u.size)&&
                fieldHas(result,9,u.description)&&result.derived.lapEvidence.some(v=>v.table===u.at.table&&
                    v.row===u.at.row&&v.column===u.at.column&&v.quantity===u.quantity&&v.codeFact?.id===u.mesc.id)));
        if(row.kind==='thermowell')return Number(result.derived?.stemLengthMm)===row.lengthMm&&
            fieldHas(result,26,row.evidence.mesc)&&result.derived?.stemLength?.id===row.evidence.length.id;
        if(row.kind==='reducing')return Number(result.cells[14])===row.at.branchDn&&
            fieldHas(result,26,row.evidence.mesc)&&fieldHas(result,14,row.evidence.branch)&&
            (!row.expandedRun||(result.derived?.runRange?.expanded===true&&
                fieldHas(result,12,row.evidence.min)&&fieldHas(result,12,row.evidence.max)));
        return result.derived?.suffix?.id===row.evidence.mesc.id&&result.derived?.stem?.id===row.evidence.stem.id;
    }
    function mescBasis(discovery,family,selection,source){
        if(!mescFirstFamilies.includes(family))return {supported:false,rows:[],notes:[]};
        if(['reducing','thermowell','lap'].includes(family)||isBoltFamily(family))return specialMescBasis(discovery,family,selection,source);
        const rows=[],notes=[];
        for(const m of discovery.matrices[family].filter(x=>x.kind==='wide'&&scopedSource(family,x)&&selection.matrixIds.includes(x.id))){
            const grid=discovery.tables.get(m.id);
            const header=m.headerId?discovery.tables.get(m.headerId)?.[1]:grid?.[1], start=m.start??2;
            if(!grid||!header){notes.push('Word table '+m.number+' has no readable DN header.');continue;}
            const scopeName=sourceScopes[family],scope=scopeName?selection[scopeName+'Scope']?.[m.id]:null;
            if(scope&&(!Number.isInteger(scope.first)||!Number.isInteger(scope.last)||scope.first<start+1||
                scope.first>scope.last||scope.last>grid.length||!Array.isArray(scope.dns)||!scope.dns.length||
                scope.dns.some(d=>!m.dns.map(String).includes(d)))){
                notes.push('Word table '+m.number+' has an invalid saved source scope.');
                continue;
            }
            for(const [i,row] of grid.slice(start).entries()){
                const rowNumber=start+i+1;
                if(scope&&(rowNumber<scope.first||rowNumber>scope.last))continue;
                if(row.length!==m.dns.length+2){notes.push('Word table '+m.number+' row '+rowNumber+' does not match the DN header width.');continue;}
                if(m.dialect===socketPlugDialect&&val(row,0)!==socketPlugDescription)continue;
                const stem=val(row,1);
                for(const [j,rawDn] of m.dns.entries()){
                    const d=String(rawDn), col=j+2, suffix=val(row,col);
                    if(!suffix||suffix==='-'||(scope&&!scope.dns.includes(d))||
                        (family==='valves'&&selection.valveDn!=null&&String(selection.valveDn)!==d))continue;
                    const mesc=wideMesc(stem,suffix,m.dialect), at={table:m.number,row:rowNumber,column:col+1,section:m.section,dn:dn(d)?+d:null};
                    const evidence={stem:cell(row,1)?.fact??null,mesc:cell(row,col)?.fact??null,size:cell(header,col)?.fact??null};
                    const reason=!mesc?'This MESC is not supported by the numeric CAPS layout.':
                        !dn(d)||!Object.hasOwn(npsByDn,d)?'Word DN has no supported CAPS size.':
                        Object.values(evidence).some(f=>!f?.id)?'The source MESC or size lacks an exact Word location.':null;
                    const alphaKey=family==='valves'&&m.dialect===splitValveDialect?valveAlphaKey(evidence,stem,suffix,d):null;
                    rows.push({mesc,wordCode:mesc??[stem,suffix].filter(Boolean).join(' '),at,evidence,
                        ...(alphaKey?{valveAlphaKey:alphaKey,alphaCapsCode:stem+suffix}:{}),
                        nps:dn(d)?npsByDn[d]??null:null,description:val(row,0),status:reason?'held':'candidate',reason:alphaKey?'Confirm the exact Word alphanumeric valve identifier; CAPS removes only the separator space.':reason});
                }
            }
        }
        return {supported:true,rows,notes};
    }
    // A resolved row can fill only the same physical Word cell, MESC and size.
    // Existing family qualification still decides every field and export status.
    function mescFirst(source,discovery,family,selection,inchesPlaces,settings){
        if(family==='standard'&&settings?.instrumentMaster)selection={...selection,
            instrumentCatalogue:instrumentCatalogue(discovery,selection,source.classIdentity,settings.instrumentMaster)};
        const basis=mescBasis(discovery,family,selection,source), accepted=[],counts=new Map(),resolved=new Map(),issues=new Map(),definitionIssues=new Map(), dynamicIssues=new Map(),nominalIssues=new Map();
        const expand=family==='reducing'&&selection.mescExpandRanges===true;
        const isRangeHold=row=>row.rangePending===true;
        let classIssues=[],error=null,seeds=basis.rows,thermowellReview=[];
        if(!basis.supported)return {...basis,columns,accepted};
        if(family==='valves'&&selection.valveAlphaApprovals?.length){
            const alpha=qualifiedValveAlphaKeys(discovery,selection);
            seeds=seeds.map(row=>alpha.has(row.valveAlphaKey)?
                {...row,mesc:row.alphaCapsCode,status:'candidate',reason:null}:row);
        }
        if(seeds.some(row=>row.status==='candidate'||expand&&isRangeHold(row)))try{
            const mappingSelection={...selection,...(family==='reducing'?{expandRanges:expand}:{}),
                ...(selection.compactBolt?{compactBolt:{...selection.compactBolt,consolidate:false}}:{})};
            const result=map(source,discovery,family,mappingSelection,inchesPlaces,settings);
            classIssues=result.issues.filter(x=>x.scope==='class').map(x=>x.reason);
            if(family==='thermowell')thermowellReview=result.thermowellReview??[];
            for(const x of result.issues)if(x.row!=null){
                issues.set(physicalMescKey(x),x.reason);
                if(x.dynamicProposal)dynamicIssues.set(physicalMescKey(x),x.dynamicProposal);
                if(x.nominalConflict)nominalIssues.set(physicalMescKey(x),x.nominalConflict);
                if(x.definitionCandidates)definitionIssues.set(physicalMescKey(x),{definitionCandidates:x.definitionCandidates,...(x.definitionReviewKey?{definitionReviewKey:x.definitionReviewKey}:{})});
                if(expand&&x.dn==null)issues.set(rangePositionKey(x),x.reason);
            }
            if(expand){
                const plans=new Map();
                for(const plan of result.rangePlans){
                    const k=rangePositionKey(plan.at);
                    if(!plans.has(k))plans.set(k,[]);
                    plans.get(k).push(plan);
                }
                seeds=seeds.flatMap(row=>{
                    if(!isRangeHold(row))return [row];
                    const k=rangePositionKey(row.at), sizes=plans.get(k)??[];
                    if(!row.mesc||!Object.values(row.evidence).every(f=>f?.id))
                        return [{...row,reason:'The MESC, range bounds or branch lacks exact Word evidence.'}];
                    if(!sizes.length)return [{...row,reason:issues.get(k)??'No eligible run sizes in the selected Word DN table.'}];
                    return sizes.map(({at,dnFact,unique,table})=>({...row,at,nps:npsByDn[at.dn]??null,
                        evidence:{...row.evidence,min:row.evidence.size,size:dnFact},
                        expandedRun:{table},rangePending:false,status:unique&&dnFact?.id?'candidate':'held',
                        reason:unique&&dnFact?.id?null:'Run DN must have one exact source in the selected Word DN table.'}));
                });
            }
            for(const r of result.accepted){
                const position=family==='lap'?{...r.at,dn:Number(r.cells[12])}:r.at;
                const k=physicalMescKey(position), list=resolved.get(k)??[];
                list.push(r);resolved.set(k,list);
            }
        }catch(e){error=e.message;}
        const matches=row=>(resolved.get(physicalMescKey(row.at))??[]).filter(x=>sameMescSeed(x,row,family)&&
            (family!=='lap'||x.cells[5]===source.classIdentity?.classRevision));
        const thermowellCodes=new Map();
        for(const row of seeds)if(row.status==='candidate'){
            const k=mescUseKey({...row,family});
            counts.set(k,(counts.get(k)??0)+1);
            if(family==='thermowell'){
                const options=matches(row), match=options.length===1?options[0]:null;
                const short=match?.fields.find(f=>f.index===6), code=match?.cells[6];
                // A differing title or an entered alias alone cannot split a repeated physical specification.
                const confirmed=short?.basis==='source'&&code&&short.sources.some(f=>f?.id&&normalize(f.raw)===code);
                const codes=thermowellCodes.get(k)??new Set();
                if(confirmed)codes.add(code);
                thermowellCodes.set(k,codes);
            }
        }
        const rows=seeds.map(row=>{
            if(row.status!=='candidate')return row;
            const k=mescUseKey({...row,family}), at=physicalMescKey(row.at);
            if(counts.get(k)!==1&&thermowellCodes.get(k)?.size!==counts.get(k))
                return {...row,status:'held',reason:'More than one selected Word position has this MESC and the same component/use and size.'+
                    (family==='thermowell'?' Distinct Word short codes are not established.':'')};
            const options=matches(row);
            const match=options.length===1?options[0]:null;
            const incomplete=match?.derived?.incompleteBoltset===true;
            const missing=match?.fields.find(f=>f.basis==='unresolved'&&!(incomplete&&[6,7,9,24,28].includes(f.index)));
            if(!match||missing)return {...row,status:'held',
                ...(definitionIssues.get(at)??{}),...(dynamicIssues.has(at)?{dynamicProposal:dynamicIssues.get(at)}:{}),
                ...(nominalIssues.has(at)?{nominalConflict:nominalIssues.get(at)}:{}),
                reason:issues.get(at)??error??missing?.rule??(classIssues.join(' ')||'No uniquely qualified CAPS row from the selected earlier Word tables.')};
            accepted.push(match);
            return {...row,status:incomplete?'incomplete':'ready',fields:match.fields,cells:match.cells,context:match.context,
                ...(match.derived?.logicalDefinition?{logicalDefinition:match.derived.logicalDefinition}:{}),
                ...(match.derived?.valveAlphaNormalization?{valveAlphaNormalization:match.derived.valveAlphaNormalization}:{}),
                ...(match.derived?.definitionReview?{definitionReview:match.derived.definitionReview}:{}),
                ...(match.derived?.dynamicRule?{dynamicRule:match.derived.dynamicRule}:{}),
                ...(match.derived?.boltLengthIn?.nominalReview?{nominalReview:match.derived.boltLengthIn.nominalReview}:{}),
                ...(incomplete?{reason:'Exportable with blank fields: '+match.fields.filter(f=>f.basis==='unresolved').map(f=>columns[f.index]).join(', '),incompleteFields:match.fields.filter(f=>f.basis==='unresolved').map(f=>f.index)}:{})};
        });
        return {...basis,rows,columns,accepted,...(family==='thermowell'?{thermowellReview}:{})};
    }

    // Advisory series witnesses only. Never modify mapping qualification or approve a definition.
    // Reconstruct from the complete current reducing source, with no saved material decisions
    // and no scope/range filter, so hiding a contradictory witness cannot create a suggestion.
    function reducerSeriesHints(source,discovery,selection,inchesPlaces,settings){
        if(source.structure?.provenanceMode!=='audited-docx'||!source.revision||!source.htmlSha256)return [];
        const full={...selection,matrixIds:discovery.matrices.reducing.map(m=>m.id),
            contextIds:discovery.contexts.filter(c=>c.family==='reducing').map(c=>c.id),
            mescExpandRanges:false,expandRanges:false,definitionReviews:{}};
        for(const name of Object.values(sourceScopes))delete full[name+'Scope'];
        const result=mescFirst(source,discovery,'reducing',full,inchesPlaces,settings);
        const dialects=new Map(discovery.matrices.reducing.map(m=>[m.number,m.dialect??null]));
        return groupReducerSeriesHints(result.rows,dialects,source.ledger);
    }
    function groupReducerSeriesHints(rows,dialects,ledger){
        const scope=r=>JSON.stringify([r.at.section,dialects.get(r.at.table),r.component,r.wordCode.slice(0,6)]);
        const series=new Map(),groups=new Map();
        const validFact=f=>!!f?.id&&ledger?.has(f.id);
        for(const r of rows){
            if(!r.component||!/^\d{10}$/.test(r.wordCode)||!r.at||!dialects.has(r.at.table))continue;
            const key=scope(r);
            if(!series.has(key))series.set(key,[]);
            series.get(key).push(r);
            if(!r.definitionReviewKey||r.definitionCandidates?.length<2||!validFact(r.evidence?.mesc)||
                !r.definitionCandidates.every(c=>validFact(c.materialSource)&&validFact(c.rangeSource)))continue;
            const ids=r.definitionCandidates.map(c=>c.id).sort(), groupKey=JSON.stringify([key,ids]);
            if(!groups.has(groupKey))groups.set(groupKey,{key:groupKey,scope:key,component:r.component,
                prefix:r.wordCode.slice(0,6),section:r.at.section,dialect:dialects.get(r.at.table),
                candidates:r.definitionCandidates,rows:[]});
            groups.get(groupKey).rows.push({reviewKey:r.definitionReviewKey,mesc:r.wordCode,at:r.at});
        }
        for(const g of groups.values()){
            const others=series.get(g.scope)??[], witnesses=[], blockers=[], literals=new Map();
            for(const r of others)literals.set(r.wordCode,(literals.get(r.wordCode)??0)+1);
            for(const r of others){
                if(literals.get(r.wordCode)>1){blockers.push({mesc:r.wordCode,at:r.at,reason:'Repeated literal cannot establish an independent series witness'});continue;}
                if(r.definitionReviewKey)continue; // The overlapping rows themselves are not witnesses.
                const f=r.fields?.find(x=>x.index===28);
                if(r.status!=='ready'||r.definitionReview||r.expandedRun||r.rangePending||f?.basis!=='source'||f.sources?.length!==1||
                    !validFact(f.sources[0])||!validFact(r.evidence?.mesc)){
                    blockers.push({mesc:r.wordCode,at:r.at,reason:r.reason??'Unqualified same-series occurrence'});continue;
                }
                witnesses.push({candidateId:f.sources[0].id,material:f.value,mesc:r.wordCode,at:r.at,source:r.evidence.mesc});
            }
            const unique=new Map(witnesses.map(w=>[physicalMescKey(w.at),w]));
            g.witnesses=[...unique.values()];g.blockers=blockers;
            const ids=new Set(g.witnesses.map(w=>w.candidateId));
            g.suggestedCandidateId=g.witnesses.length>=2&&!blockers.length&&ids.size===1&&
                g.candidates.some(c=>ids.has(c.id))?[...ids][0]:null;
            g.authority='Same-series source pattern only; explicit material selection and reference required';
        }
        return [...groups.values()];
    }

    function map(source, discovery, family, selection, inchesPlaces, settings) {
        const policy=exportPolicy(settings);
        if(family==='lap')return mapLap(source,discovery,selection,inchesPlaces,policy);
        const group=policy.includeGroup?families[family]?.group:null;
        const traits=families[family];
        if(!traits)throw Error('This family does not yet have a source mapping.');
        const identity=source.classIdentity;
        if(!identity)throw Error('Word does not identify one piping class and revision.');
        const materialCell=cell(discovery.tables.get(identity.tableId)?.[0],0);
        const classMaterial=normalize(materialCell?.heading);
        const rating=source.classRating?.status==='mapped'?source.classRating:null;
        const corrosion=corrosionDecision(source,inchesPlaces);
        const issues=[], excluded=[], rows=[], blockedByClass=[], draftRows=[], rangePlans=[];
        const boltProfile=selection.compactBolt?{...selection.compactBolt}:{};
        for(const field of ['codes','lengths','labels'])boltProfile[field]=Object.fromEntries(Object.entries(boltProfile[field]??{})
            .filter(([key])=>!benchmarkEvidence(boltProfile.evidence?.[JSON.stringify([field,key])])));
        if(benchmarkEvidence(boltProfile.evidence?.[JSON.stringify(['short','short'])]))delete boltProfile.short;
        boltProfile.reviewChoices=Object.fromEntries(Object.entries(boltProfile.reviewChoices??{}).filter(([key])=>Object.hasOwn(boltProfile.lengths,key)));
        const classIssues=[
            [!classMaterial,'class-material','Class material description is not available from the class table.'],
            [!rating,'class-rating','Rating is not uniquely stated in Word.'],
            [corrosion.status==='unresolved','class-corrosion','Corrosion allowance is not uniquely stated in Word.'],
            [corrosion.status==='precision-required','class-inch-precision','Choose an inch precision to export the corrosion allowance.']
        ].filter(([condition])=>condition).map(([,code,reason])=>({scope:'class',code,reason}));
        issues.push(...classIssues,...(discovery.discoveryIssues??[]).filter(x=>x.family===family));
        const matrixScopes=discovery.matrices[family].filter(x=>scopedSource(family,x)&&selection.matrixIds.includes(x.id));
        const contextScopes=[...new Map(discovery.contexts.filter(x=>x.family===family&&scopedSource(family,x)&&selection.contextIds.includes(x.id)).map(x=>[x.id,x])).values()];
        const scheduleScope=schedulesFor(discovery,family).find(x=>x.id===selection.scheduleId);
        const thermowellReview=[];
        const schedule=new Map(), listedSizes=new Map(), scheduleRows=new Map(), branchScheduleNeeds=new Map();
        const hasBlankScheduleCell=entry=>{
            const fact=entry.from?.fact;
            if(!fact?.id||normalize(fact.raw))return false;
            // A cell with Word content not carried into the structured text is not empty.
            return ![...source.ledger.values()].some(x=>x.part===fact.part&&x.path?.startsWith(fact.path+'/')&&
                (x.status==='not-converted'||x.status==='changed'||['image','drawing','table'].includes(x.kind)));
        };
        const blankScheduleDns=new Set();
        for(const [i,row] of (discovery.tables.get(scheduleScope?.id)||[]).slice(scheduleScope?.start??0).entries()){
            const d=val(row,0), value=val(row,1);
            if(dn(d)){
                listedSizes.set(d,cell(row,0)?.fact??null);
                if(!scheduleRows.has(d))scheduleRows.set(d,[]);
                scheduleRows.get(d).push({value,from:cell(row,1),dnFact:cell(row,0)?.fact,row:scheduleScope.start+i+1});
            }
            if(!value&&dn(d)&&scheduleScope.dialect==='split-pipe/v1')continue; // blank is unlisted; a populated MESC still requires a schedule.
            if(!dn(d)||!value){if(row.some(c=>normalize(c.text)))issues.push({table:scheduleScope.number,reason:'Unreadable schedule entry.'});continue;}
            if(!schedule.has(d))schedule.set(d,[]);
            schedule.get(d).push({value,from:cell(row,1),dnFact:cell(row,0)?.fact});
        }
        if(family==='reducing'&&scheduleScope?.dialect==='split-pipe/v1'){
            for(const [size,entries] of scheduleRows)
                if(entries.length===1&&!entries[0].value&&hasBlankScheduleCell(entries[0]))blankScheduleDns.add(size);
        }
        const contexts=contextScopes.flatMap(t=>discovery.tables.get(t.id).map((physicalRow,i,grid)=>{
            const logical=logicalDefinitionView(source.structure,t.id,grid,i);
            if(logical?.invalid){issues.push({table:t.number,row:i+1,reason:logical.reason,source:physicalRow[0]?.fact??null});return null;}
            const row=logical?.row??physicalRow;
            const branchHeader=t.dialects?.includes(splitBranchDialect)&&discovery.matrices.reducing.some(m=>
                m.dialect===splitBranchDialect&&m.definitionIds?.includes(t.id)&&m.components.includes(val(row,0)));
            const dialect=t.dialects?(!Object.hasOwn(splitReducingCodes,val(row,0))&&(splitBranchCodes.has(val(row,0))||branchHeader)?
                splitBranchDialect:splitReducingDialect):t.dialect;
            if(dialect===compactThermowellDialect){
                const x=compactThermowellDefinition(row);
                return x?{short:val(row,0),desc:val(row,1),lo:x.size,hi:x.size,mat:val(row,3),
                    id:t.id,table:t.number,row:i+1,from:row,section:t.section,dialect,length:x.length,gasketDetails:[],
                    logical:logical?.continued.length?logical:null}:null;
            }
            const match=dialect?splitDefinitionRange(row):/^DN ([1-9]\d*)-([1-9]\d*)$/.exec(val(row,2));
            const hi=match?.[2]??match?.[1];
            if(!match||row.length!==4||!val(row,0)||!val(row,1)||!val(row,3)||+match[1]>+hi)return null;
            let trim=null, trimCandidates=[], gasketDetails=[];
            const logicalD=logical?.columns[3].filter(f=>f.kind==='continuation'&&f.fact.id!==row[3]?.fact?.id).map(f=>f.fact);
            const legacyD=()=>{const values=[];for(let j=i+1;valveContinuation(grid[j]);j++){
                const fact=cell(grid[j],3)?.fact;if(fact?.id&&normalize(fact.raw))values.push(fact);
            }return values;};
            if(dialect===splitMiscDialect){
                if(!splitMiscDefinition(row))return null;
                if(val(row,0)==='GKSW'){
                    gasketDetails=logicalD??legacyD();
                }
            }
            if(dialect===socketPlugDialect&&!socketPlugDefinition(row))return null;
            if(dialect===splitValveDialect){
                if(!splitValveBody(row))return null;
                trimCandidates=(logicalD??legacyD()).filter(fact=>/^Trim:\s*\S/i.test(normalize(fact.raw)));
                if(trimCandidates.length===1)trim=trimCandidates[0];
            }
            return {short:val(row,0),desc:val(row,1),lo:+match[1],hi:+hi,mat:val(row,3),
                id:t.id,table:t.number,row:i+1,from:row,section:t.section,dialect,trim,trimCandidates,gasketDetails,
                materialContinuation:logicalD??(dialect===splitValveDialect?legacyD():gasketDetails),
                logical:logical?.continued.length?logical:null};
        }).filter(Boolean));
        if((!matrixScopes.length&&!(isBoltFamily(family)&&discovery.matrices[family].length))||!contextScopes.length)issues.push({reason:'Select at least one matching matrix and component definition table.'});
        function emit({m,at,d,branch=null,mesc,matching,codeFact,descriptionFact,runFact,branchFact,derivation,thermowellInput=null,thermowellGeneric=null}){
            const issue=reason=>issues.push({...at,reason,source:codeFact??null});
            let definitionReview=null;
            const scopeFacts=m.kind==='thermowell'?[derivation?.title,derivation?.stemLength]:
                branch===null?[descriptionFact,runFact]:[derivation?.componentHeader,branchFact,
                    ...(runFact?[runFact]:[derivation?.runRange?.min,derivation?.runRange?.max,...(derivation?.expandedDns??[])])];
            // One source-bound overlap review for any component schema reaching emit:
            // wide legacy/split, reducing pair/range and thermowell length definitions.
            // Bolt assembly and lap-use mappings have separate non-range identity contracts.
            if(matching.length>1&&source.revision&&source.htmlSha256&&codeFact?.id&&
                matching.every(x=>[0,1,2,3].every(j=>x.from[j]?.fact?.id)&&!x.logical?.ambiguous.length)&&
                [codeFact,...scopeFacts,...matching.flatMap(x=>x.from.slice(0,4).map(c=>c.fact))].every(f=>f?.id&&source.ledger?.has(f.id))&&
                (branch===null||runFact||derivation?.expandedDns?.length)){
                const candidates=matching.map(x=>({component:x.short,description:x.desc,material:componentMaterial(x).value,lo:x.lo,hi:x.hi,
                    table:x.table,row:x.row,materialSource:x.from[3].fact,rangeSource:x.from[2].fact,
                    id:x.from[3].fact.id}));
                const reviewKey=JSON.stringify([source.revision,source.htmlSha256,m.id,codeFact.id,mesc,+d,+branch,
                    candidates.map(c=>[c.id,c.materialSource.raw,c.rangeSource.id,c.rangeSource.raw,c.component,c.description]).sort((a,b)=>a[0].localeCompare(b[0]))]);
                const selected=Object.hasOwn(selection.definitionReviews??{},reviewKey)?selection.definitionReviews[reviewKey]:null;
                const reference=normalize(selected?.reference),eligible=matching.filter(x=>x.from[3].fact.id===selected?.candidateId);
                if(eligible.length===1&&reference&&reference.length<=240){
                    definitionReview={reviewKey,candidateId:selected.candidateId,reference,
                        alternatives:candidates,authority:'Explicit source-definition selection; no material inferred from MESC prefix',
                        ...(selected.decisionMode==='category-dn-dropdown'?{decisionMode:selected.decisionMode,
                            category:family,dn:+d,branchDn:branch===null?null:+branch,
                            ...(derivation?.stemLengthMm!=null?{stemLengthMm:derivation.stemLengthMm}:{})}:{})};
                    matching=eligible;
                }else{
                    issues.push({...at,reason:m.kind==='thermowell'?'Conflicting Word short-code definitions for the '+derivation.stemLengthMm+
                        ' mm thermowell; select the exact Word definition.':'Multiple component definitions match this section and size; select the exact Word definition with a reference.',
                        ...(m.kind==='thermowell'?{stemLengthMm:derivation.stemLengthMm,mesc,code:'thermowell-short-code-unresolved',
                            notExported:[derivation.stemLength,codeFact,m.titleFact,...matching.flatMap(x=>[x.from[0]?.fact,x.from[1]?.fact])].filter(Boolean)}:{}),
                        source:codeFact,mesc,definitionCandidates:candidates,definitionReviewKey:reviewKey});
                    return;
                }
            }
            if(matching.length!==1){
                const reason=matching.length?'Multiple component definitions match this section and size.':'No exact component definition in this section for this size.';
                if(family==='fittings'&&matching.length>1){
                    issues.push({...at,reason,source:codeFact??null,definitionCandidates:matching.map(x=>({
                        component:x.short,description:x.desc,material:componentMaterial(x).value,lo:x.lo,hi:x.hi,table:x.table,row:x.row,
                        materialSource:x.from[3]?.fact??null}))});
                }else issue(reason);
                return;
            }
            const x=matching[0];
            if(definitionReview&&m.kind==='thermowell'&&m.dialect===compactThermowellDialect)descriptionFact=x.from[1]?.fact;
            if(x.logical?.ambiguous.length){issue('Logical definition has multiple nonempty fragments in column '+x.logical.ambiguous.map(n=>String.fromCharCode(64+n)).join(', ')+'. Review before mapping this engineering value.');return;}
            const description=derivation?.valveTypePrefixRecovery?.matrixDescription??x.desc,
                bwComponent=hasButtWeld(description);
            let needsSchedule=scheduleRule(family,description,m.dialect,x.short), dynamicRule=null;
            if(needsSchedule===null){
                // A conflicting known short name or description is a source mismatch, not a new rule.
                const conflict=m.dialect===splitMiscDialect&&(isSplitMiscDescription(description)||Object.values(splitMiscDescriptions).includes(x.short))||
                    m.dialect===splitBranchDialect&&splitBranchCodes.has(x.short);
                const proposal=!conflict&&dynamicComponentDecision(source,selection,family,m,x,description,
                    codeFact,descriptionFact??derivation?.componentHeader,at,mesc);
                if(!proposal){issue('Schedule applicability is not mapped for this component description.');return;}
                if(!proposal.decision||proposal.decision.schedule==='skip'){
                    issues.push({...at,source:codeFact,reason:proposal.decision?'New component skipped for this Word file.':'New component detected; confirm schedule applicability.',
                        ...(proposal.decision?{}:{dynamicProposal:proposal})});return;
                }
                needsSchedule=proposal.decision.schedule==='word';
                dynamicRule={schema:dynamicSchema,key:proposal.key,definitionSignature:proposal.definitionSignature,scope:proposal.decision.scope,
                    schedule:proposal.decision.schedule,wordSha:source.revision,htmlSha:source.htmlSha256,
                    componentSource:x.from[0].fact,definitionSource:x.from[3].fact};
            }
            // The recognized split BW rows use the class DN/Schedule table, not a
            // schedule selected from a later section or a different matrix layout.
            const compatible=m.dialect==='split-fittings/v1'?scheduleScope&&splitScheduleForFitting(scheduleScope,m):
                standaloneReducing(m)?scheduleScope&&splitScheduleForReducing(scheduleScope,m):
                family==='valves'?(!scheduleScope?.dialect||scheduleScope.valveMatrixIds?.includes(m.id)):
                ['fittings','reducing'].includes(family)?!scheduleScope?.dialect:
                family==='pipe'&&scheduleScope?.dialect?m.dialect===scheduleScope.dialect&&m.section===scheduleScope.section:true;
            let sch=compatible?schedule.get(d):null;
            if(dynamicRule&&needsSchedule&&m.dialect===splitMiscDialect){
                const sibling=discovery.matrices.valves.find(v=>v.headerId===m.headerId&&v.number+1===m.number&&v.section===m.section);
                const candidates=discovery.schedules.filter(s=>s.dialect==='split-pipe/v1'&&s.valveMatrixIds?.includes(sibling?.id));
                sch=candidates.length===1?(discovery.tables.get(candidates[0].id)??[]).slice(candidates[0].start)
                    .filter(r=>val(r,0)===d).map(r=>({value:val(r,1),from:cell(r,1)})):null;
                if(sch?.length!==1||!scheduleToken(sch[0].value)||!sch[0].from?.fact?.id){
                    issue('No unique source-backed Word schedule for this new component DN.');return;
                }
            }
            let bsch=branch===null?null:schedule.get(branch), branchScheduleInput=null, branchNeed=null, draftOnly=false;
            if(needsSchedule&&m.dialect===splitBranchDialect){
                const listed=scheduleRows.get(branch);
                // Only a uniquely located, physically blank schedule cell can receive an explicit input.
                // A missing DN, conflicting Word entries or a nonblank unsupported token are not blanks.
                if(compatible&&sch?.length===1&&scheduleToken(sch[0].value)&&listed?.length===1&&
                    blankScheduleDns.has(branch)&&listed[0].dnFact?.id&&Object.hasOwn(npsByDn,d)&&Object.hasOwn(npsByDn,branch)){
                    const key=JSON.stringify([source.revision,source.htmlSha256,identity.classId,identity.classRevision,
                        scheduleScope.id,x.id,x.short,branch]);
                    const entered=Object.hasOwn(selection.branchSchedules??{},key)?selection.branchSchedules[key]:null;
                    const value=normalize(entered?.value).toUpperCase(), reference=normalize(entered?.reference);
                    const dnSource=listed[0].dnFact;
                    if(scheduleToken(value)&&reference&&reference.length<=240){
                        branchScheduleInput={value,reference,key};
                        bsch=[{value}];
                    }
                    if(!branchScheduleNeeds.has(key))branchScheduleNeeds.set(key,{key,component:x.short,dn:+branch,
                        table:scheduleScope.number,row:listed[0].row,dnSource,blankCell:listed[0].from.fact,input:branchScheduleInput,rows:[]});
                    branchNeed=branchScheduleNeeds.get(key);
                    branchNeed.rows.push({at,mesc,expanded:!!derivation?.runRange?.expanded});
                }
                const absent=[['run',d,sch],['branch',branch,bsch]].filter(([, ,v])=>v?.length!==1||!scheduleToken(v[0].value));
                if(absent.length){
                    const reason='No unique schedule in Word for '+absent.map(([end,dn])=>end+' DN '+dn).join(' and ')+'.';
                    if(!branchNeed){issue(reason);return;}
                    issues.push({...at,reason:'Schedule missing in source for branch DN '+branch+'.',
                        code:'branch-schedule-input',source:codeFact??null,mesc,branchScheduleKey:branchNeed.key,
                        scheduleDnSource:branchNeed.dnSource,scheduleBlankSource:branchNeed.blankCell});
                    draftOnly=true;
                }
            }
            const terseWordRule=legacyWordScheduleRule(family,description,m.dialect,x.short);
            if(needsSchedule&&(sch?.length!==1||branch!==null&&!draftOnly&&bsch?.length!==1||
                m.dialect==='split-fittings/v1'&&!scheduleToken(sch[0].value)||
                bwComponent&&(!sch[0].from?.fact?.id||!legacyWallToken(sch[0].value)||
                    branch!==null&&!draftOnly&&(!bsch[0]?.from?.fact?.id||!legacyWallToken(bsch[0].value)))||
                terseWordRule===true&&(!legacyWallToken(sch[0].value)||
                    family==='reducing'&&branch!==null&&!legacyWallToken(bsch[0].value))||
                m.dialect===splitReducingDialect&&(!scheduleToken(sch[0].value)||!scheduleToken(bsch[0].value)))){
                issue('No unique schedule for the run or branch DN in the selected table.');return;
            }
            if(!Object.hasOwn(npsByDn,d)||branch!==null&&!Object.hasOwn(npsByDn,branch)){
                issue('Run or branch DN has no NPS entry in this profile.');return;
            }
            const key=rowKey(family,x.short,d,branch,mesc);
            if(classIssues.length){if(!draftOnly)blockedByClass.push({at,key,source:codeFact??null});return;}
            const sv=needsSchedule?sch[0].value:null, bv=needsSchedule&&branch!==null&&!draftOnly?bsch[0].value:null;
            const typedWall=bwComponent||!m.dialect&&(['pipe','reducing','flanges','fittings'].includes(family)||terseWordRule===true);
            const rw=typedWall?legacyScheduleWall(sv):{mm:sv,inches:sv,converted:false};
            const bw=typedWall?legacyScheduleWall(bv):{mm:bv,inches:bv,converted:false};
            if(!rw||!bw){issue('Numeric wall thickness must be positive and representable at 0.001 in.');return;}
            const preserveMaterial=family==='valves'||family==='misc'||family==='thermowell';
            const materials=componentMaterial(x,preserveMaterial),material=materials.value;
            const output=[identity.classId,classMaterial,Number(corrosion.sourceMm),corrosion.outputInches,rating.rating,identity.classRevision,
                x.short,null,null,description,null,group,+d,npsByDn[d],branch===null?null:+branch,
                branch===null?null:npsByDn[branch],rw.mm,rw.inches,bw.mm,bw.inches,null,null,null,null,null,null,mesc,null,material,null];
            const direct=[identity.sources.classId,identity.sources.classRevision,materialCell.headingFact,
                thermowellInput?null:x.from[0]?.fact,...materials.facts,thermowellInput?null:(descriptionFact??x.from[1]?.fact),runFact,branchFact,
                m.kind!=='wide'?codeFact:null,needsSchedule?sch[0].from?.fact:null,
                needsSchedule&&branch!==null&&!draftOnly?bsch[0].from?.fact:null].filter(f=>f&&f.raw&&(normalize(f.raw)===f.raw||materials.facts.includes(f)&&(materials.fragments.length>0||preserveMaterial&&f.raw===material)));
            const runFacts=[runFact,derivation?.runRange?.min,derivation?.runRange?.max,
                ...(derivation?.expandedDns??[]),derivation?.title];
            const fields=[
                ...commonFields(output,identity,materialCell.headingFact,rating,corrosion),
                ...(thermowellInput?[{...field(output,6,'Confirmed thermowell short code | Reference: '+thermowellInput.reference,[],'input'),
                    input:thermowellInput}]:[thermowellGeneric?
                    {...field(output,6,'Exact generic Word DN definition applies to this listed thermowell length',[x.from[0]?.fact],'source'),
                        review:thermowellGeneric}:field(output,6,'Word component short name',[x.from[0]?.fact],'source')]),
                {...(thermowellInput?field(output,9,'Word thermowell title and exact stem length',
                    [m.titleFact,derivation.stemLength],'derived'):field(output,9,'Word component description',[descriptionFact??x.from[1]?.fact],'source')),
                    ...(derivation?.valveTypePrefixRecovery?{supporting:[{label:'Unique abbreviated Word valve definition',value:x.desc,source:x.from[1]?.fact}]}:{}),
                    ...(m.dialect===compactThermowellDialect&&derivation.stemLength?.id?{supporting:[{
                        label:'Stem length (mm; audit only, no separate CAPS field)',value:derivation.stemLengthMm,source:derivation.stemLength}]}:{})},
                field(output,12,derivation?.runRange?.expanded?'Approved run expansion using the selected DN series':'Nominal size from Word',runFacts),
                field(output,13,'DN/NPS lookup',runFacts),
                ...(branch===null?[]:[field(output,14,'Branch DN from Word',[branchFact]),field(output,15,'DN/NPS lookup',[branchFact])]),
                ...[16,17,18,19].filter(i=>output[i]!=null).map(i=>i>=18&&branchScheduleInput?
                    {...field(output,i,'Confirmed branch schedule | Reference: '+branchScheduleInput.reference,[branchNeed.blankCell],'input'),
                        input:branchScheduleInput}:
                    ((i<18?rw:bw).converted?
                        field(output,i,i%2===0?'Metric wall thickness from the selected Word table':
                            'Convert metric wall thickness ÷ 25.4; round to 0.001 in',
                            [i<18?sch[0].from?.fact:bsch[0].from?.fact],i%2===0?'source':'derived'):
                        field(output,i,'Schedule from the selected Word table',[i<18?sch[0].from?.fact:bsch[0].from?.fact],'source'))),
                ...(draftOnly?[18,19].map(i=>field(output,i,'Schedule missing in source',[branchNeed.blankCell],'unresolved')):[]),
                field(output,26,derivation?.valveAlphaApproval?'User approved exact Word valve identifier; remove only the separator space':m.kind==='wide'?'Join the Word MESC stem and suffix':'Full MESC in Word',
                    [derivation?.stem,codeFact],m.kind==='wide'?'derived':'source'),
                {...field(output,28,materials.fragments.length?'Word component material: exact same-column continuations joined with newline':'Word component material',
                    materials.facts,materials.fragments.length?'derived':'source'),
                    ...(materials.fragments.length?{composition:'verbatim-word-fragments/v1'}:{}),
                    ...(definitionReview?{review:definitionReview}:{}),
                    ...(materials.fragments.length?{supporting:materials.fragments.map(source=>({
                        label:(/^Trim:\s*/i.test(normalize(source.raw))?'Valve trim':
                            x.gasketDetails.some(f=>f.id===source.id)?'Gasket ring details':'Word material continuation')+' (included in AC)',
                        value:source.raw,source,includedInOutput:true}))}:{})}
            ];
            if(x.logical){
                const exportedIds=new Set(fields.flatMap(f=>f.sources.map(s=>s.id)));
                const materialField=fields.find(f=>f.index===28), known=new Set((materialField.supporting??[]).map(f=>f.source.id));
                for(const f of x.logical.continued){
                    if(exportedIds.has(f.fact.id)||known.has(f.fact.id))continue;
                    const target=fields.find(v=>v.index===(f.column===2?9:28))??materialField;
                    target.supporting=[...(target.supporting??[]),{label:'Logical Word column '+String.fromCharCode(64+f.column)+' continuation (audit only; not exported)',value:f.fact.raw,source:f.fact}];
                }
            }
            if(m.dialect===splitValveDialect&&!x.trim)
                issues.push({...at,reason:x.trimCandidates.length>1?'Multiple explicit Word trim entries retained literally in AC; review their meaning, no trim selected.':'No unique adjacent Word trim entry; exact available material text exported, trim not inferred.',
                    ...(x.trimCandidates.length>1?{sourceAlternatives:x.trimCandidates}:{notExported:x.trimCandidates}),mesc});
            (draftOnly?draftRows:rows).push({key,cells:output,at,fields,
                context:{table:x.table,row:x.row,section:m.section},direct,
                derived:{...derivation,...(dynamicRule?{dynamicRule,scheduleRule:needsSchedule?'User confirmed exact Word schedule applicability':'User confirmed schedule not applicable'}:{}),...(definitionReview?{definitionReview}:{}),...(x.logical?{logicalDefinition:{primaryCellId:x.logical.recordId,continuations:x.logical.continued.map(f=>({row:f.row,column:f.column,source:f.fact}))}}:{}),range:x.from[2]?.fact,classMaterial:materialCell.headingFact,rating:rating.source,
                    corrosion:corrosion.source,schedule:needsSchedule?sch[0].from?.fact:null,
                    branchSchedule:needsSchedule&&branch!==null&&!draftOnly?bsch[0].from?.fact:null,
                    ...(draftOnly?{missingBranchSchedule:{key:branchNeed.key,source:branchNeed.blankCell}}:{}),
                    ...(branchScheduleInput?{branchScheduleInput}:{}),
                    npsRule:'family-profile-dn-nps/v1',inchesPlaces}});
        }
        const alphaAllowed=family==='valves'&&selection.valveAlphaApprovals?.length?
            qualifiedValveAlphaKeys(discovery,selection):new Set();
        const valveDn=family==='valves'?selection.valveDn:null;
        const valveIds=family==='valves'?new Set(matrixScopes.map(m=>m.id)):null;
        if(valveDn!=null&&!discovery.matrices.valves.some(m=>m.dns.includes(valveDn)))
            issues.push({code:'invalid-valve-user-scope',reason:'The selected valve DN does not match a Word header.'});
        const boltIds=isBoltFamily(family)?new Set(matrixScopes.map(m=>m.id)):null;
        for(const m of valveIds?discovery.matrices.valves:boltIds?discovery.matrices[family]:matrixScopes){
            const bundleExcluded=valveIds&&!valveIds.has(m.id);
            const grid=discovery.tables.get(m.id), definitions=contexts.filter(x=>x.section===m.section);
            if(m.kind==='bolt'){
                if(boltIds&&!boltIds.has(m.id)){
                    for(const [i,row] of grid.slice(m.start).entries()){
                        if(!validBoltRow(row))continue;
                        excluded.push({table:m.number,row:m.start+i+1,column:6,section:m.section,dn:+val(row,0),
                            mesc:val(row,5),code:family+'-user-scope',source:cell(row,5)?.fact??null,
                            component:m.title,reason:families[family].title+' assembly not selected.'});
                    }
                    continue;
                }
                const compact=m.dialect===compactBoltDialect;
                const manualWord=normalize(selection.studboltCode);
                const variantFor=matrix=>resolveBoltVariant(policy,identity,family,matrix.mappingTitle??matrix.title,
                    manualWord,normalize(selection.boltCodes?.[matrix.title]));
                const variant=compact?null:variantFor(m);
                const assigned=compact?normalize(boltProfile.codes?.[m.group]):variant.variantCode;
                const part=compact?manualWord:variant.wordCode;
                // Only the explicitly enabled MESC-first incomplete-export path can emit a missing variant.
                // A conflict or nonblank invalid code is not the same as an unselected code.
                const incompleteBoltset=settings?.allowIncompleteBoltset===true&&!assigned&&
                    (!variant?.error||variant.missingMapping===true);
                const exportPart=compact?normalize(boltProfile.short)||part:part;
                const selectedTitles=[...new Map(matrixScopes.filter(t=>t.dialect!==compactBoltDialect)
                    .map(t=>[boltHeadingIdentity(t.mappingTitle??t.title),t])).values()];
                const codeUnique=compact?assigned!==normalize(boltProfile.codes?.[m.group==='flange'?'spacer':'flange']):
                    selectedTitles.filter(matrix=>variantFor(matrix).variantCode===assigned).length===1;
                const materialDefs=[...new Map(contextScopes.filter(t=>t.section===m.section&&(!compact||m.definitionIds.includes(t.id))).map(t=>[t.id,t])).values()]
                    .flatMap(t=>discovery.tables.get(t.id).map((row,i,grid)=>boltDefinitionView(source,t,grid,i)).filter(Boolean))
                    .filter(({row})=>(incompleteBoltset&&!part?boltCode(val(row,0)):val(row,0)===part)&&(compact?compactDefinition(row):
                        row.length===4&&/^Studbolt with nuts$/i.test(val(row,1))&&val(row,2)==='-'&&val(row,3)));
                for(const [i,row] of grid.slice(m.start).entries()){
                    const pipe=val(row,0), count=val(row,1), diameter=boltInch(val(row,2)), mm=val(row,4), mesc=val(row,5);
                    const lengths=compact?boltProfile.lengths:selection.boltLengths;
                    const specified=Object.hasOwn(lengths??{},mm)?lengths[mm]:null;
                    const reviewLength=compact&&boltProfile.reviewChoices?.[mm]&&specified;
                    const scopedNominalPolicy=reviewLength?{...policy,nominalDecisions:{}}:policy;
                    let nominal=resolveNominal(mm,scopedNominalPolicy,specified,identity?{classId:identity.classId,revision:identity.classRevision,
                        family,title:m.mappingTitle??m.title,pipe,mesc,count,diameter}:null);
                    if(variant?.origin==='bolt-mapping-table'||incompleteBoltset){
                        const saved=nominalMappingReview(mm,policy,identity);
                        const lookup=policy.boltMappingNominals?.[mm];
                        if(saved)nominal=saved;
                        else if(policy.boltMappingAuthority&&policy.boltMappingAuthority.status!=='available'&&nominal.preset)
                            nominal={value:null,status:'left-blank',rule:'Current DB nominal catalogue is not available; unqualified preset left blank'};
                        else if(!policy.nominalMaster&&(nominal.preset||['lookup-not-selected','not-supplied'].includes(nominal.status))){
                            const value=typeof lookup==='string'?explicitInches(lookup):null;
                            if(value)nominal={value,status:'resolved',rule:'Repository nominal bolt length table',
                                reference:'DB nominal mm to inch pairs in CAPS mapping JSON',authority:'mapping table'};
                        }
                    }
                    const inch=nominal.value;
                    const at={table:m.number,row:m.start+i+1,column:6,section:m.section,dn:Number(pipe)};
                    const fact=cell(row,5)?.fact;
                    const issue=reason=>issues.push({...at,source:fact??null,...(compact?{mesc}:{}),reason});
                    if(!validBoltRow(row)){
                        issue('Invalid physical bolt row; expected DN, count, diameter, x, mm and a ten-digit MESC.');continue;
                    }
                    if(!Object.hasOwn(npsByDn,pipe)||!diameter||
                        !/^(?:[1-9]\d*|(?:[1-9]\d*)?[¼½¾⅛⅜⅝⅞])$/.test(diameter)){
                        issue('Pipe NPS or literal inch diameter is not supported by this profile.');continue;
                    }
                    if(nominal.status==='authority-conflict'){
                        issues.push({...at,source:fact??null,mesc,reason:nominal.rule,
                            nominalConflict:{...nominal.nominalConflict,family,title:m.title,mesc,at,metricSource:row[4]?.fact,mescSource:fact}});
                        continue;
                    }
                    if(compact&&boltProfile.reviewHolds?.[mm]){issue('Nominal inch length left unresolved in boltset review for '+mm+' mm.');continue;}
                    if(incompleteBoltset){
                        if(![0,1,2,4,5].every(j=>cell(row,j)?.fact?.id)||!m.titleFact?.id){issue('Missing exact Word bolt dimensions, count or title evidence.');continue;}
                        if(nominal.status==='invalid-input'){issue(nominal.rule);continue;}
                        const key=boltKey(family,m.title,pipe,mesc);
                        if(classIssues.length){blockedByClass.push({at,key,source:fact??null});continue;}
                        const qualifiedDefinitions=materialDefs.filter(({row,material})=>[0,1,3].every(j=>cell(row,j)?.fact?.id)&&
                            (compact||draftCoating.test(material)===(family==='coated')));
                        const x=qualifiedDefinitions.length===1?qualifiedDefinitions[0]:null;
                        const short=x?val(x.row,0):null;
                        const cells=[identity.classId,classMaterial,Number(corrosion.sourceMm),corrosion.outputInches,rating.rating,identity.classRevision,
                            short,null,null,x?val(x.row,1):null,m.title,group,null,null,null,null,null,null,null,null,
                            +pipe,npsByDn[pipe],diameter,+mm,inch,+count,mesc,null,x?x.material:null,null];
                        const fields=[...commonFields(cells,identity,materialCell.headingFact,rating,corrosion),
                            field(cells,6,x?'Unique selected Word studbolt definition':'Word studbolt definition not uniquely resolved',x?[x.row[0].fact]:[],x?'source':'unresolved'),
                            field(cells,7,'CAPS variant code not selected; left blank',[m.titleFact],'unresolved'),
                            field(cells,9,x?'Word studbolt description':'Word description not uniquely resolved',x?[x.row[1].fact]:[],x?'source':'unresolved'),
                            field(cells,10,'Word boltset variant title',[m.titleFact],'source'),field(cells,20,'Pipe DN from Word',[row[0].fact],'source'),
                            field(cells,21,'DN/NPS lookup',[row[0].fact]),field(cells,22,'Bolt diameter in inches from Word',[row[2].fact],diameter===val(row,2)?'source':'derived'),
                            field(cells,23,'Bolt length in mm from Word',[row[4].fact],'source'),
                            {...field(cells,24,nominal.rule,[row[4].fact],inch?(nominal.preset?'rule':'input'):'unresolved'),...(nominal.reference?{reference:nominal.reference}:{})},
                            field(cells,25,'Bolt count from Word',[row[1].fact],'source'),field(cells,26,'Full MESC in Word',[fact],'source'),
                            field(cells,28,x?'Word studbolt material':'Word material not uniquely resolved',x?x.facts:[],x?(x.facts.length>1?'derived':'source'):'unresolved')];
                        rows.push({key,cells,at,fields,context:x?{table:x.table,row:x.i+1,section:m.section}:null,
                            direct:fields.filter(f=>f.basis==='source').flatMap(f=>f.sources),derived:{incompleteBoltset:true,
                                title:m.titleFact,variantCode:{value:null,authority:'unresolved'},boltLengthIn:{...nominal,millimetres:row[4].fact},
                                npsRule:'family-profile-dn-nps/v1',rating:rating.source,corrosion:corrosion.source,inchesPlaces}});
                        continue;
                    }
                    if(variant?.error){issue(variant.error);continue;}
                    if(variant?.reference&&materialDefs.length!==1){
                        issue('Imported Word studbolt code '+part+' does not identify a unique selected Word definition.');continue;
                    }
                    if(!boltCode(assigned)||!codeUnique||!boltCode(part)||!boltCode(exportPart)||materialDefs.length!==1){
                        issue(!boltCode(assigned)||!codeUnique?(compact?'Enter distinct CAPS codes for the flange and blind/spacer groups.':'Enter a unique CAPS variant code for this Word title.'):
                            'Enter the exact Word studbolt short name with a unique definition and material.');continue;
                    }
                    const key=boltKey(family,m.title,pipe,mesc);
                    if(classIssues.length){blockedByClass.push({at,key,source:fact??null});continue;}
                    const x=materialDefs[0], rawMaterial=x.material;
                    const cells=[identity.classId,classMaterial,Number(corrosion.sourceMm),corrosion.outputInches,rating.rating,identity.classRevision,
                        exportPart,assigned,null,val(x.row,1),m.title,group,null,null,null,null,null,null,null,null,
                        +pipe,npsByDn[pipe],diameter,+mm,inch,+count,mesc,null,rawMaterial,null];
                    const direct=[identity.sources.classId,identity.sources.classRevision,materialCell.headingFact,
                        x.row[0].fact,x.row[1].fact,x.row[3].fact,m.titleFact,...[0,1,2,4,5].map(j=>row[j].fact)]
                        .filter(f=>f&&f.raw&&(normalize(f.raw)===f.raw||f===x.row[3].fact));
                    const reviewedCodeRef=compact?boltProfile.evidence?.[JSON.stringify(['codes',m.group])]?.reference:null;
                    const reviewedLengthRef=reviewLength?boltProfile.evidence?.[JSON.stringify(['lengths',Number(mm)])]?.reference:null;
                    const lengthReference=nominal.reference??reviewedLengthRef;
                    const fields=[
                        ...commonFields(cells,identity,materialCell.headingFact,rating,corrosion),
                        field(cells,6,exportPart===part?'Selected Word studbolt short name':'Explicit CAPS short-name override',[x.row[0].fact],exportPart===part?'source':'input'),
                        {...field(cells,7,variant?.origin==='bolt-mapping-table'?'CAPS mapping table selection':variant?.reference?'CSV master CAPS variant code':'User-supplied CAPS variant code',[m.titleFact],'input'),
                            ...(variant?.reference?{reference:variant.reference,importRecord:variant.importRecord,masterKey:variant.masterKey}:reviewedCodeRef?{reference:reviewedCodeRef}:{})},
                        field(cells,9,'Word studbolt description',[x.row[1].fact],'source'),
                        field(cells,10,'Word boltset variant title',[m.titleFact],'source'),
                        field(cells,20,'Pipe DN from Word',[row[0].fact],'source'),
                        field(cells,21,'DN/NPS lookup',[row[0].fact]),
                        field(cells,22,'Bolt diameter in inches from Word',[row[2].fact],diameter===val(row,2)?'source':'derived'),
                        field(cells,23,'Bolt length in mm from Word',[row[4].fact],'source'),
                        {...field(cells,24,nominal.rule,[row[4].fact],inch?(nominal.preset?'rule':'input'):'unresolved'),
                            ...(lengthReference?{reference:lengthReference}:{})},
                        field(cells,25,'Bolt count from Word',[row[1].fact],'source'),
                        field(cells,26,'Full MESC in Word',[fact],'source'),
                        field(cells,28,'Word studbolt material',x.facts,x.facts.length>1?'derived':'source')
                    ];
                    rows.push({key,cells,at,fields,context:{table:x.table,row:x.i+1,section:m.section},direct,derived:{
                        title:m.titleFact,titleTable:m.titleTable,headerTable:m.headerTable,headers:m.headers,
                        ...(m.mappingTitle&&m.mappingTitle!==m.title?{headingMatch:{raw:m.title,subgroup:m.mappingTitle,mode:m.matchedHeading}}:{}),
                        ...(compact?{compactKey:compactKey(m.group,pipe,count,diameter,mm,mesc),group:m.group,
                            sourceShort:part}:{}),
                        variantCode:{value:assigned,authority:variant?.origin??(variant?.reference?'imported master':'user profile'),...(variant?.reference?variant:{})},boltLengthIn:{...nominal,
                            millimetres:row[4].fact},npsRule:'family-profile-dn-nps/v1',
                        rating:rating.source,corrosion:corrosion.source,inchesPlaces}});
                }
                continue;
            }
            const within=(x,d)=>x.lo<=+d&&x.hi>=+d;
            if(m.kind==='thermowell'){
                for(const [i,row] of grid.slice(m.start).entries()){
                    const length=val(row,0), mesc=val(row,1), codeFact=cell(row,1)?.fact;
                    const at={table:m.number,row:m.start+i+1,column:2,section:m.section,dn:m.size};
                    if(row.length!==2||!dn(length)||!/^\d{10}$/.test(mesc)||m.length!==null&&m.length!==Number(length)){
                        issues.push({...at,source:codeFact??null,reason:'Expected a positive length in mm, a ten-digit MESC and agreement with any length stated in the title.'});
                        continue;
                    }
                    if(m.nps!==null&&canonicalNps(m.nps)!==canonicalNps(npsByDn[m.size])){
                        issues.push({...at,source:m.titleFact,reason:'The NPS stated in the thermowell title conflicts with the DN/NPS profile.'});
                        continue;
                    }
                    const compact=m.dialect===compactThermowellDialect, stemLength=cell(row,0)?.fact;
                    const scoped=definitions.filter(x=>x.lo===m.size&&x.hi===m.size&&
                        (compact?x.dialect===m.dialect&&m.definitionIds.includes(x.id):x.dialect!==compactThermowellDialect));
                    const matching=scoped.filter(x=>compact?x.length===+length:
                        x.desc.toLowerCase()===m.title.toLowerCase());
                    const generic=compact?scoped.filter(x=>x.length===null&&x.desc.toLowerCase()===m.title.toLowerCase()):[];
                    const uniquePhysical=grid.slice(m.start).filter(r=>val(r,0)===length).length===1&&
                        grid.slice(m.start).filter(r=>val(r,1)===mesc).length===1;
                    const canConfirm=compact&&!matching.length&&generic.length===1&&!generic[0].logical?.ambiguous.length&&uniquePhysical&&Boolean(codeFact?.id&&stemLength?.id);
                    const id=canConfirm?JSON.stringify([source.revision,codeFact.id,m.size,+length,mesc,generic[0].from[3]?.fact?.id]):null;
                    const entered=id&&Object.hasOwn(selection.thermowellInputs??{},id)?selection.thermowellInputs[id]:null;
                    const code=normalize(entered?.code),reference=normalize(entered?.reference);
                    const input=entered?.confirmed===true&&boltCode(code)&&reference&&reference.length<=240?{code,reference}:null;
                    // The generic Word row is not a made-up length-specific code.
                    // Apply it automatically only when the heading, exact DN, definition and physical MESC are all source-linked.
                    // A repeated MESC anywhere in the authorized thermowell source cannot acquire eligibility by filtering.
                    const globalMescUses=compact&&!matching.length?discovery.matrices.thermowell.reduce((n,v)=>
                        n+(discovery.tables.get(v.id)??[]).slice(v.start).filter(r=>val(r,1)===mesc).length,0):0;
                    const candidates=canConfirm&&source.structure?.provenanceMode==='audited-docx'&&source.revision&&source.htmlSha256&&
                        generic[0].from.every(c=>c.fact?.id&&source.ledger.has(c.fact.id))&&
                        [m.titleFact,codeFact,stemLength].every(f=>f?.id&&source.ledger.has(f.id))&&globalMescUses===1;
                    const genericKey=candidates?JSON.stringify([source.revision,source.htmlSha256,id,
                        generic[0].from[0].fact.id,generic[0].short,m.titleFact.id,stemLength.id]):null;
                    const genericProposal=genericKey?{key:genericKey,code:generic[0].short,
                        codeSource:generic[0].from[0].fact,definitionSource:generic[0].from[1].fact,
                        materialSource:generic[0].from[3].fact,rangeSource:generic[0].from[2].fact,wordSha:source.revision,
                        htmlSha:source.htmlSha256,policy:'Unique generic Word DN definition applies to every explicitly listed length without a named definition',authority:'automatic-exact-source-rule/v1'}:null;
                    // Owner clarified the meaning of a DN-only definition: it is the source
                    // definition for every explicitly listed length unless a named one exists.
                    // Re-evaluate the qualified source on every conversion, never a saved approval.
                    const automaticGeneric=genericProposal&&!input?genericProposal:null;
                    thermowellReview.push({id,at,mesc,length:+length,title:m.title,titleFact:m.titleFact,stemLength,codeFact,
                        materialFact:(matching.length===1?matching[0]:generic.length===1?generic[0]:null)?.from[3]?.fact,
                        definitionFact:matching.length===1?matching[0].from[0]?.fact:null,
                        short:matching.length===1?matching[0].short:null,conflicting:matching.length>1,input,
                        ...(genericProposal?{genericProposal,automaticGeneric:!!automaticGeneric}:{})});
                    const namedOverlap=compact&&matching.length>1&&source.revision&&source.htmlSha256&&
                        codeFact?.id&&[m.titleFact,stemLength,codeFact].every(f=>f?.id&&source.ledger?.has(f.id))&&matching.every(x=>x.from.slice(0,4).every(c=>c.fact?.id&&source.ledger?.has(c.fact.id))&&!x.logical?.ambiguous.length);
                    const genericOverlap=compact&&!matching.length&&generic.length>1&&uniquePhysical&&globalMescUses===1&&
                        source.revision&&source.htmlSha256&&codeFact?.id&&[m.titleFact,stemLength,codeFact].every(f=>f?.id&&source.ledger?.has(f.id))&&generic.every(x=>x.from.slice(0,4).every(c=>c.fact?.id&&source.ledger?.has(c.fact.id))&&!x.logical?.ambiguous.length);
                    if(compact&&matching.length!==1&&!input&&!automaticGeneric&&!namedOverlap&&!genericOverlap){
                        issues.push({...at,stemLengthMm:+length,mesc,code:'thermowell-short-code-unresolved',
                            source:codeFact??null,notExported:[stemLength,codeFact,m.titleFact,
                                ...matching.flatMap(x=>[x.from[0]?.fact,x.from[1]?.fact])].filter(Boolean),
                            reason:(matching.length?'Conflicting Word short-code definitions':
                                generic.length>1?'Multiple generic Word short-code definitions match the DN and heading':
                                generic.length===1&&!uniquePhysical?'Repeated length or MESC in the Word table prevents a unique generic mapping':
                                globalMescUses>1?'Repeated Word MESC prevents an automatic generic short code':
                                'No length-specific Word short code')+' for the '+length+' mm thermowell; held from CSV.'});
                        continue;
                    }
                    const resolved=input?[{...generic[0],short:input.code,desc:m.title+' L='+length+' mm'}]:
                        automaticGeneric?[generic[0]]:genericOverlap?generic:matching;
                    emit({m,at,d:String(m.size),mesc,matching:resolved,thermowellInput:input,thermowellGeneric:automaticGeneric,
                        codeFact,descriptionFact:compact?resolved[0]?.from[1]?.fact:m.titleFact,
                        runFact:compact?m.titleFact:null,derivation:{title:m.titleFact,titleTable:m.titleTable,
                            headers:m.headers,headerTable:m.headerTable,stemLengthMm:Number(length),stemLength,
                            ...(compact?{dialect:m.dialect}:{})}});
                }
                continue;
            }
            const start=m.start??2, dnHeader=m.headerId?discovery.tables.get(m.headerId)[1]:grid[1];
            const scopeName=sourceScopes[family];
            const scope=scopeName?selection[scopeName+'Scope']?.[m.id]:null;
            if(scope&&(!Number.isInteger(scope.first)||!Number.isInteger(scope.last)||
                scope.first<start+1||scope.first>scope.last||scope.last>grid.length||
                (m.kind==='wide'?(!Array.isArray(scope.dns)||!scope.dns.length||
                    scope.dns.some(d=>!m.dns.map(String).includes(d))):
                    [scope.run,scope.branch].some(d=>d!=null&&(typeof d!=='string'||!dn(d)))))){
                issues.push({table:m.number,code:'invalid-'+scopeName+'-user-scope',reason:'Selected '+families[family].title+' row range or DN columns do not match the current Word table.'});
                continue;
            }
            for(const [i,row] of grid.slice(start).entries()){
                const expected=m.kind==='wide'?m.dns.length+2:m.first+m.components.length;
                if(row.length!==expected){
                    if(!bundleExcluded)issues.push({table:m.number,row:i+start+1,reason:'Matrix row width differs from its header.'});continue;
                }
                const description=val(row,0), stemRaw=val(row,1), wide=m.kind==='wide';
                if(m.dialect===socketPlugDialect&&description!==socketPlugDescription)continue;
                for(const [j,d] of (wide?m.dns:m.components).entries()){
                    const col=j+(wide?2:m.first), code=val(row,col), codeFact=cell(row,col)?.fact;
                    const at={table:m.number,row:i+start+1,column:col+1,section:m.section};
                    if(wide)at.dn=+d;
                    if(scope&&(at.row<scope.first||at.row>scope.last||(wide&&!scope.dns.includes(String(d))))){
                        excluded.push({...at,code:scopeName+'-user-scope',source:codeFact??null,reason:'Outside the selected '+families[family].title+' rows or DN columns.'});
                        continue;
                    }
                    const valveExcluded=valveIds&&(bundleExcluded||(valveDn!=null&&d!==valveDn));
                    if(code==='-'||(m.dialect&&code==='')){
                        if(!valveExcluded)excluded.push({...at,...(code===''?{code:'no-mesc-listed'}:{}),reason:code==='-'?'Explicit not-applicable marker':'Blank split matrix cell; no MESC listed'});
                        continue;
                    }
                    const issue=reason=>issues.push({...at,reason,source:codeFact??null});
                    if(wide){
                        const splitValve=m.dialect===splitValveDialect;
                        const splitMisc=m.dialect===splitMiscDialect;
                        const eligible=definitions.filter(x=>x.dialect===m.dialect&&within(x,d)&&
                            (!m.definitionIds||m.definitionIds.includes(x.id)));
                        let matching=eligible.filter(x=>x.desc===description), valveTypePrefixRecovery=null;
                        // Legacy Word may omit the leading valve type from its definition while preserving
                        // the complete type in the MESC matrix. Only recover an exact VLV suffix with
                        // one unused generic definition and one unmatched actual source occurrence.
                        const prefix=/^(?:GLOBE|GATE|CHECK|BALL|BUTTERFLY|PLUG|NEEDLE) (VLV .+)$/;
                        const suffix=family==='valves'&&!m.dialect&&hasButtWeld(description)?prefix.exec(description)?.[1]:null;
                        if(!matching.length&&suffix){
                            const generic=eligible.filter(x=>x.desc===suffix&&x.from[0]?.fact?.id&&x.from[1]?.fact?.id&&x.from[3]?.fact?.id);
                            const candidates=[];
                            for(const vm of discovery.matrices.valves.filter(v=>!v.dialect&&v.section===m.section&&v.kind==='wide'&&v.dns.includes(d))){
                                const vg=discovery.tables.get(vm.id), vc=vm.dns.indexOf(d)+2;
                                for(const [vi,vr] of vg.slice(vm.start??2).entries()){
                                    const vd=val(vr,0), vk=val(vr,vc);
                                    if(!vk||vk==='-'||!(vd===suffix||prefix.exec(vd)?.[1]===suffix))continue;
                                    if(eligible.some(x=>x.desc===vd&&x!==generic[0]))continue;
                                    candidates.push({id:vm.id,row:vi+(vm.start??2)+1,description:vd});
                                }
                            }
                            if(generic.length===1&&candidates.length===1&&candidates[0].id===m.id&&candidates[0].row===at.row&&cell(row,0)?.fact?.id){
                                matching=generic;valveTypePrefixRecovery={matrixDescription:description,definitionDescription:generic[0].desc,
                                    definitionSource:generic[0].from[1].fact,matrixSource:cell(row,0).fact,rule:'unique unmatched exact valve suffix in same section and DN'};
                            }
                        }
                        const alphaKey=splitValve?valveAlphaKey({stem:cell(row,1)?.fact,mesc:codeFact,
                            size:cell(dnHeader,col)?.fact},stemRaw,code,d):null;
                        const alphaApproved=alphaKey&&alphaAllowed.has(alphaKey);
                        if(!alphaApproved&&splitValve&&/^[A-Z0-9]{6}$/.test(stemRaw)&&/^[A-Z0-9]{4}$/.test(code)&&/[A-Z]/.test(stemRaw+code)){
                            issues.push({...at,code:'valve-alphanumeric-identifier',mesc:stemRaw+code,
                                component:matching.length===1?matching[0].short:null,source:codeFact??null,
                                notExported:[cell(row,0)?.fact,cell(row,1)?.fact,codeFact,cell(dnHeader,col)?.fact,
                                    ...(matching.length===1?[matching[0].from[3]?.fact,matching[0].trim]:[])].filter(Boolean),
                                reason:'Confirm the exact Word alphanumeric valve identifier; CAPS removes only the separator space.'});
                            continue;
                        }
                        const mesc=alphaApproved?stemRaw+code:wideMesc(stemRaw,code,m.dialect);
                        if(valveExcluded){
                            // Keep the precise source coordinate even when the whole bundle is excluded.
                            if(code)excluded.push({...at,code:'valve-user-scope',source:codeFact??null,
                                mesc,reason:bundleExcluded?
                                    'Outside the selected Valve source bundles.':'Outside the selected Valve export DN.'});
                            continue;
                        }
                        if(!description||!mesc){
                            issue('No exact ten-digit MESC from preserved stem and suffix.');continue;
                        }
                        emit({m,at,d,mesc,matching,
                            codeFact,descriptionFact:cell(row,0)?.fact,runFact:cell(dnHeader,col)?.fact,
                            derivation:{stem:cell(row,1)?.fact,suffix:codeFact,...(valveTypePrefixRecovery?{valveTypePrefixRecovery}:{}),...(alphaApproved?{valveAlphaApproval:'User selected this Word row',valveAlphaNormalization:{wordCode:stemRaw+' '+code,capsCode:mesc,rule:'Join exact stem and suffix without separator; no other character change'}}:{}),...(m.dialect?{dialect:m.dialect,
                                dnHeaderTable:m.headerTable,dnHeader:cell(dnHeader,col)?.fact,
                                scheduleTable:m.dialect==='split-pipe/v1'||m.dialect==='split-fittings/v1'?scheduleScope?.number??null:null,
                                ...(m.dialect==='split-flanges/v1'?{scheduleRule:'No schedule specified in split flange matrix'}:{}),
                                ...(splitMisc?{scheduleRule:'No schedule specified in split Miscellaneous matrix'}:{})}:{})}});
                        continue;
                    }
                    const branch=val(row,m.branch), pair=m.kind==='pair';
                    const lo=val(row,pair?m.run:m.min), hi=val(row,pair?m.run:m.max);
                    const separator=val(row,pair?1:2);
                    if(!/^\d{10}$/.test(code)||![branch,lo,hi].every(dn)||+hi<+lo||
                        (pair?!/^[x×]$/i.test(separator):m.dialect===splitBranchDialect?!/^[-\u2011]$/.test(separator):separator!=='-')){
                        issue('Invalid preserved MESC, separator, or branch/run DN values.');continue;
                    }
                    const expand=lo!==hi;
                    const outside=run=>excluded.push({...at,...(run==null?{}:{dn:+run}),branchDn:+branch,
                        code:scopeName+'-user-scope',source:codeFact??null,reason:'Outside the selected Run DN or Branch DN.',
                        ...(expand?{runMin:+lo,runMax:+hi}:{})});
                    if(scope&&(scope.branch!=null&&scope.branch!==branch||scope.run!=null&&(+scope.run<+lo||+scope.run>+hi))){
                        outside(expand?null:lo);continue;
                    }
                    if(expand&&!selection.expandRanges){issue('Run range needs explicit expansion using the selected DN schedule table.');continue;}
                    const safeSeries=m.dialect===splitBranchDialect
                        ?scheduleScope&&splitScheduleForReducing(scheduleScope,m)?listedSizes:new Map():schedule;
                    const runs=expand?[...safeSeries.keys()].filter(x=>+x>=+lo&&+x<=+hi).sort((a,b)=>+a-+b):[lo];
                    if(!runs.length||expand&&(!runs.includes(lo)||!runs.includes(hi))){
                        issue('The selected DN series does not contain both run range endpoints.');continue;
                    }
                    if(expand&&scope?.run!=null&&!runs.includes(scope.run)){
                        issue('Selected Run DN '+scope.run+' is not listed in the Word DN series for this range. No pair was generated.');
                        continue;
                    }
                    for(const run of runs){
                        if(scope?.run!=null&&scope.run!==run){outside(run);continue;}
                        if(+branch>=+run){issue('Branch DN must be smaller than run DN for this reducing profile.');continue;}
                        if(expand&&selection.mescExpandRanges===true){
                            const entries=scheduleRows.get(run)??[];
                            rangePlans.push({at:{...at,dn:+run,branchDn:+branch},dnFact:entries[0]?.dnFact,
                                unique:entries.length===1,table:scheduleScope?.number??null});
                        }
                        emit({m,at:{...at,dn:+run,branchDn:+branch},d:run,branch,mesc:code,
                            matching:definitions.filter(x=>x.dialect===m.dialect&&x.short===d&&within(x,run)&&
                                (!standaloneReducing(m)||m.definitionIds.includes(x.id))&&
                                (m.dialect!==splitReducingDialect||x.desc===splitReducingCodes[d])),codeFact,
                            runFact:!expand?cell(row,pair?m.run:m.min)?.fact:null,branchFact:cell(row,m.branch)?.fact,
                            derivation:{componentHeader:cell(grid[0],col)?.fact,...(standaloneReducing(m)?
                                {dialect:m.dialect,scheduleTable:scheduleScope?.number??null}:{}),
                                expandedDns:expand?(m.dialect===splitBranchDialect?[listedSizes.get(run)].filter(Boolean):
                                    schedule.get(run)?.map(witness=>witness.dnFact)):null,
                                runRange:pair?null:{min:cell(row,m.min)?.fact,max:cell(row,m.max)?.fact,
                                    expanded:expand,seriesTable:scheduleScope?.number??null}}});
                    }
                }
            }
        }

        if(family==='standard'&&discovery.instrumentBolts?.length){
            const definitions=instrumentDefinitions(discovery,selection);
            for(const g of discovery.instrumentBolts){
                const u=g.uses[0],at={table:u.table,row:u.row,column:3,dn:Number(g.dn)};
                const useFacts=g.uses.flatMap(x=>[x.headingFact,x.countFact,x.codeFact]).filter(f=>f?.id);
                const catalogue=selection.instrumentCatalogue?.[g.key];
                const picked=catalogue?.error?catalogue:instrumentDecision(g,catalogue??selection.instrumentInputs?.[g.key],definitions);
                if(picked.error){issues.push({...at,code:'instrument-boltset-input',mesc:g.mesc,
                    reason:picked.error,source:u.codeFact,notExported:useFacts});continue;}
                const {size,mm,diameter,code,ref,definition:x,declared}=picked;
                const allOtherCodes=[...Object.values(selection.boltCodes??{}),...Object.values(boltProfile.codes??{}),
                    ...Object.values(policy.variantMaster??{}).filter(x=>x.family===family&&x.classId===String(identity?.classId)&&x.revision===identity?.classRevision).map(x=>x.variantCode)];
                if(allOtherCodes.includes(code)){issues.push({...at,code:'instrument-boltset-input',mesc:g.mesc,
                    reason:'Enter a distinct CAPS code for the instrument boltset variant.',source:u.codeFact,notExported:useFacts});continue;}
                const key=boltKey(family,instrumentTitle,size,g.mesc);
                if(classIssues.length){blockedByClass.push({at,key,source:u.codeFact});continue;}
                const nominal=catalogue?.confirmed?{value:catalogue.nominal,rule:'Instrument CSV master nominal bolt length',reference:ref}:
                    resolveNominal(mm,policy,(selection.boltLengths??{})[mm]);
                const cells=[identity.classId,classMaterial,Number(corrosion.sourceMm),corrosion.outputInches,rating.rating,identity.classRevision,
                    x.short,code,null,u.descriptionFact.raw,instrumentTitle,group,null,null,null,null,null,null,null,null,
                    +size,npsByDn[size],diameter,+mm,nominal.value,+g.count,g.mesc,null,x.mat,null];
                const materialFacts=x.facts.filter(f=>f?.id);
                const dimensions=declared?g.matches:[];
                const dnFacts=size===g.dn?g.uses.map(v=>v.headingFact):[];
                const sharedField=(index,rule,facts)=>({...field(cells,index,rule,facts,'input'),reference:ref,
                    ...(catalogue?.confirmed?{importRecord:catalogue.masterRecord,masterKey:catalogue.masterKey}:{})});
                const fields=[...commonFields(cells,identity,materialCell.headingFact,rating,corrosion),
                    field(cells,6,'Selected exact Word studbolt definition',[x.facts[0]],'source'),
                    sharedField(7,catalogue?.confirmed?'Instrument CSV master CAPS variant code':'Explicit CAPS instrument variant code',[]),
                    field(cells,9,'Word assembly item description',g.uses.map(v=>v.descriptionFact),'source'),
                    field(cells,10,'Instrument lap flange boltset variant',g.uses.map(v=>v.headingFact),'rule'),
                    sharedField(20,dnFacts.length?'Confirmed instrument connection DN':'Referenced pipe DN',dnFacts),
                    field(cells,21,'DN/NPS lookup',dnFacts),
                    sharedField(22,declared?'Confirmed diameter suggested from matching Word MESC':'Referenced bolt diameter',dimensions.map(v=>v.diameterFact)),
                    sharedField(23,declared?'Confirmed metric length suggested from matching Word MESC':'Referenced metric bolt length',dimensions.map(v=>v.mmFact)),
                    {...field(cells,24,nominal.rule,dimensions.map(v=>v.mmFact),nominal.value?(nominal.preset?'rule':'input'):'unresolved'),
                        ...(nominal.reference?{reference:nominal.reference}:{})},
                    field(cells,25,'Stud count from instrument assembly, not dimensional table',g.uses.map(v=>v.countFact),'source'),
                    field(cells,26,'Full MESC from instrument assembly',g.uses.map(v=>v.codeFact),'source'),
                    field(cells,28,'Selected Word studbolt material',[x.facts[2]],'source')];
                rows.push({key,at,cells,fields,context:{table:x.table,row:x.row},direct:[...materialFacts,...g.uses.flatMap(v=>
                    [v.descriptionFact,v.countFact,v.codeFact])].filter(f=>f?.id),
                    derived:{instrument:true,assemblyUses:g.uses,dimensionalEvidence:dimensions,boltLengthIn:nominal,reference:ref}});
            }
        }

        const keys=new Map();
        for(const r of [...rows,...blockedByClass])keys.set(r.key,(keys.get(r.key)||0)+1);
        const unique=r=>{
            if(keys.get(r.key)===1)return true;
            issues.push({...r.at,reason:'Duplicate component, sizes and MESC in selected matrices.',key:r.key,
                source:r.source,notExported:r.direct});return false;
        };
        let accepted=rows.filter(unique);
        const waitingForClass=blockedByClass.filter(unique);
        if(family==='standard'&&boltProfile.consolidate){
            const groups=new Map(), output=[];
            for(const r of accepted){
                const key=r.derived.compactKey;
                if(!key){output.push(r);continue;}
                if(!groups.has(key))groups.set(key,[]);
                groups.get(key).push(r);
            }
            for(const [key,variants] of groups){
                if(variants.length===1){output.push(variants[0]);continue;}
                const picks=variants.filter(r=>r.cells[10]===boltProfile.labels?.[key]);
                if(picks.length!==1){
                    for(const r of variants)issues.push({...r.at,code:'bolt-label-input',mesc:r.cells[26],
                        reason:'Choose the CAPS label for this grouped bolt specification.',notExported:r.direct});
                    continue;
                }
                const row=picks[0], aliases=variants.filter(r=>r!==row);
                row.derived.groupedVariants=variants.map(r=>({at:r.at,title:r.cells[10],source:r.derived.title}));
                const physical=[20,22,23,25,26];
                row.direct.push(...aliases.flatMap(r=>r.fields.filter(f=>physical.includes(f.index)).flatMap(f=>f.sources)));
                const labelField=row.fields.find(f=>f.index===10);
                if(labelField)labelField.supporting=aliases.map(r=>({label:'Other Word connection variant',value:r.cells[10],source:r.derived.title}));
                for(const j of physical){
                    const f=row.fields.find(f=>f.index===j);
                    if(f)f.sources.push(...aliases.flatMap(r=>r.fields.find(x=>x.index===j)?.sources??[]));
                }
                output.push(row);
            }
            accepted=output;
        }
        const draftKeys=new Map();
        for(const row of draftRows)draftKeys.set(row.key,(draftKeys.get(row.key)??0)+1);
        const draft=draftRows.filter(row=>!keys.has(row.key)&&draftKeys.get(row.key)===1);
        return {family,columns,accepted,issues,excluded,waitingForClass,corrosion,revision:identity.classRevision,
            ...(family==='reducing'?{draftRows:draft,rangePlans}:{}),
            ...(family==='thermowell'?{thermowellReview}:{}),
            classId:identity.classId,wordSha:source.revision,htmlSha:source.htmlSha256,
            selection:{...selection,inchesPlaces},branchScheduleNeeds:[...branchScheduleNeeds.values()],profile:policyVersion,exportPolicy:policy};
    }
    // Use physical identity, not MESC alone or a family's display label.
    // Keep bolt variants independent even if the source reuses a MESC.
    function batchIdentity(family,row){
        const c=row.cells;
        if(isBoltFamily(family))return JSON.stringify(['bolt',...JSON.parse(row.key)]);
        return JSON.stringify(['component',c[6],c[12],c[14]??null,c[26]]);
    }
    // Advisory source identity check across physical Word catalogue and assembly
    // roles, not an inferred MESC substitution. Only positive, disjoint category
    // labels participate; unknown abbreviations are deliberately not classified.
    function sourceComponentRole(value){
        const x=normalize(value).toLowerCase();
        if(/^gasket\b/.test(x))return 'gasket';
        if(/^pipe(?:$|\s+(?:l\s*=|smls?\b|wld\b|seamless\b|welded\b|be\b|pe\b))/.test(x))return 'pipe';
        if(/^(?:wn|welding neck|blind|lap joint|slip on|socket weld|threaded)\s+flang(?:e|es)\b|^flang(?:e|es)\b/.test(x))return 'flange';
        if(/^thermowell\b/.test(x))return 'thermowell';
        if(/^(?:studbolt|stud bolt|boltset|bolt set)\b/.test(x))return 'bolt';
        if(/^(?:(?:gate|ball|globe|check|plug|butterfly)\s+)?valve\b/.test(x))return 'valve';
        if(/^(?:elbow|tee|reducer|cap|coupling)\b/.test(x))return 'fitting';
        return null;
    }
    function sourceDiscrepancies(source,discovery){
        const structure=source.structure;
        if(structure?.provenanceMode!=='audited-docx'||!Array.isArray(structure.blocks)||!Array.isArray(structure.occurrences)||!Array.isArray(structure.assemblyUses)||!source.revision||!source.htmlSha256)return [];
        const facts=(row,i,id)=>{const f=cell(row,i)?.fact,l=source.ledger?.get(f?.id);
            return id&&f?.id===id&&l?.kind==='cell'&&l.status==='preserved'&&l.part==='word/document.xml'?f:null;};
        const numeric=x=>/^\d{10}$/.test(x), digits=x=>normalize(x).replace(/\s/g,'');
        const blocks=new Map(structure.blocks.map(b=>[b.tableId,b])), slots=new Set(), uses=new Map(), catalogue=new Map(), bolts=new Map();
        const put=(map,key,record)=>{const a=map.get(key)??[];a.push(record);map.set(key,a);};
        const at=o=>({table:o.table,row:o.row,column:o.column??3});
        for(const o of structure.occurrences){
            if(!o.trusted||slots.has(o.cellId))continue;
            const row=discovery.tables.get(o.tableId)?.[o.row-1], b=blocks.get(o.tableId);
            const code=facts(row,o.column-1,o.cellId);
            if(!code||normalize(code.raw)!==normalize(o.raw))continue;
            if(o.kind==='wide-mesc'&&b?.kind==='wide-mesc'){
                const stem=facts(row,1,o.stemCellId),desc=facts(row,0,o.descriptionCellId),role=sourceComponentRole(desc?.raw);
                if(!stem||!desc||!role||!/^\d{6}$/.test(digits(stem.raw))||!/^\d{4}$/.test(digits(code.raw)))continue;
                const mesc=digits(stem.raw)+digits(code.raw);
                slots.add(o.cellId);put(catalogue,mesc,{at:at(o),description:desc.raw,role,code,stem,descriptionSource:desc});
            }else if(o.kind==='boltset'&&b?.kind==='boltset'&&validBoltRow(row)&&numeric(digits(code.raw))){
                const all=[0,1,2,3,4].map((i)=>facts(row,i,o.dimensionIds?.[i]));
                const title=discovery.tables.get(b.titleTableId)?.[0]?.[0]?.headingFact;
                if(all.some(x=>!x)||!title?.id||title.id!==b.titleId||source.ledger?.get(title.id)?.status!=='preserved'||!boltInch(all[2].raw))continue;
                slots.add(o.cellId);put(bolts,digits(code.raw),{at:at(o),title:title.raw,dn:normalize(all[0].raw),quantity:normalize(all[1].raw),
                    diameter:boltInch(all[2].raw),lengthMm:normalize(all[4].raw),code,titleSource:title,dimensionSources:all});
            }
        }
        for(const u of structure.assemblyUses){
            if(slots.has(u.cellId)||blocks.get(u.tableId)?.kind!=='assembly-use')continue;
            const row=discovery.tables.get(u.tableId)?.[u.row-1], code=facts(row,2,u.cellId), desc=facts(row,0,u.descriptionCellId),qty=facts(row,1,u.quantityCellId);
            if(!code||!desc||!qty||normalize(code.raw)!==normalize(u.raw)||normalize(desc.raw)!==normalize(u.description)||
                normalize(qty.raw)!==normalize(u.quantity)||!numeric(digits(code.raw))||!dn(normalize(qty.raw)))continue;
            // Keep all exact physical uses (including neutral descriptions). Compare only positive roles.
            slots.add(u.cellId);put(uses,digits(code.raw),{at:at(u),description:desc.raw,role:sourceComponentRole(desc.raw),
                quantity:normalize(qty.raw),code,descriptionSource:desc,quantitySource:qty});
        }
        const issues=[];
        for(const [mesc,rows] of bolts){
            if(new Set(rows.map(x=>x.diameter+'|'+x.lengthMm)).size>1)
                issues.push({kind:'bolt-dimension-conflict',mesc,severity:'warning',uses:rows,
                    message:'Same Word MESC has different bolt diameter or length. Preserve distinct assembly variants; verify catalogue identity from authoritative source.'});
        }
        for(const [mesc,rows] of uses){
            const witnesses=catalogue.get(mesc)??[], roles=new Set([...rows,...witnesses].map(x=>x.role).filter(Boolean));
            if(roles.size<2)continue;
            const catRoles=new Set(witnesses.map(x=>x.role)), differing=catRoles.size===1?rows.filter(x=>x.role&&!catRoles.has(x.role)):[];
            // At least two positive roles, not just differing spelling, count or attachment context.
            issues.push({kind:'assembly-category-conflict',mesc,severity:'warning',uses:rows,catalogue:witnesses,differing,
                message:'Same Word MESC has mutually different component categories in assembly use or catalogue. Retain source records; verify BOM identity before changing any code.'});
        }
        return issues;
    }

    // Use the normal CAPS receiving identity, not a MESC-only key.
    // When several physical uses target one identity, retain and hold them.
    function mescBatch(source,discovery,selections,inchesPlaces,settings){
        const entries=[],groups=new Map(),accepted=[],exports=[],conflicts=[];let thermowellReview=[];
        const position=r=>JSON.stringify([r.runRange?rangePositionKey(r.at):physicalMescKey(r.at),r.kind??null,r.wordCode]);
        for(const family of mescFirstFamilies){
            const selection=selections[family]??{matrixIds:[],contextIds:[]};
            const result=mescFirst(source,discovery,family,selection,inchesPlaces,settings);
            if(family==='thermowell')thermowellReview=result.thermowellReview??[];
            const full={...selection,matrixIds:discovery.matrices[family].map(m=>m.id),valveDn:null};
            for(const name of Object.values(sourceScopes))delete full[name+'Scope'];
            const selected=new Set(result.rows.map(position));
            // A grouped instrument row represents each exact Word occurrence, not just its seed.
            for(const row of result.rows)for(const use of row.instrumentUses??[])
                selected.add(position({...row,at:{...row.at,table:use.table,row:use.row}}));
            // A bad selection is a review issue, not a claim that every
            // occurrence was intentionally excluded.
            const invalid=result.notes.some(n=>n.includes('invalid saved'));
            const outside=invalid?[]:mescBasis(discovery,family,full,source).rows.filter(r=>!selected.has(position(r)))
                .map(r=>({...r,status:'excluded',reason:'Outside the selected Word matrix or DN/row scope.'}));
            const rows=result.rows.map(row=>({...row,family}));
            const byCells=new Map(rows.filter(r=>r.status==='ready'||r.status==='incomplete').map(r=>[r.cells,r]));
            if(byCells.size!==result.accepted.length||result.accepted.some(row=>!byCells.has(row.cells)))
                throw Error('Qualified CAPS rows no longer match their Word occurrences.');
            for(const output of result.accepted){
                const id=JSON.stringify([output.cells[0],output.cells[5],batchIdentity(family,output)]);
                if(!groups.has(id))groups.set(id,[]);
                groups.get(id).push({family,output,seed:byCells.get(output.cells)});
            }
            entries.push({family,rows:[...rows,...outside.map(row=>({...row,family}))],notes:result.notes});
        }
        for(const [identity,group] of groups){
            if(group.length>1){
                const same=group.every(r=>JSON.stringify(r.output.cells)===JSON.stringify(group[0].output.cells));
                const reason=same?'Several Word occurrences target the same CAPS identity; none was silently merged.':
                    'Different CAPS values target the same identity; every conflicting row was held.';
                for(const r of group)Object.assign(r.seed,{status:'held',reason});
                conflicts.push({identity,kind:same?'duplicate':'conflict',sources:group.map(r=>({
                    family:r.family,mesc:r.seed.mesc,at:r.seed.at,evidence:r.seed.evidence,cells:r.output.cells
                }))});
                continue;
            }
            const {family,output,seed}=group[0];
            const csvRecord=accepted.length+2; // record 1 is the CSV header
            seed.csvRecord=csvRecord;
            accepted.push(output);
            exports.push({csvRecord,family,mesc:seed.mesc,at:seed.at,evidence:seed.evidence,context:seed.context,fields:seed.fields,
                ...(seed.status==='incomplete'?{status:'incomplete',incompleteFields:seed.incompleteFields}:{}),
                ...(seed.expandedRun?{expandedRun:seed.expandedRun,runRange:seed.runRange}:{}),
                ...(seed.valveAlphaNormalization?{valveAlphaNormalization:seed.valveAlphaNormalization}:{}),
                ...(seed.definitionReview?{definitionReview:seed.definitionReview}:{}),
                ...(seed.nominalReview?{nominalReview:seed.nominalReview}:{}),
                ...(seed.lapUses?{lapUses:seed.lapUses}:{}),
                ...(seed.instrumentUses?{instrumentUses:seed.instrumentUses,catalogueSource:seed.catalogueSource}:{})});
        }
        const totals={ready:0,incomplete:0,held:0,excluded:0,notes:0};
        for(const entry of entries){
            entry.counts={ready:0,incomplete:0,held:0,excluded:0};
            for(const row of entry.rows)entry.counts[row.status]++;
            totals.ready+=entry.counts.ready;totals.incomplete+=entry.counts.incomplete;totals.held+=entry.counts.held;totals.excluded+=entry.counts.excluded;totals.notes+=entry.notes.length;
        }
        const discrepancies=sourceDiscrepancies(source,discovery);
        return {columns,accepted,exports,entries,totals,conflicts,thermowellReview,sourceDiscrepancies:discrepancies,partial:totals.held>0||totals.incomplete>0||totals.notes>0||discrepancies.length>0};
    }

    // Read-only partition of the current consolidated result. A row belongs to
    // exactly one review group; this creates no mapping decisions or export records.
    function mescReviewQueue(result){
        const groups=new Map(), notes=[];
        const position=x=>JSON.stringify([x.at?.table,x.at?.row,x.at?.column,x.wordCode??x.mesc,x.at?.dn,x.lengthMm??x.length]);
        const generic=new Set((result.thermowellReview??[]).filter(x=>x.genericProposal&&!x.automaticGeneric&&!x.input).map(position));
        const add=(key,label,action,row)=>{
            if(!groups.has(key))groups.set(key,{key,label,action,rows:[]});
            groups.get(key).rows.push(row);
        };
        for(const entry of result.entries){
            for(const note of entry.notes)notes.push({family:entry.family,note});
            for(const row of entry.rows){
                if(row.status==='ready'||row.status==='excluded')continue;
                if(row.status==='incomplete')add('incomplete:'+entry.family,families[entry.family].title+' – incomplete', 'family:'+entry.family,row);
                else if(row.nominalConflict)add('nominal','Saved nominal length / DB authority','nominal',row);
                else if(row.definitionReviewKey&&row.definitionCandidates?.length>1)add('definition','Overlapping Word definitions','definition',row);
                else if(row.rangePending)add('range','Unexpanded Word DN ranges','range',row);
                else if(row.valveAlphaKey)add('valve','Alphanumeric valve identifiers','valve',row);
                else if(row.kind==='thermowell'&&generic.has(position(row)))add('thermowell','Generic thermowell short codes','thermowell',row);
                else if(row.kind==='instrument-bolt')add('instrument','Instrument boltsets','instrument',row);
                else if(row.kind==='lap')add('lap','Lap-joint flange DN','lap',row);
                else if(row.dynamicProposal)add('dynamic','New component rules','dynamic',row);
                else add('other:'+entry.family,families[entry.family].title+' – other unresolved rows','family:'+entry.family,row);
            }
        }
        const order=['valve','definition','nominal','thermowell','range','instrument','lap','dynamic'];
        const rank=g=>order.includes(g.key)?order.indexOf(g.key):order.length;
        return {groups:[...groups.values()].sort((a,b)=>rank(a)-rank(b)||a.key.localeCompare(b.key)),notes,
            held:result.totals.held,incomplete:result.totals.incomplete,excluded:result.totals.excluded};
    }

    function consolidate(entries){
        const groups=new Map(), accepted=[], duplicates=[], conflicts=[];
        for(const {family,result} of entries){
            for(const row of result?.accepted??[]){
                const key=batchIdentity(family,row);
                if(!groups.has(key))groups.set(key,[]);
                groups.get(key).push({family,row});
            }
        }
        for(const [identity,group] of groups){
            const [first]=group, serialized=JSON.stringify(first.row.cells);
            const sources=group.map(({family,row})=>({family,key:row.key,at:row.at,context:row.context,fields:row.fields}));
            if(group.some(({row})=>JSON.stringify(row.cells)!==serialized)){
                conflicts.push({identity,sources,versions:group.map(({row})=>row.cells)});
                continue;
            }
            if(group.length>1)duplicates.push({identity,sources});
            accepted.push({...first.row,family:first.family,sources});
        }
        return {columns,accepted,duplicates,conflicts};
    }
    function draftExport(entries,ready){
        const reducing=entries.find(e=>e.family==='reducing')?.result;
        if(!reducing?.draftRows?.length)return null;
        // Do not reintroduce an identity already accepted, merged, or conflicted by the normal export.
        const existing=new Set(entries.flatMap(({family,result})=>(result?.accepted??[]).map(row=>batchIdentity(family,row))));
        const additional=reducing.draftRows.filter(row=>!existing.has(batchIdentity('reducing',row)));
        return additional.length?{columns,accepted:[...ready.accepted,...additional],additional:additional.length,draft:true}:null;
    }
    return {nominalReviewSchema,nominalMappingReview,dynamicPolicySchema:dynamicSchema,reducerSeriesHints,groupReducerSeriesHints,valvesNeedSchedule,benchmarkEvidence,savedCompactProfile,families,columns,discover,map,mescFirst,mescBasis,mescBatch,mescReviewQueue,sourceDiscrepancies,mescFirstFamilies,lapCatalogueKey,lapReferenceKey,lapReferenceChoice,exportPolicy,parseNominalMaster,nominalMasterColumns,parseVariantMaster,variantMasterColumns,variantMasterKey,compileBoltMappings,resolveBoltVariant,parseInstrumentMaster,instrumentMasterColumns,instrumentCatalogue,parseNominalReferencePairs,buildMasterDraft,compileMasterDraft,mergeReviewedMaster,draftExport,valveBundles,valveAlphaReview,sourceScopes,resolveNominal,explicitInches,nominalBoltLengths,npsByDn,isLapItem:lapItem,instrumentDecision,instrumentDefinitions,rowKey,inchPrecisions,corrosionDecision,miscSchedule,isSplitMiscDescription,isBoltFamily,boltFamilyForTitle,boltHeadingMatch,parseBoltShortNameReferences,boltShortNameOptions,boltKey,compactBoltGroup,compactBoltSource,compactKey,boltInch,missingBoltLengths,schedulesFor,consolidate,scheduleToken};
})();
