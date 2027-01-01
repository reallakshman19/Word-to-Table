/* Structural resolver for preserved Word HTML. Pure overlay: never edits or infers source values. */
const CapsHtmlResolver = (() => {
    'use strict';
    const norm=s=>String(s??'').trim().replace(/\s+/g,' ');
    const key=s=>norm(s).toLowerCase();
    const id=e=>e?.getAttribute('data-source-id')??null;
    const own=(e,kind)=>[...e.querySelectorAll(`[data-kind="${kind}"][data-source-id]`)]
        .filter(x=>x.parentElement.closest('[data-source-id]')===e);
    const raw=e=>own(e,'paragraph').map(p=>own(p,'text').map(t=>t.textContent).join('')).join('\n');
    const txt=(row,i)=>norm(row?.cells[i]?.raw);
    const tokens=row=>row?.cells.map(c=>key(c.raw))??[];
    const dn=s=>/^[1-9]\d{0,4}$/.test(s);
    const nonempty=s=>s&&!/^[-‐‑–—]+$/.test(s);
    const codes=s=>/^[A-Z0-9]{2,12}$/.test(s);
    const headingTypes=new Map([
        ['design limits','design'],['notes','notes'],['table of schedules','schedule'],['branch connections 90 degrees','branch-selection'],
        ['component material description','definitions'],['piping components','components'],['reducing/piping components','reducing'],
        ['reducing/branch components','reducing'],['bolting','bolting'],['assemblies','assemblies'],['alternative assemblies','alternative-assemblies'],
        ['alternative component material description','alternative-definitions'],['alternative piping components','alternative-components']
    ]);
    const familyNames=new Map([['pipe','pipe'],['pipes','pipe'],['flanges','flanges'],['fittings','fittings'],['reducing fittings','reducing'],['valves','valves'],['miscellaneous','misc'],['instruments','thermowell']]);
    const boltTitle=s=>/^(?:std|standard|coated)\s+bolt\s*set\b/i.test(s);
    const thermoTitle=s=>/^thermowell\b.*\bDN\s*[1-9]\d*\b/i.test(s);
    const assemblyTitle=s=>/\b(?:Fig\s*\.|Sketch\s*[-–]?\s*\d+\b)/i.test(s)&&/\bDN\s*\d+/i.test(s);
    const isSection=s=>headingTypes.has(key(s))||/^alternative (?:component material description|piping components|reducing\/.*components)\b/i.test(s);
    function sectionHeading(raw){
        const lines=String(raw??'').split(/[\r\n]+/).map(norm).filter(Boolean);
        if(!lines.length)return null;
        if(isSection(norm(raw)))return norm(raw);
        return isSection(lines[0])&&lines.slice(1).every(x=>/^\(.+\)$/.test(x))?lines[0]:null;
    }
    const headingKind=s=>headingTypes.get(key(s))??(/^alternative component material description\b/i.test(s)?'alternative-definitions':/^alternative piping components\b/i.test(s)?'alternative-components':'alternative-reducing');
    // Configurable primary-key grouping for recognized, fixed-width record tables.
    // A blank primary extends only the immediate logical record in the same column;
    // blank separators, new nonempty keys and uncertain grids terminate ownership.
    function keyedRows(rows,{width,primaryIndex=0,isKey=s=>Boolean(s)}={}){
        const records=[],unresolvedRows=[];let prior=null;
        const addFragment=(record,c,i,row,kind)=>{
            const fragment={cellId:c.id,row,column:i+1,raw:c.raw,kind};
            record.columns[i].fragments.push(fragment);
            if(kind==='continuation')record.continuationCellIds.push(c.id);
        };
        const unresolved=(r,j,reason)=>unresolvedRows.push({row:j+1,reason,cellIds:r.cells.filter(c=>norm(c.raw)).map(c=>c.id)});
        for(const [j,r] of rows.entries()){
            const values=r.cells.map(c=>norm(c.raw));
            if(values.every(x=>!x)){prior=null;continue;}
            // A merged/spanned heading is not a primary record or a continuation.
            // Unaligned, populated blank-key rows are preserved and warned, never attached.
            const safe=r.cells.length===width&&!r.gridBefore&&!r.gridAfter&&r.cells.every(c=>c.span===1&&!c.verticalMerge&&c.trusted);
            if(!safe){
                if(!values[primaryIndex]&&values.slice(1).some(Boolean))unresolved(r,j,'Blank-key row has an ambiguous grid or unaudited cell; continuation not assigned.');
                prior=null;continue;
            }
            if(values[primaryIndex]){
                prior=null;
                if(isKey(values[primaryIndex])){
                    prior={row:j+1,cellIds:r.cells.map(c=>c.id),continuationCellIds:[],continuationRows:[],columns:Array.from({length:width},(_,i)=>({column:i+1,fragments:[],value:''}))};
                    for(const [i,c] of r.cells.entries())if(values[i])addFragment(prior,c,i,j+1,'primary');
                    records.push(prior);
                }
                continue;
            }
            const populated=values.map((v,i)=>i!==primaryIndex&&Boolean(v)?i:-1).filter(i=>i>=0);
            if(!populated.length){prior=null;continue;}
            if(!prior){unresolved(r,j,'Populated blank-key row has no unambiguous preceding logical record.');continue;}
            prior.continuationRows.push({row:j+1,cellIds:populated.map(i=>r.cells[i].id)});
            for(const i of populated)addFragment(prior,r.cells[i],i,j+1,'continuation');
        }
        for(const r of records)for(const c of r.columns)c.value=c.fragments.map(f=>f.raw).join('\n');
        return {records,unresolvedRows};
    }
    function fromHtml(html,{ledger=null}={}){
        if(typeof html!=='string'||!html||html.length>32*1024*1024)throw Error('Expected preserved HTML under 32 MiB.');
        const root=new DOMParser().parseFromString(html,'text/html');
        return resolve(root,{ledger});
    }
    function resolve(root,{ledger=null}={}){
        const all=[...root.querySelectorAll('[data-source-id]')],counts=new Map(),warnings=[];
        for(const e of all)counts.set(id(e),(counts.get(id(e))??0)+1);
        const duplicates=[...counts].filter(([,n])=>n!==1).map(([sourceId])=>sourceId);
        if(duplicates.length)throw Error('Structure resolver: duplicate preserved source IDs.');
        const tables=[],blocks=[],occurrences=[],assemblyUses=[],eventsByTable={},claimed=new Set(),tableRecords=new Map();
        const trusted=(e,kind,part)=>{
            if(!id(e)||e.getAttribute('data-kind')!==kind)return false;
            const f=ledger?.get(id(e));return !ledger||f?.kind===kind&&f.status==='preserved'&&f.part===part;
        };
        const bodyTables=[...root.querySelectorAll('table[data-kind="table"][data-source-id]')];
        for(const [i,e] of bodyTables.entries()){
            const part=e.closest('[data-word-part]')?.getAttribute('data-word-part')??null;
            const parent=e.parentElement.closest('table[data-source-id]');
            const rows=own(e,'row').map(r=>({id:id(r),cells:own(r,'cell').map(c=>({id:id(c),raw:raw(c),span:Number(c.getAttribute('colspan')||1),verticalMerge:c.getAttribute('data-vertical-merge'),trusted:trusted(c,'cell',part)})),gridBefore:r.getAttribute('data-grid-before'),gridAfter:r.getAttribute('data-grid-after')}));
            const t={id:id(e),number:i+1,part,parentId:id(parent),scopeId:id(e.parentElement.closest('[data-source-id]'))??part,rows,
                wrapper:!!e.querySelector('table[data-source-id]'),trusted:trusted(e,'table',part),section:null,precedingParagraphEvents:[],precedingParagraphs:[]};
            tables.push(t);tableRecords.set(t.id,{t,e});
        }
        // Paragraph scope is determined from physical top-level/sibling structure, not descendant text.
        for(const {t,e} of tableRecords.values()){
            const preceding=[],paragraphs=[];
            for(let s=e.previousElementSibling;s&&!s.matches('table[data-source-id]');s=s.previousElementSibling){
                if(s.matches('p[data-kind="paragraph"][data-source-id]')&&trusted(s,'paragraph',t.part)){
                    const rawText=own(s,'text').map(x=>x.textContent).join(''),text=sectionHeading(rawText);
                    if(norm(rawText))paragraphs.unshift({id:id(s),raw:rawText});
                    if(text)preceding.unshift({id:id(s),text,raw:rawText,kind:headingKind(text)});
                }
            }
            t.precedingParagraphEvents=preceding;t.precedingParagraphs=paragraphs;eventsByTable[t.id]=preceding;
        }
        const scopes=new Map();
        for(const t of tables){
            const parent=t.parentId?tableRecords.get(t.parentId)?.t:null;
            const scope=scopes.get(t.scopeId)??{section:parent?.section??null,family:null,heading:null,axis:null};
            for(const event of t.precedingParagraphEvents){scope.section=event.kind;scope.family=null;scope.heading=event;scope.axis=null;}
            t.section=scope.section;scopes.set(t.scopeId,scope);
            if(!t.trusted){warnings.push({table:t.number,reason:'Table lacks preserved audit evidence.'});continue;}
            const title=txt(t.rows[0],0),one=t.rows.length===1&&t.rows[0].cells.slice(1).every(c=>!norm(c.raw));
            if(t.wrapper){scope.axis=null;continue;} // wrapper remains in physical inventory; child table can be resolved independently.
            if(one&&isSection(title)){scope.section=headingKind(title);scope.heading={id:t.rows[0].cells[0].id,text:title,kind:scope.section};scope.family=null;scope.axis=null;t.section=scope.section;continue;}
            if(one&&familyNames.has(key(title))){scope.family=familyNames.get(key(title));scope.heading={id:t.rows[0].cells[0].id,text:title};scope.axis=null;}
        }
        const header=(row,expected)=>tokens(row).length===expected.length&&tokens(row).every((v,i)=>v===expected[i]);
        const boltHead=r=>header(r,['dn','nr','inch','x','mm','mesc number']);
        const thermoHead=r=>tokens(r).length===2&&/^length\s*\(\s*mm\s*\)$/i.test(txt(r,0))&&/^mesc(?:\s+(?:number|no\.?))?$/i.test(txt(r,1));
        const scheduleHead=r=>header(r,['dn','schedule']);
        const bodyShape=(t,start,width,test)=>t.rows.slice(start).some(r=>r.cells.length===width&&test(r));
        const same=(a,b)=>b&&a.part===b.part&&a.scopeId===b.scopeId&&tableRecords.get(a.id).e.parentElement===tableRecords.get(b.id).e.parentElement&&!b.wrapper&&b.trusted;
        const hasBarrier=b=>b.precedingParagraphs.length>0;
        const add=(kind,table,start,columns,extra={})=>{
            const block={kind,part:table.part,section:table.section,tableId:table.id,table:table.number,startRow:start+1,columns, ...extra,occurrences:[]};
            blocks.push(block);claimed.add(table.id);return block;
        };
        const occur=(block,row,rowIndex,col,extra={})=>{
            const c=row.cells[col],v=norm(c?.raw);if(!c||!nonempty(v))return;
            const o={kind:block.kind,tableId:block.tableId,table:block.table,row:rowIndex+1,column:col+1,cellId:c.id,raw:c.raw,trusted:c.trusted,...extra};
            block.occurrences.push(c.id);occurrences.push(o);
        };
        const direct=tables.filter(t=>!t.wrapper&&t.trusted&&t.part==='word/document.xml');
        const titleOf=t=>txt(t?.rows[0],0);
        const onlyTitle=t=>t?.rows.length===1&&t.rows[0].cells.slice(1).every(c=>!norm(c.raw));
        const following=(i,t,offset)=>same(t,direct[i+offset])&&!hasBarrier(direct[i+offset])?direct[i+offset]:null;
        const physicalIds=row=>row.cells.map(c=>c.id);
        // First bind title, header, body; allow one table or physically adjacent split tables only.
        for(let i=0;i<direct.length;i++){
            const t=direct[i],title=titleOf(t),isBolt=boltTitle(title),isThermo=thermoTitle(title);
            if(!isBolt&&!isThermo)continue;
            const testHead=isBolt?boltHead:thermoHead,width=isBolt?6:2;
            const headerIndex=t.rows.findIndex((r,j)=>j<=1&&testHead(r));
            let h=t,hi=headerIndex,body=t,start=hi+1;
            if(hi<0&&onlyTitle(t)){h=following(i,t,1);hi=0;if(!h||!testHead(h.rows[hi]))continue;body=h;start=1;}
            if(hi<0)continue;
            if(body.rows.length===start){body=following(i,t,h===t?1:2);start=0;}
            if(!body||!bodyShape(body,start,width,r=>dn(txt(r,0))&&nonempty(txt(r,width-1))))continue;
            const b=add(isBolt?'boltset':'thermowell',body,start,{mesc:width,dimensions:isBolt?[1,2,3,5]:[1]},
                {title,titleId:t.rows[0].cells[0].id,titleTableId:t.id,headerTableId:h.id,headerRowId:h.rows[hi].id,headerCells:physicalIds(h.rows[hi])});
            claimed.add(t.id);claimed.add(h.id);
            for(let j=start;j<body.rows.length;j++){const r=body.rows[j];if(r.cells.length===width)occur(b,r,j,width-1,{dimensionIds:physicalIds(r).slice(0,width-1)});else warnings.push({table:body.number,row:j+1,reason:'Row width differs from recognized header.'});}
        }
        const wideAxes=t=>{
            const a=t.rows[0],b=t.rows[1],c=t.rows[2];
            // Traditional internal axis: title + DN label on row 1, MESC+DN cells on row 2.
            if(a&&b&&familyNames.has(key(txt(a,0)))&&/nominal (?:diameter|pipe size)/i.test(txt(a,1))&&
                /^item description$/i.test(txt(b,0))&&key(txt(b,1))==='mesc'){
                const ds=b.cells.slice(2).map(x=>norm(x.raw));if(ds.length&&ds.every(dn)&&new Set(ds).size===ds.length)return {dns:ds,axis:b,start:2,family:familyNames.get(key(txt(a,0))),external:false};
            }
            // Shared axis: separate merged header / DN row / field-label row; no body cells.
            if(a&&b&&c&&t.rows.length===3&&!txt(a,0)&&/nominal (?:pipe size|diameter)/i.test(txt(a,1))&&
                !txt(b,0)&&!txt(b,1)&&/^item description$/i.test(txt(c,0))&&key(txt(c,1))==='mesc'&&c.cells.slice(2).every(x=>!norm(x.raw))){
                const ds=b.cells.slice(2).map(x=>norm(x.raw));if(ds.length&&ds.every(dn)&&new Set(ds).size===ds.length)return {dns:ds,axis:b,external:true};
            }
            return null;
        };
        function addWide(t,start,axis,anchor,family,title){
            const w=axis.dns.length+2;
            if(!bodyShape(t,start,w,r=>nonempty(txt(r,0))&&/^[A-Z0-9]{6,7}$/.test(txt(r,1).replace(/\s/g,''))))return false;
            const b=add('wide-mesc',t,start,{description:1,stem:2,suffixStart:3},{family,title,axisTableId:anchor.id,axisRowId:axis.axis.id,dn:axis.dns,dnCellIds:axis.axis.cells.slice(2).map(c=>c.id)});
            for(let j=start;j<t.rows.length;j++){const r=t.rows[j];if(r.cells.length!==w){warnings.push({table:t.number,row:j+1,reason:'Wide row width has no exact DN-axis match.'});continue;}
                for(let c=2;c<w;c++)occur(b,r,j,c,{dn:axis.dns[c-2],dnCellId:b.dnCellIds[c-2],stem:txt(r,1),stemCellId:r.cells[1].id,descriptionCellId:r.cells[0].id});}
            return true;
        }
        for(let i=0;i<direct.length;i++){
            const t=direct[i];if(claimed.has(t.id))continue;
            const axis=wideAxes(t);if(!axis)continue;
            if(!axis.external){addWide(t,axis.start,axis,t,axis.family,titleOf(t));continue;}
            add('dn-axis',t,0,{dnStart:3},{axisRowId:axis.axis.id,dn:axis.dns,dnCellIds:axis.axis.cells.slice(2).map(c=>c.id)});
            for(let k=i+1;k<direct.length;k++){
                const next=direct[k],f=familyNames.get(key(titleOf(next)));
                if(!same(t,next)||hasBarrier(next)||claimed.has(next.id)||!f||next.rows[0].cells.length!==1||!addWide(next,1,axis,t,f,titleOf(next)))break;
            }
        }
        // Assemblies are composition/use records, not direct component catalogue rows.
        const assemblyRow=r=>r.cells.length===3&&nonempty(txt(r,0))&&dn(txt(r,1))&&/^[A-Z0-9]{10}$/.test(txt(r,2).replace(/\s+/g,''));
        for(let i=0;i<direct.length;i++){
            const t=direct[i],title=titleOf(t);if(claimed.has(t.id)||!assemblyTitle(title))continue;
            let body=t,start=1,branch=null;
            if(onlyTitle(t)){
                body=following(i,t,1);start=0;
                if(body&&onlyTitle(body)&&/^Branch:/i.test(titleOf(body))){branch=body;body=following(i,t,2);}
            }
            if(!body||!bodyShape(body,start,3,assemblyRow))continue;
            const b=add('assembly-use',body,start,{description:1,quantity:2,mesc:3},{title,titleId:t.rows[0].cells[0].id,titleTableId:t.id,branchTableId:branch?.id??null,useIds:[]});
            claimed.add(t.id);if(branch)claimed.add(branch.id);
            for(let j=start;j<body.rows.length;j++){
                const r=body.rows[j];if(!assemblyRow(r))continue;
                const use={tableId:body.id,table:body.number,row:j+1,cellId:r.cells[2].id,raw:r.cells[2].raw,quantity:r.cells[1].raw,quantityCellId:r.cells[1].id,description:r.cells[0].raw,descriptionCellId:r.cells[0].id,titleId:b.titleId};
                b.useIds.push(use.cellId);assemblyUses.push(use);
            }
        }
        for(let i=0;i<direct.length;i++){
            const t=direct[i];if(claimed.has(t.id))continue;
            const h=t.rows[0],a=tokens(h);if(!h)continue;
            if(scheduleHead(h)){
                let body=t,start=1;if(t.rows.length===1){body=following(i,t,1);start=0;}
                if(body&&bodyShape(body,start,2,r=>dn(txt(r,0)))){add('schedule',body,start,{dn:1,schedule:2},{headerTableId:t.id,headerRowId:h.id,headerCells:physicalIds(h)});claimed.add(t.id);}continue;
            }
            let kind=null,first=0,run=0,branch=0,min=null,max=null;
            if(a[0]==='run'&&['x','×'].includes(a[1])&&['branch','br'].includes(a[2])){kind='reducing-pair';run=0;branch=2;first=a[3]===''?4:3;}
            else if(a[0]==='branch'&&a[1]==='run min.'&&a[2]==='-'&&a[3]==='run max.'){kind='branch-range';branch=0;min=1;max=3;first=a[4]===''?5:4;}
            else if(a[0]==='branch'&&a[1]==='run'&&a[2]===''&&a[3]==='pipe'){kind='branch-range';branch=0;min=1;max=3;first=4;}
            if(kind){const comps=h.cells.slice(first).map(c=>norm(c.raw));if(!comps.length||!comps.every(codes)||new Set(comps).size!==comps.length)continue;
                const start=txt(t.rows[1],0).match(/^\(?DN\)?$/i)?2:1;
                const b=add(kind,t,start,{branch:branch+1,...(kind==='reducing-pair'?{run:run+1}:{runMin:min+1,runMax:max+1}),firstMesc:first+1},{componentHeaders:comps,headerCells:physicalIds(h)});
                for(let j=start;j<t.rows.length;j++){const r=t.rows[j];if(r.cells.length!==h.cells.length){warnings.push({table:t.number,row:j+1,reason:'Reducing row width differs from header.'});continue;}
                    for(let c=first;c<r.cells.length;c++)occur(b,r,j,c,{component:comps[c-first],componentCellId:h.cells[c].id,branch:txt(r,branch),branchCellId:r.cells[branch].id,...(kind==='reducing-pair'?{run:txt(r,run),runCellId:r.cells[run].id}:{runMin:txt(r,min),runMax:txt(r,max),runMinCellId:r.cells[min].id,runMaxCellId:r.cells[max].id})});}continue;}
            // A definition is a logical record keyed by column A, independent of which later
            // column carries a continuation. Physical source tokens are never rewritten.
            const isDef=r=>r.cells.length===4&&codes(txt(r,0))&&nonempty(txt(r,1))&&nonempty(txt(r,3))&&(/^(?:DN\s*\d+(?:\s*[-‐‑–]\s*\d+)?)$/i.test(txt(r,2))||/^[-‐‑–]{1,3}$/.test(txt(r,2)));
            const familyHead=familyNames.has(key(titleOf(t)))&&t.rows[0].cells.length===1;
            if((t.rows.some(isDef)||familyHead&&t.rows.some(r=>r.cells.length===4&&codes(txt(r,0))&&r.cells.slice(1).some(c=>norm(c.raw))))&&['definitions','alternative-definitions',null].includes(t.section)){
                const b=add('material-definitions',t,0,{code:1,description:2,dnRange:3,material:4},{definitions:[],unresolvedRows:[]});
                const resolved=keyedRows(t.rows,{width:4,primaryIndex:0,isKey:codes});
                b.definitions=resolved.records.map(r=>({...r,code:norm(r.columns[0].value)}));
                b.unresolvedRows=resolved.unresolvedRows;
                for(const u of resolved.unresolvedRows)warnings.push({table:t.number,row:u.row,reason:u.reason,cellIds:u.cellIds});
                continue;
            }
            if(['assemblies','alternative-assemblies'].includes(t.section)&&t.rows.some(assemblyRow))warnings.push({table:t.number,reason:'Assembly component uses not bound to an adjacent preserved title.'});
        }
        const occurrenceIds=new Set();
        const duplicateOccurrences=[];
        for(const x of occurrences){if(occurrenceIds.has(x.cellId))duplicateOccurrences.push(x.cellId);else occurrenceIds.add(x.cellId);}
        if(duplicateOccurrences.length)throw Error('Structure resolver assigned a source occurrence more than once.');
        // Explicit unresolved inventory: preserve all physical tables and do not claim unknown layouts.
        const classified=new Set(blocks.map(b=>b.tableId));
        const physical=tables.map(t=>({id:t.id,number:t.number,part:t.part,parentId:t.parentId,scopeId:t.scopeId,section:t.section,wrapper:t.wrapper,trusted:t.trusted,precedingParagraphs:t.precedingParagraphs,rows:t.rows.map(r=>({id:r.id,cellIds:r.cells.map(c=>c.id),spans:r.cells.map(c=>c.span)})),classified:classified.has(t.id)||claimed.has(t.id)}));
        return {schema:'caps-html-structure/v1',provenanceMode:ledger?'audited-docx':'html-only',physical,blocks,occurrences,assemblyUses,eventsByTable,warnings,unclassified:physical.filter(t=>!t.classified&&!t.wrapper).map(t=>t.id)};
    }
    return Object.freeze({fromHtml,resolve,keyedRows});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CapsHtmlResolver;
