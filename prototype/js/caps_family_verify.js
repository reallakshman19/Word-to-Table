/* Reference-only reconciliation. No reference cells can feed the mapper. */
const CapsFamilyVerify = (() => {
    'use strict';
    const norm = v => String(v??'').trim().replace(/\s+/g,' ');
    const headings = CapsFamily.columns;
    const key = (family,row) => CapsFamily.isBoltFamily(family)?CapsFamily.boltKey(family,norm(row[10]),norm(row[20]),norm(row[26])):CapsFamily.rowKey(family,norm(row[6]),norm(row[12]),norm(row[14]),norm(row[26]));
    const valid = (family,row) => row.length===headings.length&&norm(row[6])&&/^[1-9]\d*$/.test(norm(row[CapsFamily.isBoltFamily(family)?20:12]))&&
        /^\d{10}$/.test(norm(row[26]))&&(family!=='reducing'||/^[1-9]\d*$/.test(norm(row[14])));
    const numColumns = new Set([0,2,3,4,12,14,20,23,24,25]);
    const optional = new Set([8,27,29]);
    function compare(result, reference){
        const wanted=CapsFamily.families[result.family].group;
        const local=new Map(result.accepted.map(r=>[r.key,r]));
        const expected=new Map(), invalid=[], otherScope=[], otherScopeKinds={bolting:0,alternative:0}, unclassified=[];
        for(const row of reference.rows){
            if(norm(row.cells[11])!==wanted)continue;
            if(CapsFamily.isBoltFamily(result.family)&&CapsFamily.boltFamilyForTitle(norm(row.cells[10]))!==result.family)continue;
            if(result.family==='flanges'&&/^LAP JOINT FLANGE(?:\s|$)/i.test(norm(row.cells[9]))){otherScope.push(row.number);continue;}
            if(result.family==='misc'){
                const desc=norm(row.cells[9]);
                const kind=norm(row.cells[7])||norm(row.cells[10])||desc==='Studbolt with nuts'?'bolting':
                    desc==='PLUG BOSSET SW X THRD'?'alternative':null;
                if(kind){otherScope.push(row.number);otherScopeKinds[kind]++;continue;}
                if(CapsFamily.miscSchedule(desc)===null){unclassified.push(row.number);continue;}
            }
            if(!valid(result.family,row.cells)||norm(row.cells[0])!==norm(result.classId)){invalid.push(row.number);continue;}
            const k=key(result.family,row.cells);
            if(!expected.has(k))expected.set(k,[]);
            expected.get(k).push(row);
        }
        const missing=[], extra=[], conflicts=[], unresolvedOptional=new Map(), revisionDifferences=new Map();
        let matched=0;
        for(const [k,items] of expected){
            const actual=local.get(k);
            if(items.length!==1){conflicts.push({key:k,referenceRows:items.map(r=>r.number),reason:'Duplicate reference key'});continue;}
            const row=items[0];
            if(!actual){missing.push({key:k,referenceRow:row.number});continue;}
            matched++;
            const differences=[];
            row.cells.forEach((value,i)=>{
                const a=norm(actual.cells[i]),b=norm(value);
                if(a===b||numColumns.has(i)&&a!==''&&b!==''&&Number(a)===Number(b))return;
                if(i===5){revisionDifferences.set(b,(revisionDifferences.get(b)||0)+1);return;}
                if(!a&&optional.has(i)){unresolvedOptional.set(headings[i],(unresolvedOptional.get(headings[i])||0)+1);return;}
                differences.push({field:headings[i],source:a,reference:b});
            });
            if(differences.length)conflicts.push({key:k,referenceRow:row.number,at:actual.at,differences});
        }
        for(const [k,r] of local)if(!expected.has(k))extra.push({key:k,at:r.at});
        return {matched,missing,extra,conflicts,invalid,otherScope,...(result.family==='misc'?{otherScopeKinds,unclassified}:{}),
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
        if(!rows.length||headings.some((v,i)=>norm(v).toLowerCase()!==norm(rows[0].cells[i]).toLowerCase()))
            throw Error('Reference headers do not match the 30-column CAPS profile.');
        return {rows:rows.slice(1).filter(r=>r.cells.some(Boolean)),sha256:await XYInventory.hash(bytes)};
    }
    return {read,compare};
})();