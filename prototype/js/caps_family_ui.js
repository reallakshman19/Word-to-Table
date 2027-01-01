(() => {
    'use strict';
    const root=document.getElementById('tab-docx-caps');
    const el=id=>document.getElementById(id);
    const DEFAULT_RUN_RANGE_EXPANSION=true;
    const legacy=document.createElement('div');
    legacy.append(...root.childNodes);
    root.innerHTML='<div class="family-workspace"><header class="conversion-intro"><h2>Docx to CAPS conversion</h2>'+
        '<button type="button" id="family-mode">Open advanced mapping</button></header>'+
        '<div id="family-workflow"><nav class="conversion-steps" aria-label="Family conversion steps">'+
        '<button type="button" data-family-page="source">1. DOCX → HTML</button>'+
        '<button type="button" data-family-page="mesc">MESC-first (parallel)</button>'+
        '<button type="button" data-family-page="verify">3. Audit</button>'+
        '<details id="family-advanced"><summary>Advanced</summary>'+
        '<button type="button" data-family-page="caps">Classic HTML → CAPS</button></details></nav>'+
        '<section id="family-source" aria-label="DOCX to HTML"><h3>Review the source</h3>'+
        '<button type="button" id="family-open">Choose Word file</button> '+
        '<button type="button" id="family-convert">Convert to structured HTML</button> '+
        '<button type="button" id="family-next" disabled>Continue to MESC-first</button>'+
        '<p id="family-source-status" role="status"></p><div id="family-audit"></div><details id="caps-structure-resolution">'+
        '<summary>HTML structure resolver (read-only)</summary><p id="caps-structure-summary" role="status">Convert a DOCX or load its preserved HTML.</p>'+
        '<label>Inspect extracted HTML <input id="caps-structure-input" type="file" accept=".html,.htm,text/html"></label> '+
        '<button type="button" id="caps-structure-download" disabled>Download structure report</button><div id="caps-structure-breakdown"></div></details></section>'+
        '<section id="family-caps" aria-label="HTML to CAPS" hidden>'+
        '<div id="family-export-policy"></div><div class="family-batch"><button type="button" id="family-batch-run" disabled><span aria-hidden="true">&#9654; </span>Run classic batch</button>'+
        '<p id="family-batch-status" role="status">Convert a Word document in Step 1 first.</p>'+
        '<div id="family-batch-results"></div></div>'+
        '<div class="family-grid"><nav aria-label="Component families" class="family-links">'+
        '<details open><summary>2.1 Piping Components</summary>'+
        '<button type="button" data-caps-family="pipe">2.1.1 Pipe</button>'+
        '<button type="button" data-caps-family="flanges">2.1.2 Flanges</button>'+
        '<button type="button" data-caps-family="fittings">2.1.3 Fittings</button></details>'+
        '<button type="button" data-caps-family="valves">2.2 Valves</button>'+
        '<button type="button" data-caps-family="misc">2.3 Miscellaneous</button>'+
        '<button type="button" data-caps-family="reducing">2.4 Reducing Fittings</button>'+
        '<button type="button" data-caps-family="thermowell">2.5 Flanged Thermowells</button>'+
        '<details><summary>2.6 Bolting</summary>'+
        '<button type="button" data-caps-family="coated">2.6.1 Coated boltsets</button>'+
        '<button type="button" data-caps-family="standard">2.6.2 Standard boltsets</button></details>'+
        '<button type="button" data-caps-family="lap">2.7 Lap Joint Flanges</button></nav>'+
        '<div><h3 id="family-heading" tabindex="-1"></h3><div id="family-editor"></div></div></div></section>'+
        '<section id="family-mesc" aria-label="MESC-first conversion" hidden><h3>MESC-first conversion</h3>'+
        '<p>Choose a family, confirm the Word-based export settings, then review and download rows (unmapped boltsets may be incomplete).</p>'+
        '<nav id="mesc-first-families" aria-label="MESC-first component families" class="pipeline-stages"></nav>'+
        '<section class="mesc-run-settings" id="mesc-run-settings" aria-labelledby="mesc-settings-heading" hidden>'+
        '<div class="mesc-settings-head"><h4 id="mesc-settings-heading">Export settings</h4><span id="mesc-source-identity"></span></div>'+
        '<div class="mesc-settings-fields"><div><label for="mesc-first-precision">CAPS inch precision (corrosion allowance)</label>'+
        '<select id="mesc-first-precision" aria-describedby="mesc-precision-status"></select>'+
        '<p id="mesc-precision-status"></p></div>'+
        '<label id="mesc-first-range-option" hidden><input type="checkbox" id="mesc-first-range"'+(DEFAULT_RUN_RANGE_EXPANSION?' checked':'')+'> Expand run ranges from the selected Word DN table</label></div></section>'+
        '<div id="mesc-variant-master" hidden></div>'+
         '<details id="mesc-bolt-special-tools" hidden><summary>Optional: instrument assemblies</summary>'+
         '<div id="mesc-instrument-master" hidden></div></details>'+
        '<details id="mesc-inch-review" hidden><summary id="mesc-ref-caption">Review wall thickness in inches</summary>'+
        '<p id="mesc-decimal-note">Decimal Word values, including 20.0, are mm: divide by 25.4 and round to 0.001 in. Whole schedule designations such as 20 are not converted.</p>'+
        '<p>Workbook values and edits are comparison only. The CAPS CSV always keeps the Word-derived values.</p>'+
        '<label>Reducing wall reference workbook <input type="file" id="mesc-inch-file" accept=".xlsx"></label> '+
        '<select id="mesc-inch-class" aria-label="Workbook class for inch comparison" hidden></select>'+
        '<p id="mesc-inch-load" role="status"></p><p id="mesc-inch-status" role="status"></p>'+
        '<div class="family-scroll" id="mesc-inch-scroll" hidden><table><thead><tr>'+
        '<th scope="col">Component / MESC</th><th scope="col">DNs / end</th><th scope="col">Word wall</th>'+
        '<th scope="col">Word-derived inches</th><th scope="col">Historical CAPS inches</th><th scope="col">Editable review only</th>'+
        '</tr></thead><tbody id="mesc-inch-rows"></tbody></table></div>'+
        '<button type="button" id="mesc-inch-download" disabled>Download inch comparison</button>'+
        '<details id="mesc-size-pair"><summary id="mesc-pair-caption">Review both ends against CAPS</summary>'+
        '<p>Review only. A different workbook revision can be compared as historical evidence; it never qualifies lookup values.</p>'+
        '<label>Workbook revision <select id="mesc-pair-revision" aria-label="Workbook revision"></select></label> '+
        '<label>Find component, MESC or DN <input type="search" id="mesc-pair-query"></label>'+
        '<p id="mesc-pair-status" role="status"></p><p id="mesc-pair-count"></p>'+
        '<div class="family-scroll"><table><thead><tr><th scope="col">Component / MESC</th><th scope="col" id="mesc-pair-dn-heading">Run × branch DN</th>'+
        '<th scope="col">Word source</th><th scope="col">Run: Word → CAPS</th><th scope="col" id="mesc-pair-branch-heading">Branch: Word → CAPS</th>'+
        '<th scope="col">Workbook evidence</th></tr></thead><tbody id="mesc-pair-rows"></tbody></table></div>'+
        '<details id="mesc-pair-material" hidden><summary>Held Word material definitions</summary><ul id="mesc-pair-material-list"></ul></details>'+
        '<button type="button" id="mesc-pair-download" disabled>Download size-pair review</button></details></details>'+
        '<div class="mesc-preview-controls"><label>Find MESC or DN <input id="mesc-first-query" type="search"></label>'+
        '<button type="button" id="mesc-first-setup">Review source and definition tables</button>'+
        '<button type="button" id="mesc-bolt-review" aria-haspopup="dialog" hidden>Review boltset choices</button>'+
        '<button type="button" id="mesc-valve-id-review" aria-haspopup="dialog" hidden>Review valve identifiers</button>'+
        '<button type="button" id="mesc-first-batch-run" hidden>Review all families</button></div>'+
        '<div class="mesc-export-bar"><div><p id="mesc-first-status" role="status"></p>'+
        '<div id="mesc-range-action" hidden></div></div><div class="mesc-export-actions">'+
        '<button type="button" id="mesc-first-preview" aria-haspopup="dialog" disabled>Table preview</button>'+
        '<button type="button" id="mesc-first-export" disabled>Download MESC-first CAPS CSV</button>'+
        '<button type="button" id="mesc-first-audit" disabled>Download MESC-first audit</button></div></div>'+
        '<div id="mesc-first-results"></div><button type="button" id="mesc-first-more" hidden>Show more rows</button></section>'+
        '<dialog id="mesc-table-preview" aria-labelledby="mesc-table-title" aria-describedby="mesc-table-note">'+
        '<header><h3 id="mesc-table-title">CAPS table preview</h3><button type="button" id="mesc-table-close" autofocus>Close</button></header>'+
        '<p id="mesc-table-note"></p><div id="mesc-table-scroll" class="caps-table-preview-scroll" tabindex="0" role="region" aria-label="CAPS CSV columns"></div>'+
        '<footer><button type="button" id="mesc-table-prev">Previous</button> <span id="mesc-table-page" role="status"></span> '+
        '<button type="button" id="mesc-table-next">Next</button></footer></dialog>'+
        '<section id="family-verify" aria-label="Audit DOCX to CAPS" hidden><h3>Audit DOCX to CAPS</h3>'+
        '<p id="pipeline-context" role="status"></p>'+
        '<nav aria-label="Audit stages" class="pipeline-stages">'+
        '<button type="button" data-pipeline-stage="word">1. DOCX to HTML</button>'+
        '<button type="button" data-pipeline-stage="mapping">2. HTML to CAPS</button>'+
        '<button type="button" data-pipeline-stage="csv">3. CSV export</button>'+
        '<button type="button" id="pipeline-workbook">Workbook comparison</button></nav>'+
        '<div class="pipeline-controls"><label>Audit filter <select id="pipeline-filter">'+
        '<option value="action">Needs action</option><option value="all">All evidence</option>'+
        '<option value="layout-page-field">Word layout only: page fields</option>'+
        '<option value="layout-note-separator">Word layout only: note separators</option>'+
        '<option value="excluded">Excluded or unlisted</option><option value="exported">Exported</option></select></label>'+
        '<label>Search audit <input id="pipeline-search" type="search" placeholder="MESC, Word table, field or reason"></label></div>'+
        '<div id="pipeline-branch-schedules" hidden></div>'+
        '<div id="pipeline-layout-notices" hidden></div><p id="pipeline-count" role="status"></p><div id="pipeline-rows"></div>'+
        '<div class="pipeline-controls"><button type="button" id="pipeline-prev">Previous audit page</button>'+
        '<button type="button" id="pipeline-next">Next audit page</button>'+
        '<button type="button" id="pipeline-download">Download pipeline audit</button>'+
        '<button type="button" id="pipeline-word">Download pipeline-highlighted Word copy</button></div>'+
        '<p id="pipeline-status" role="status"></p>'+
        '<section class="pipeline-workbook" aria-labelledby="pipeline-workbook-heading">'+
        '<h4 id="pipeline-workbook-heading" tabindex="-1">Workbook comparison (optional)</h4>'+
        '<p>Compare the generated CSV with a CAPS benchmark. Loading a benchmark never changes the export.</p>'+
        '<label>Reference CAPS workbook <input id="family-reference" type="file" accept=".xlsx"></label>'+
        '<p id="family-reference-status" role="status"></p>'+
        '<div id="family-reference-scope" hidden><label>Workbook class for comparison <select id="family-reference-class"></select></label>'+
        '<p>Only choose a different class ID for a confirmed match to this Word revision. This does not change the CSV.</p></div>'+
        '<div id="family-comparison"></div>'+
        '<button type="button" id="family-download-receipt" disabled>Download audit receipt</button> '+
        '<button type="button" id="family-download-word" disabled>Download highlighted Word copy</button>'+
        '<p id="family-verify-status" role="status"></p></section></section></div></div>';
    root.append(legacy);
    legacy.hidden=true;
    const auditHome=document.createComment('Source audit home');
    const audit=el('conversion-source-slot');
    audit.before(auditHome);

    function showLegacy(on){
        legacy.hidden=!on;el('family-workflow').hidden=on;
        el('family-mode').textContent=on?'Open family conversion':'Open advanced mapping';
        if(on)auditHome.after(audit);else el('family-audit').append(audit);
    }
    showLegacy(false);
    el('family-mode').onclick=()=>showLegacy(legacy.hidden);
    let source=null, currentRun=null, discovery=null, reference=null, referenceNonce=0, conversionNonce=0;
    const sourceSetupFamilies=new Set(Object.keys(CapsFamily.sourceScopes));
    let sourceStages=new Map();
    let activeFamily='pipe', selections=new Map(), results=new Map(), outputs=new Map();
    let classInchesPlaces=null,classBoltLengths={}, batchEpoch=0, batch=null, previousBatch=null, branchReview=null;
    let policy=CapsFamily.exportPolicy(), refreshThermowellWorkbook=()=>{};
    // Imported masters apply only to the explicit MESC-first workflow.
    function classicExportPolicy(){
        const {nominalMaster,variantMaster,instrumentMaster,boltMappingNominals,boltMappingSaved,boltMappingAuthority,...classic}=policy;
        return CapsFamily.exportPolicy(structuredClone(classic));
    }
    let pipelineStage='word',pipelineOffset=0,pipelineCache=null,pipelineVersion=0,pipelineAdmissionError=null;
    const make=(tag,text)=>{
        const n=document.createElement(tag);if(text!=null)n.textContent=text;
        return n;
    };
    let mescView=null,mescLimit=75;
    const exportDialog=el('mesc-table-preview');
    function closeMescTable(){if(exportDialog.open)exportDialog.close();}
    el('mesc-table-close').onclick=closeMescTable;
    exportDialog.addEventListener('close',()=>{
        if(exportDialog.open)return;
        el('mesc-table-scroll').replaceChildren();
        el('mesc-table-prev').onclick=el('mesc-table-next').onclick=null;
    });
    let mescFamily='pipe';
    const mescTabs=el('mesc-first-families'),mescQuery=el('mesc-first-query');
    for(const [family,details] of [...Object.entries(CapsFamily.families),['all',{title:'All families'}]]){
        const tab=make('button',details.title);
        tab.type='button';tab.dataset.mescFamily=family;
        tab.setAttribute('aria-pressed',String(family===mescFamily));
        tab.onclick=()=>{mescFamily=family;mescQuery.value='';renderMescFirst();};
        mescTabs.append(tab);
    }
    mescQuery.oninput=()=>{mescLimit=75;paintMescFirst();};
    el('mesc-first-more').onclick=()=>{mescLimit+=75;paintMescFirst();};
    el('mesc-first-setup').onclick=()=>{
        if(!source){openPage('source');return;}
        activeFamily=mescFamily;openPage('caps');el('family-heading').focus();
    };
    el('mesc-bolt-review').onclick=()=>{
        reviewFamily('standard',null,'[data-resolve=bolt-choice-review]');
        const trigger=el('family-editor').querySelector('[data-resolve=bolt-choice-review]');
        if(trigger){trigger.dataset.returnToMesc='true';trigger.click();}
    };

    el('mesc-valve-id-review').onclick=()=>{
        if(!source)return;
        const word=source,selected=selections.get('valves')??initial('valves'), opener=el('mesc-valve-id-review');
        const rows=CapsFamily.valveAlphaReview(word,discovery,selected,classInchesPlaces,policy);
        const dialog=make('dialog'), title=make('h3','Review valve identifiers');
        dialog.dataset.valveIdentifierDialog='';
        title.id='caps-valve-id-title';title.tabIndex=-1;dialog.setAttribute('aria-labelledby',title.id);
        dialog.append(title,make('p','Word '+word.classIdentity.classId+' Rev '+word.classIdentity.classRevision+
            '. CAPS joins the exact Word stem and suffix without the separator space. The original identifier remains in the audit. Selection applies only to this loaded Word file.'));
        if(!rows.length)dialog.append(make('p','No alphanumeric identifiers in the selected Valve tables.'));
        const readyRows=rows.filter(r=>r.status==='ready'), prior=new Set(selected.valveAlphaApprovals??[]), inputs=[];
        const tools=make('div'), counter=make('strong'), selectAll=make('button','Include all'),clear=make('button','Clear selections');
        tools.className='valve-identifier-tools';counter.setAttribute('aria-live','polite');
        selectAll.type=clear.type='button';selectAll.disabled=!readyRows.length;
        selectAll.title='Include all '+readyRows.length+' verified identifiers. Held identifiers cannot be selected; Apply is separate.';
        tools.append(counter,selectAll,clear);dialog.append(tools);
        const table=make('table'),header=make('thead'),head=make('tr');
        table.dataset.valveIdentifierTable='';
        for(const label of ['Include','DN','Word MESC','CAPS MESC','Material / status (AC)','Word evidence']){
            const th=make('th',label);th.scope='col';head.append(th);
        }
        header.append(head);table.append(header);
        const groups=new Map();
        for(const r of rows){
            // Group by actual component description; each physical source
            // occurrence retains its own checkbox and exact approval key.
            const key=JSON.stringify([r.cells?.[6]??'unresolved',r.description]);
            if(!groups.has(key))groups.set(key,[]);
            groups.get(key).push(r);
        }
        const groupCounters=[];
        for(const [key,items] of groups){
            const [short,description]=JSON.parse(key),body=make('tbody'),groupRow=make('tr'),groupLabel=make('th');
            groupRow.className='valve-identifier-group';groupLabel.scope='rowgroup';groupLabel.colSpan=6;
            groupCounters.push({summary:groupLabel,short,description,items:[]});
            groupRow.append(groupLabel);body.append(groupRow);
            for(const r of items){
                const tr=make('tr'), checkbox=make('td'),box=make('input'),ready=r.status==='ready';
                tr.dataset.valveIdentifierRow='';tr.dataset.reviewState=ready?'verified':'held';
                box.type='checkbox';box.disabled=!ready;box.checked=ready&&prior.has(r.valveAlphaKey);
                box.setAttribute('aria-label','Include '+r.wordCode+' DN '+r.at.dn);
                checkbox.append(box);
                if(!ready)checkbox.append(make('small','Held'));
                const dn=make('td',String(r.at.dn??'—')),wordCode=make('td',r.wordCode),capsCode=make('td',r.alphaCapsCode);
                wordCode.className=capsCode.className='valve-identifier-code';
                const materialCell=make('td',ready?r.cells[28]:r.reason??'Unresolved source evidence');
                materialCell.className='valve-identifier-material';
                const evidenceCell=make('td'),trace=make('details'),summary=make('summary','Sources');
                trace.className='valve-identifier-sources';trace.append(summary);
                wordLink(trace,r.evidence.stem,'Open identifier stem');
                wordLink(trace,r.evidence.mesc,'Open identifier suffix');
                wordLink(trace,r.evidence.size,'Open DN header');
                const material=r.fields?.find(f=>f.index===28)?.sources?.[0];
                if(material)wordLink(trace,material,'Open valve definition');
                const trim=r.fields?.find(f=>f.index===28)?.supporting?.find(f=>f.label.startsWith('Valve trim'));
                if(trim){trace.append(make('small',trim.value+(trim.includedInOutput?' (included in AC)':' (audit only)')));wordLink(trace,trim.source,'Open Word trim');}
                evidenceCell.append(trace);tr.append(checkbox,dn,wordCode,capsCode,materialCell,evidenceCell);body.append(tr);
                const input={r,box};inputs.push(input);groupCounters.at(-1).items.push(input);
            }
            table.append(body);
        }
        const scroll=make('div');scroll.className='valve-identifier-table-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Valve identifier review rows');scroll.append(table);dialog.append(scroll);
        const refreshSelection=()=>{
            const count=inputs.filter(({box})=>box.checked&&!box.disabled).length;
            counter.textContent=count+' selected · '+readyRows.length+' verified · '+(rows.length-readyRows.length)+' held';
            clear.disabled=!count;selectAll.disabled=count===readyRows.length;
            for(const g of groupCounters){
                const verified=g.items.filter(({box})=>!box.disabled).length, selected=g.items.filter(({box})=>box.checked).length;
                g.summary.textContent=g.short+' · '+g.description+' ('+selected+'/'+verified+' selected'+(g.items.length>verified?' · '+(g.items.length-verified)+' held':'')+')';
            }
        };
        selectAll.onclick=()=>{for(const {box} of inputs)if(!box.disabled)box.checked=true;refreshSelection();};
        clear.onclick=()=>{for(const {box} of inputs)box.checked=false;refreshSelection();};
        for(const {box} of inputs)box.onchange=refreshSelection;
        refreshSelection();
        const footer=make('footer'), cancel=make('button','Cancel'),save=make('button','Apply valve selections to this Word file');
        footer.className='valve-identifier-footer';
        cancel.type=save.type='button';cancel.onclick=()=>dialog.close();save.disabled=!rows.some(r=>r.status==='ready')&&!prior.size;
        save.onclick=()=>{
            if(source!==word||JSON.stringify(selections.get('valves')??initial('valves'))!==JSON.stringify(selected))return dialog.close();
            selections.set('valves',{...selected,valveAlphaApprovals:inputs.filter(({r,box})=>r.status==='ready'&&box.checked).map(({r})=>r.valveAlphaKey)});
            results.delete('valves');outputs.delete('valves');invalidateBatch();
            dialog.close();refreshMescReview();
        };
        footer.append(cancel,document.createTextNode(' '),save);dialog.append(footer);
        dialog.addEventListener('close',()=>{dialog.remove();if(opener.isConnected&&!opener.hidden)opener.focus();},{once:true});
        document.body.append(dialog);CapsModalLayer.open(dialog,{initialFocus:title,returnFocus:opener});
    };
    const mescRange=el('mesc-first-range'), mescPrecision=el('mesc-first-precision');
    let precisionSource=null;
    function syncMescSettings(){
        el('mesc-run-settings').hidden=!source;
        mescPrecision.disabled=!source;
        if(!source){
            precisionSource=null;mescPrecision.replaceChildren();
            el('mesc-source-identity').textContent='';el('mesc-precision-status').textContent='';
            mescPrecision.removeAttribute('aria-invalid');return;
        }
        if(precisionSource!==source){
            precisionSource=source;
            const opt=(value,label)=>{const n=make('option',label);n.value=value;return n;};
            mescPrecision.replaceChildren(opt('','Exact only (no rounding)'),...CapsFamily.inchPrecisions.map(x=>{
                const d=CapsFamily.corrosionDecision(source,x);
                return opt(String(x),x+' decimal '+(x===1?'place':'places')+
                    (d.status==='resolved'?' ('+d.outputInches.toFixed(x)+' in)':''));
            }));
        }
        mescPrecision.value=classInchesPlaces??'';
        const {classId,classRevision}=source.classIdentity??{};
        el('mesc-source-identity').textContent=classId?'Class '+classId+' · Rev '+classRevision:'Class or revision not established';
        const d=CapsFamily.corrosionDecision(source,classInchesPlaces), needs=d.status==='precision-required';
        mescPrecision.setAttribute('aria-invalid',String(needs));
        const status=el('mesc-precision-status');
        status.textContent=(needs?'Word: '+d.sourceMm+' mm. Select inch precision to export.':
            d.status==='resolved'?'Word: '+d.sourceMm+' mm → CAPS: '+(classInchesPlaces===null?d.outputInches:
                d.outputInches.toFixed(classInchesPlaces))+' in ('+(classInchesPlaces===null?'exact':classInchesPlaces+' decimals')+').':
            'Word does not state one corrosion allowance.')+' Applies to all families in this loaded class.';
    }
    mescPrecision.onchange=()=>{
        const next=mescPrecision.value===''?null:+mescPrecision.value;
        if(next===classInchesPlaces)return;
        classInchesPlaces=next;results.clear();outputs.clear();previousBatch=null;branchReview=null;
        invalidateBatch();renderVerify();renderMescFirst();
    };
    mescRange.onchange=()=>refreshMescReview();
    const boltHeadingChoices=new WeakMap(), boltMappingSkips=new WeakMap();
    const mappingSkips=word=>{
        if(!boltMappingSkips.has(word))boltMappingSkips.set(word,new Set());
        return boltMappingSkips.get(word);
    };
    // Persist policy only, never Word material, dimensions, range or identifiers.
    const dynamicStore=CapsFamily.dynamicPolicySchema, dynamicFiles=new WeakMap();
    function savedDynamicPolicies(){
        try{
            const data=JSON.parse(localStorage.getItem(dynamicStore)||'null');
            return data?.schema===dynamicStore&&data.policies&&typeof data.policies==='object'?data.policies:{};
        }catch{return {};}
    }
    function mescSelection(family){
        const selection=structuredClone(selections.get(family)??initial(family));
        if(CapsFamily.isBoltFamily(family)){
            const skip=mappingSkips(source);
            selection.matrixIds=selection.matrixIds.filter(id=>!skip.has(id));
        }
        if(source&&['misc','reducing'].includes(family)){
            // The document-specific record expires with the source. Filter remembered
            // policies to exact current Word definitions so unrelated exports are unchanged.
            const file=dynamicFiles.get(source)??{};
            const codes=new Set(), descriptions=new Set();
            for(const c of discovery.contexts.filter(c=>c.family===family))
                for(const row of discovery.tables.get(c.id)??[]){
                    codes.add(row[0]?.text?.trim().replace(/\s+/g,' '));descriptions.add(row[1]?.text?.trim().replace(/\s+/g,' '));
                }
            const relevant=(key)=>{
                try{const [schema,f,dialect,component,description,signature]=JSON.parse(key);
                    return schema===dynamicStore&&f===family&&/^[a-f0-9]{64}$/.test(signature)&&codes.has(component)&&descriptions.has(description);
                }catch{return false;}
            };
            const saved=Object.fromEntries(Object.entries(savedDynamicPolicies()).filter(([key])=>relevant(key)));
            const scoped=Object.fromEntries(Object.entries(file).filter(([,v])=>relevant(v.key)));
            if(Object.keys(saved).length)selection.dynamicPolicies=saved;
            if(Object.keys(scoped).length)selection.dynamicFilePolicies=scoped;
        }
        return selection;
    }
    function rerunBoltMappings(){
        if(mescFamily==='all'&&mescView?.family==='all')el('mesc-first-batch-run').click();
        else renderMescFirst();
    }
    function confirmBoltHeading(word,issue,title){
        if(source!==word||!issue.candidates.some(c=>c.title===title))return;
        const choices=boltHeadingChoices.get(word)??{};
        choices[issue.id]=title;boltHeadingChoices.set(word,choices);
        const old=discovery;discovery=CapsFamily.discover(source,choices);
        for(const f of ['coated','standard']){
            const selection=selections.get(f);if(!selection)continue;
            const before=new Set(old.matrices[f].map(m=>m.id));
            const allowed=new Set(discovery.matrices[f].map(m=>m.id));
            selection.matrixIds=[...selection.matrixIds.filter(id=>allowed.has(id)),...Array.from(allowed).filter(id=>!before.has(id))];
        }
        invalidateBatch();results.clear();outputs.clear();
        rerunBoltMappings();
    }
    function boltPreview(cells,origin){
        const details=make('details');details.append(make('summary','Preview Word rows'),make('p',origin));
        const table=make('table'),thead=make('thead'),header=make('tr'),body=make('tbody');
        for(const title of ['DN','Count','Diameter (in)','Length (mm)','MESC']){
            const th=make('th',title);th.scope='col';header.append(th);
        }
        for(const fields of cells){const tr=make('tr');tr.append(...fields.map(x=>make('td',x)));body.append(tr);}
        thead.append(header);table.append(thead,body);details.append(table);
        return details;
    }
    el('mesc-first-batch-run').onclick=()=>{
        if(!source||mescFamily!=='all')return;
        syncSimpleBoltPolicy();
        const inputs={selections:Object.fromEntries(CapsFamily.mescFirstFamilies.map(family=>[family,
            {...mescSelection(family),
                ...(family==='reducing'?{mescExpandRanges:mescRange.checked}:{})}])),
            exportPolicy:{...structuredClone(policy),allowIncompleteBoltset:true},inchesPlaces:classInchesPlaces,
            runRangeExpansion:mescRange.checked?'selected Word DN table':'off',consolidateBoltLabels:false};
        try{
            const result=CapsFamily.mescBatch(source,discovery,inputs.selections,inputs.inchesPlaces,inputs.exportPolicy);
            mescView={source,family:'all',inputs,result};
            mescLimit=75;paintMescFirst();
        }catch(error){mescView=null;paintMescFirst();el('mesc-first-status').textContent=error.message;}
    };
    function refreshMescReview(){
        if(mescFamily==='all'&&mescView?.source===source&&mescView.family==='all')el('mesc-first-batch-run').click();
        else renderMescFirst();
    }
    function renderMescFirst(){
        syncSimpleBoltPolicy();
        const family=mescFamily;
        for(const tab of mescTabs.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab.dataset.mescFamily===family));
        mescLimit=75;
        if(!source||family==='all')mescView=null;
        else{
            const selection=mescSelection(family), exportPolicy={...structuredClone(policy),allowIncompleteBoltset:true};
            if(family==='reducing')selection.mescExpandRanges=mescRange.checked;
            const inputs={selection,exportPolicy,inchesPlaces:classInchesPlaces,
                ...(family==='reducing'?{runRangeExpansion:mescRange.checked?'selected Word DN table':'off'}:{}),
                ...(CapsFamily.isBoltFamily(family)?{consolidateBoltLabels:false}:{})};
            mescView={source,family,inputs,result:CapsFamily.mescFirst(source,discovery,family,selection,classInchesPlaces,exportPolicy)};
        }
        paintMescFirst();
    }

    // One editable table for ordinary boltset codes and nominal lengths.
    const boltMappingStates=new WeakMap(), boltMappingStore='caps-bolt-mapping-table/v1/';
    let repoBoltMappings={options:[],mappings:[],nominalInches:{}}, repoBoltMappingUnavailable=false;
    let repoBoltMappingAuthority={status:'loading'};
    const catalogueUrl=new URL('../data/caps-bolt-mappings.json',document.currentScript.src);
    fetch(catalogueUrl,{signal:AbortSignal.timeout(6000)}).then(r=>{
        if(!r.ok)throw Error('Catalogue unavailable');
        return r.text();
    }).then(async text=>{
        const data=JSON.parse(text), sha256=await XYInventory.hash(text);
        if(data.schema!=='caps-bolt-mappings/v1'||!Array.isArray(data.options)||!Array.isArray(data.mappings)||
            !data.nominalInches||typeof data.nominalInches!=='object'||Array.isArray(data.nominalInches)||
            Object.entries(data.nominalInches).some(([mm,v])=>!/^[1-9]\d{0,5}$/.test(mm)||!CapsFamily.explicitInches(v)))
            throw Error('Invalid catalogue');
        repoBoltMappings=data;
        repoBoltMappingAuthority={status:'available',sha256,rows:data.nominalSourceRows??{},workbookSha:data.sourceWorkbook?.sha256??null};
    }).catch(()=>{repoBoltMappingUnavailable=true;repoBoltMappingAuthority={status:'unavailable'};}).finally(()=>{
        if(source&&!el('family-mesc').hidden)rerunBoltMappings();
    });
    function simpleBoltRows(){
        if(!source)return [];
        const selections=Object.fromEntries(['standard','coated'].map(f=>[f,mescSelection(f)]));
        return CapsFamily.buildMasterDraft('variant',source,discovery,selections).rows;
    }
    function simpleBoltState(word){
        if(boltMappingStates.has(word))return boltMappingStates.get(word);
        const state={pending:new Map(),saved:new Map(),pendingLengths:new Map(),savedLengths:new Map(),nominalReviews:new Map(),notice:'',store:null};
        if(word.classIdentity){
            const {classId,classRevision}=word.classIdentity;
            state.store=boltMappingStore+JSON.stringify([classId,classRevision]);
            try{
                // Migrate previously saved (not merely previewed) class-scoped mappings in place.
                const legacy=JSON.parse(localStorage.getItem('caps-bolt-variant-master/v1')||'null');
                if(legacy?.schema==='caps-approved-master/v2'){
                    for(const [key,row] of Object.entries(CapsFamily.parseVariantMaster(legacy.csv))){
                        if(String(row.classId)===String(classId)&&row.revision===classRevision)
                            state.saved.set(key,{variantCode:row.variantCode,wordCode:row.wordCode,reference:row.reference});
                    }
                }
            }catch{/* Ignore invalid or legacy comparison-only mappings. */}
            try{
                const data=JSON.parse(localStorage.getItem(state.store)||'null');
                if(data?.schema==='caps-bolt-mapping-table/v1'&&Array.isArray(data.rows)&&data.rows.length<=250){
                    for(const [key,row] of data.rows)
                        if(typeof key==='string'&&typeof row?.variantCode==='string'&&typeof row.wordCode==='string')
                            state.saved.set(key,row);
                }
                if(data?.schema==='caps-bolt-mapping-table/v1'&&Array.isArray(data.lengths)&&data.lengths.length<=250)
                    for(const entry of data.lengths){
                        if(!Array.isArray(entry)||entry.length!==2)continue;
                        const [mm,value]=entry;
                        if(typeof mm==='string'&&/^[1-9]\d{0,5}$/.test(mm)&&
                            typeof value==='string'&&(value===''||CapsFamily.explicitInches(value)))
                            state.savedLengths.set(mm,value);
                    }
                if(data?.schema==='caps-bolt-mapping-table/v1'&&Array.isArray(data.nominalReviews)&&data.nominalReviews.length<=250)
                    for(const [mm,review] of data.nominalReviews){
                        if(state.savedLengths.has(mm)&&review?.schema===CapsFamily.nominalReviewSchema&&typeof review.key==='string'&&
                            ['db','override','blank'].includes(review.choice)&&typeof review.reference==='string'&&review.reference.length<=240)
                            state.nominalReviews.set(mm,review);
                    }
            }catch{/* An invalid browser save does not stop re-extraction. */}
        }
        boltMappingStates.set(word,state);
        return state;
    }
    function workbookBoltMatches(row){
        const v=row.values;
        const material=discovery.tables.get(source.classIdentity?.tableId)?.[0]?.[0]?.heading?.trim().replace(/\s+/g,' ');
        return (repoBoltMappings.materialMappings??[]).filter(m=>m.classMaterial.trim().replace(/\s+/g,' ')===material&&
            CapsFamily.variantMasterKey(v.class_number,v.revision,v.family,m.title)===row.key&&
            /^[A-Z0-9]{2,12}$/.test(m.variantCode)&&row.wordDefinitions.some(d=>d.code===m.wordCode));
    }
    function simpleBoltChoice(row,state){
        if(state.saved.has(row.key))return state.saved.get(row.key);
        const v=row.values;
        const matches=repoBoltMappings.mappings.filter(m=>m&&String(m.classId)===v.class_number&&m.revision===v.revision&&m.family===v.family&&
            typeof m.title==='string'&&CapsFamily.variantMasterKey(m.classId,m.revision,m.family,m.title)===row.key&&
            /^[A-Z0-9]{2,12}$/.test(m.variantCode)&&row.wordDefinitions.some(d=>d.code===m.wordCode));
        if(matches.length)return matches.length===1?{...matches[0],reference:'Repository CAPS mapping JSON'}:null;
        const exact=workbookBoltMatches(row),unique=new Map(exact.map(m=>[JSON.stringify([m.wordCode,m.variantCode]),m]));
        if(unique.size!==1)return null;
        const chosen=[...unique.values()][0];
        return {...chosen,reference:'DB bolt master: short names bolts row '+exact.filter(m=>m.wordCode===chosen.wordCode&&m.variantCode===chosen.variantCode).map(m=>m.sourceRow).join(', ')};
    }
    function syncSimpleBoltPolicy(){
        if(!source)return;
        const rows=simpleBoltRows(),state=simpleBoltState(source);
        // Snapshot every applied mapping. A tab change or filter never applies pending edits.
        policy.boltMappingNominals={...repoBoltMappings.nominalInches};
        if(state.savedLengths.size){
            policy.boltMappingSaved=Object.fromEntries([...state.savedLengths].map(([mm,value])=>[mm,{value,review:state.nominalReviews.get(mm)??null}]));
            policy.boltMappingAuthority={...repoBoltMappingAuthority};
        }else{delete policy.boltMappingSaved;
            if(repoBoltMappingAuthority.status!=='available')policy.boltMappingAuthority={...repoBoltMappingAuthority};
            else delete policy.boltMappingAuthority;}
        policy.variantMaster=CapsFamily.compileBoltMappings(rows,new Map(rows.map(row=>[row.key,simpleBoltChoice(row,state)])));
    }
    function repoBoltOptions(row){
        const v=row.values;
        return repoBoltMappings.options.filter(m=>m&&m.family===v.family&&typeof m.title==='string'&&Array.isArray(m.codes)&&
            CapsFamily.variantMasterKey(v.class_number,v.revision,v.family,m.title)===row.key).flatMap(m=>m.codes)
            .filter(code=>typeof code==='string'&&/^[A-Z0-9]{2,12}$/.test(code));
    }
    function saveSimpleBoltState(state){
        if(state.store)try{
            localStorage.setItem(state.store,JSON.stringify({schema:'caps-bolt-mapping-table/v1',rows:[...state.saved],
                lengths:[...state.savedLengths],nominalReviews:[...state.nominalReviews]}));
        }catch{state.notice+=' The mappings could not be saved in this browser.';}
    }
    // One decision per class/revision/mm, shared across both bolt families.
    // The UI is an adapter to the common conflict engine; the mapping gate
    // independently enforces the same current authority on every receiving row.
    function paintNominalMappingConflicts(section,state,allRows,word,family,host){
        const groups=new Map(), matrices=new Map(['standard','coated'].flatMap(f=>discovery.matrices[f].map(m=>[m.id,m])));
        for(const row of allRows){
            const m=matrices.get(row.matrixId);
            if(!m)continue;
            for(const [i,r] of (discovery.tables.get(m.id)??[]).slice(m.start).entries()){
                const mm=r[4]?.text?.trim(),mesc=r[5]?.text?.trim();
                if(!state.savedLengths.has(mm)||!/^\d{10}$/.test(mesc??'')||!r[4]?.fact?.id||!r[5]?.fact?.id)continue;
                const result=CapsFamily.nominalMappingReview(mm,policy,word.classIdentity);
                const w=result?.nominalConflict;if(!w)continue;
                const group=groups.get(w.key)??{w,uses:[]};
                group.uses.push({detail:row.values.family+' · DN '+r[0]?.text+' · '+m.title+' · MESC '+mesc+' · Table '+m.number+' row '+(m.start+i+1),
                    evidence:r[4].fact,mesc,physical:r[5].fact.id});groups.set(w.key,group);
            }
        }
        if(!groups.size)return;
        const records=[...groups.values()].map(({w,uses})=>{
            const unique=[...new Map(uses.map(u=>[u.physical,u])).values()];
            const detail=w.dbStatus==='available'?(w.dbValue===null?'No exact pair in loaded DB':'DB nominal mm/inch pair'+(w.dbRow?' · workbook row '+w.dbRow:'')):
                'DB '+w.dbStatus+'; no qualified saved override';
            return {key:w.key,w,category:'Nominal bolt length (Y)',size:w.mm+' mm (X)',occurrence:unique.length+' physical Word use'+(unique.length===1?'':'s'),
                location:'Class '+w.classId+' Rev '+w.revision+' · all selected Standard/Coated uses · '+
                    (w.disposition==='db-default'?'Effective: DB '+w.dbValue+' in (default)':w.disposition==='override-reviewed'?'Effective: referenced override '+w.savedValue+' in':'No qualified nominal value; review required'),
                candidates:[
                    {id:'override',value:w.savedRaw+' in (saved browser edit)',optionLabel:'Keep saved value with engineering reference',
                        detail:'Previous saved value · '+unique.length+' physical uses',evidence:unique[0]?.evidence,sources:unique,
                        requiresReference:true,selectable:w.dbStatus==='available'},
                    {id:'db',value:w.dbValue===null?detail:w.dbRaw+' in (DB)',optionLabel:'Use current DB value (default)',detail,
                        selectable:w.dbStatus==='available'&&w.dbValue!==null},
                    {id:'blank',value:'Leave nominal inch length blank',optionLabel:'Leave Y blank / unresolved',
                        detail:'No nominal value approved; physical Word length X retained.'}
                ]};
        });
        const current=()=>source===word&&family===mescFamily&&host.contains(section);
        const defaults=records.filter(r=>r.w.disposition==='db-default').length, overrides=records.filter(r=>r.w.disposition==='override-reviewed').length;
        const unresolved=records.length-defaults-overrides;
        const summaryText=[defaults?defaults+' DB default'+(defaults===1?'':'s')+' applied (optional review)':'',
            overrides?overrides+' referenced override'+(overrides===1?'':'s')+' (optional review)':'',
            unresolved?unresolved+' nominal value'+(unresolved===1?'':'s')+' unresolved':''].filter(Boolean).join(' · ');
        CapsConflictReview.mount({host:section,records,current,summaryText,linkEvidence:wordLink,title:'Nominal bolt length conflict review',
            candidateHeading:'Saved / current DB nominal length',selectHeading:'Selectable authority',sizeHeading:'Word length (mm)',
            occurrenceHeading:'Affected Word uses',summaryLabel:'nominal length differences',openerLabel:'Review / override nominal values',
            panelAttribute:'nominalMappingReview',confirmLabel:'Confirm nominal selections',
            referenceLabel:'Engineering reference (required to keep saved override)',referenceAria:'Nominal override engineering reference',
            emptyChoiceLabel:'Choose authority',referencePlaceholder:'Required only for an explicit saved override',
            instruction:'An exact current DB pair is already applied by default. Open this review only to override, restore DB authority, or explicitly leave Y blank. An override needs an engineering reference. If DB authority is missing or unavailable, the affected rows stay unresolved; other rows remain downloadable. Word links show metric length X, not authority for Y.',
            apply:selected=>{
                if(!current())return;
                for(const {record,candidate,reference} of selected){
                    const w=CapsFamily.nominalMappingReview(record.w.mm,policy,word.classIdentity)?.nominalConflict;
                    if(!w||w.key!==record.key)continue;
                    let value=w.savedValue,key=w.key;
                    if(candidate.id==='db'){
                        if(w.dbStatus!=='available'||w.dbValue===null)continue;
                        value=w.dbValue;const tuple=JSON.parse(key);tuple[tuple.length-1]=value;key=JSON.stringify(tuple);
                    }else if(candidate.id==='override'){
                        if(w.dbStatus!=='available'||!reference.trim())continue;
                    }else if(candidate.id==='blank')value='';
                    else continue;
                    const ref=reference.trim()|| (candidate.id==='db'?'User selected current DB nominal pair':'User explicitly left Y blank');
                    state.savedLengths.set(w.mm,value);
                    state.nominalReviews.set(w.mm,{schema:CapsFamily.nominalReviewSchema,key,choice:candidate.id,reference:ref,
                        previousValue:w.savedRaw,dbValue:w.dbValue,dbSha:w.dbSha,dbRow:w.dbRow});
                    state.pendingLengths.delete(w.mm);
                }
                state.notice='Reviewed nominal selections applied for this class and revision.';
                saveSimpleBoltState(state);rerunBoltMappings();
            }});
    }
    function renderSimpleBoltMappings(){
        const host=el('mesc-variant-master'),word=source, family=mescFamily;
        host.hidden=!word||!['all','standard','coated'].includes(family);
        host.replaceChildren();
        if(host.hidden)return;
        const state=simpleBoltState(word);
        const allRows=simpleBoltRows(),rows=allRows.filter(row=>family==='all'||row.values.family===family);
        const lengths=new Map();
        for(const row of rows)for(const [,,,mm] of row.previewRows)
            if(typeof mm==='string'&&/^[1-9]\d{0,5}$/.test(mm))lengths.set(mm,(lengths.get(mm)??0)+1);
        const section=make('section'),table=make('table'),head=make('thead'),hr=make('tr'),body=make('tbody'),scroll=make('div');
        const label=make('h4','Boltset mapping · editable table');
        label.id='mesc-editable-boltset-heading';section.setAttribute('aria-labelledby',label.id);
        scroll.className='caps-bolt-mapping-scroll';scroll.setAttribute('aria-label','Boltset mapping and nominal lengths');
        scroll.setAttribute('role','region');scroll.tabIndex=0;
        section.dataset.boltMappingTable='';section.className='caps-word-master-draft caps-simple-bolt-mapping';
        for(const label of ['K · Word boltset heading','H · CAPS short name','Notes']){
            const th=make('th',label);th.scope='col';hr.append(th);
        }
        head.append(hr);table.append(head,body);
        const action=make('button','Re-extract CAPS data'),status=make('p');
        action.type='button';status.setAttribute('role','status');
        const queue=row=>state.pending.has(row.key)?state.pending.get(row.key):simpleBoltChoice(row,state);
        const hint=()=>{const n=rows.filter(r=>state.pending.has(r.key)).length+
                [...lengths.keys()].filter(mm=>state.pendingLengths.has(mm)).length;
            status.textContent=n?(state.notice?state.notice+' ':'')+n+' edit'+(n===1?'':'s')+' pending. Re-extract to update the preview and CSV.':
                state.notice||(repoBoltMappingUnavailable?'Repository catalogue did not load; no exact DB authority; saved nominal values remain unresolved unless explicitly blank.':
                    'Saved codes are shown below. Check or change them, then re-extract. Word data that is missing stays separate from the code choices.');};
        for(const row of rows){
            const v=row.values, tr=make('tr'), heading=make('td',row.mappingLabel), input=make('td'), note=make('td');
            tr.dataset.boltMappingRow=row.matrixId;
            heading.append(make('small',row.loc+' · '+v.family+' · '+row.previewRows.length+' Word rows'));
            const chosen=queue(row), definitions=row.wordDefinitions;
            const workbook=workbookBoltMatches(row), matched=[...repoBoltOptions(row),...workbook.map(m=>m.variantCode)];
            const cached=CapsFamily.boltShortNameOptions(boltShortNameReferences,word.classIdentity,v.family,v.assembly_title).map(x=>x.code);
            const codes=[...new Set([...matched,...cached,chosen?.variantCode].filter(code=>typeof code==='string'&&/^[A-Z0-9]{2,12}$/.test(code)))];
            const select=make('select');select.setAttribute('aria-label','CAPS short name for '+row.mappingLabel);
            const add=(label,value)=>{const option=make('option',label);option.value=value;select.append(option);};
            add('No code selected','');
            const withDef=(label,d)=>definitions.length>1?label+' · Word '+d.code+' ('+d.material+')':label;
            // H is selectable even if the Word table has no resolvable G/material.
            // A blank Word code is not qualified; an unmapped physical row may export with blanks.
            const wordChoices=definitions.length?definitions:[{code:''}];
            for(const code of codes){
                if(definitions.length>1)add(code+' · Word definition not selected',JSON.stringify([code,'']));
                for(const d of wordChoices)add(withDef(code,d),JSON.stringify([code,d.code]));
            }
            for(const d of wordChoices)add(withDef('Enter a different code…',d),JSON.stringify(['@new',d.code]));
            if(chosen?.variantCode){
                const wordCode=definitions.some(d=>d.code===chosen.wordCode)?chosen.wordCode:
                    !chosen.wordCode&&definitions.length===1?definitions[0].code:'';
                const value=JSON.stringify([chosen.variantCode,wordCode]);
                if([...select.options].some(x=>x.value===value))select.value=value;
            }
            const custom=make('input');custom.type='text';custom.maxLength=12;custom.hidden=true;
            custom.setAttribute('aria-label','Edit CAPS short name for '+row.mappingLabel);
            const stage=(variantCode,wordCode)=>{
                if(source!==word||family!==mescFamily||!host.contains(select))return;
                 state.notice='';state.pending.set(row.key,{variantCode,wordCode,reference:'CAPS mapping table: user selection'});
                const d=definitions.find(x=>x.code===wordCode);
                note.textContent=variantCode&&!/^[A-Z0-9]{2,12}$/.test(variantCode)?'Use 2–12 letters or digits; invalid code remains unresolved.':
                    d?'Word '+d.code+' · '+d.material+' · '+d.loc:!definitions.length?'No matching Word studbolt definition/material. The code is saved separately.':
                        variantCode?'Choose the matching Word definition in this dropdown.':'No CAPS code selected; valid physical rows download with a blank H.';
                hint();
            };
            select.onchange=()=>{
                const [code,wordCode]=select.value?JSON.parse(select.value):['',''];
                custom.hidden=code!=='@new';
                if(code==='@new'){custom.value='';custom.focus();stage('',wordCode);}
                else stage(code,wordCode);
            };
            custom.oninput=()=>{
                const [,wordCode]=JSON.parse(select.value);
                custom.value=custom.value.toUpperCase().trim();stage(custom.value,wordCode);
            };
            const d=definitions.find(x=>x.code===chosen?.wordCode);
            note.textContent=!chosen&&new Set(workbook.map(m=>JSON.stringify([m.wordCode,m.variantCode]))).size>1?'Workbook conflict: '+workbook.map(m=>m.variantCode+' (row '+m.sourceRow+')').join(' / ')+'. Select explicitly; no code assigned.':d?'Word '+d.code+' · '+d.material+' · '+d.loc:
                !definitions.length?'No matching Word studbolt definition/material. CAPS codes are still selectable.':
                definitions.length>1?'Choose the code with the matching Word definition.':'Select a CAPS short name.';
            input.append(select,custom);tr.append(heading,input,note);body.append(tr);
        }
        // Keep ambiguous source headings visible without assigning them a guessed family or code.
        for(const gap of (discovery.boltHeadingReviews??[]).filter(g=>family==='all'||!g.family||g.family===family)){
            const tr=make('tr');tr.append(make('td',gap.title||gap.rawTitle||'Unmatched Word heading'),make('td','—'),
                make('td','Ambiguous Word heading: no code applied. Review the source table.'));body.append(tr);
        }
        if(lengths.size){
            const group=make('tbody'), divider=make('tr');
            const title=make('th','Nominal bolt lengths · column Y');
            title.colSpan=3;title.scope='rowgroup';divider.append(title);group.append(divider);
            for(const mm of [...lengths.keys()].sort((a,b)=>Number(a)-Number(b))){
                const tr=make('tr'), metric=make('th',mm+' mm from Word'), cell=make('td'), note=make('td');
                metric.scope='row';
                const box=make('input');box.type='text';box.maxLength=20;box.placeholder='Not supplied';
                box.setAttribute('aria-label','Nominal bolt length (in) for '+mm+' mm');
                tr.dataset.nominalBoltMm=mm;
                const repo=repoBoltMappings.nominalInches?.[mm],effective=CapsFamily.nominalMappingReview(mm,policy,word.classIdentity);
                // Show the actual receiving value, not an unapproved historical
                // edit. The historical value is retained in the optional review.
                box.value=state.pendingLengths.has(mm)?state.pendingLengths.get(mm):
                    effective?.status==='resolved'?effective.value:
                    effective?.status==='left-blank'?'':effective?.status==='authority-conflict'?'':state.savedLengths.has(mm)?state.savedLengths.get(mm):repo??'';
                const explain=(pending=false)=>{
                    const value=box.value.trim(),invalid=Boolean(value&&!CapsFamily.explicitInches(value));
                    const conflict=CapsFamily.nominalMappingReview(mm,policy,word.classIdentity)?.nominalConflict;
                    box.setAttribute('aria-invalid',String(invalid));
                    note.textContent=invalid?'Enter a positive inch value, e.g. 4 3/4. Invalid values are not applied.':
                        pending?'Edited · pending re-extraction':conflict?.disposition==='db-default'?
                            'DB default applied · saved '+conflict.savedRaw+' in retained for optional override.':
                        conflict?.disposition==='override-reviewed'?'Referenced override applied · '+(conflict.dbValue===null?'no exact DB pair':'DB default '+conflict.dbValue+' in')+'; optional review.':
                        conflict?'No exact current DB authority; affected rows held.':!value?'No nominal value; Word length in X is retained.':state.savedLengths.has(mm)?'Saved value matches current DB':'DB nominal-length table (default)';
                    note.append(make('small',lengths.get(mm)+' Word row'+(lengths.get(mm)===1?'':'s')+' in this view'));
                };
                box.oninput=()=>{
                    if(source!==word||family!==mescFamily||!host.contains(box))return;
                    state.notice='';state.pendingLengths.set(mm,box.value.trim());explain(true);hint();
                };
                explain(state.pendingLengths.has(mm));cell.append(box);tr.append(metric,cell,note);group.append(tr);
            }
            table.append(group);
        }
        action.onclick=()=>{
            if(source!==word||family!==mescFamily||!host.contains(action))return;
            for(const row of rows){
                const staged=state.pending.has(row.key)?state.pending.get(row.key):
                    simpleBoltChoice(row,state);
                if(staged){
                    const wordCode=!staged.wordCode&&row.wordDefinitions.length===1?row.wordDefinitions[0].code:staged.wordCode;
                    state.saved.set(row.key,{...staged,wordCode});
                }
                state.pending.delete(row.key);
            }
            let invalid=0;
            for(const mm of lengths.keys()){
                if(!state.pendingLengths.has(mm))continue;
                const value=state.pendingLengths.get(mm),normal=value?CapsFamily.explicitInches(value):'';
                if(normal===null){invalid++;continue;}
                if(CapsFamily.explicitInches(state.savedLengths.get(mm))!==normal||normal==='')state.nominalReviews.delete(mm);
                state.savedLengths.set(mm,normal);state.pendingLengths.delete(mm);
            }
            state.notice='CAPS data re-extracted for '+(family==='all'?'all boltset families':family+' boltsets')+'.'+
                (invalid?' Invalid nominal edits were not applied; prior values were retained.':'');
            saveSimpleBoltState(state);
            const refreshAll=family==='all';
            if(refreshAll)el('mesc-first-batch-run').click();else renderMescFirst();
            host.querySelector('button')?.focus();
        };
        scroll.append(table);
        section.append(label,make('p','Edit H codes or nominal inch lengths (Y) only if needed. Word headings and mm (X) stay unchanged. Edits are saved in this browser for this class and revision.'),scroll,action,status);
        paintNominalMappingConflicts(section,state,allRows,word,family,host);host.append(section);hint();
    }

    const masterViews=[
        {id:'mesc-instrument-master',policyKey:'instrumentMaster',label:'instrument boltsets',store:'caps-instrument-bolt-master/v1',
            inputLabel:'Instrument boltset master CSV',template:'caps-instrument-bolt-master-template.csv',filterFamily:true,
            explain:'Approved rows require matching Word uses. Reference-only rows remain visible but never export.',
            parse:CapsFamily.parseInstrumentMaster,columns:CapsFamily.instrumentMasterColumns,
            headers:['Family','Pipe DN','MESC','CAPS code','Disposition','Source'],
            preview:e=>[e.family,e.pipe,e.mesc,e.variantCode,e.disposition,e.reference]}
    ];

    const masterDrafts=new WeakMap();
    const nominalPairStore='caps-nominal-reference-pairs/v1';
    let nominalPairReference=null;
    try{
        const x=JSON.parse(localStorage.getItem(nominalPairStore)||'null');
        if(x&&typeof x.csv==='string'&&typeof x.label==='string'&&x.label.length<=255)
            nominalPairReference={...x,values:CapsFamily.parseNominalReferencePairs(x.csv)};
    }catch{/* A stale browser reference never activates a lookup. */}
    const boltShortNameStore='caps-bolt-short-name-references/v1';
    let boltShortNameReferences=[];
    try{
        const raw=localStorage.getItem(boltShortNameStore);
        if(raw)boltShortNameReferences=CapsFamily.parseBoltShortNameReferences(raw);
    }catch{/* Invalid reference-only cache must not affect production. */}
    const draftFieldLabels={word_studbolt_code:'Word short name (G)',caps_variant_code:'CAPS variant (H)',
        nominal_length_in:'Nominal length in (Y)',bolt_count:'Count',bolt_diameter_in:'Bolt dia in',bolt_length_mm:'Bolt length mm',source_reference:'Value source',disposition:'Use as'};
    function makeWordMasterDraft(config,host,activate,savedEntries){
        const kind=config.id.split('-')[1],word=source;
        const getSelections=()=>Object.fromEntries(['standard','coated'].map(f=>[f,selections.get(f)??initial(f)]));
        const scope=()=>JSON.stringify(Object.values(getSelections()).map(x=>[x.matrixIds,x.contextIds]));
        let states=masterDrafts.get(word);
        if(!states){states=new Map();masterDrafts.set(word,states);}
        let state=states.get(kind);
        if(!state||state.scope!==scope()){
            state={scope:scope(),page:0,entryRefs:{...savedEntries,...policy[config.policyKey]},includePairs:kind!=='variant',draft:null,edits:state?.edits??new Map(),pendingHeadings:state?.pendingHeadings??new Map()};
            states.set(kind,state);
        }
        // A late-loading workbook must invalidate a blank or stale draft, not approve it.
        if(kind==='instrument'&&state.workbook!==repoBoltMappings){
            state.workbook=repoBoltMappings;state.draft=null;state.reviewed=null;state.reviewedCsv=null;
        }
        const panel=make('details'),caption=make('summary',kind==='variant'?'Boltset mappings: K to H':'Review Word-prefilled table'),header=make('p'),
            status=make('p'),review=make('div'),preview=make('p'),controls=make('div');
        status.setAttribute('role','status');
        panel.dataset.wordMasterDraft=kind;
        panel.className='caps-word-master-draft';
        panel.open=state.open??kind==='variant';
        const reset=()=>{
            state.page=0;state.reviewed=null;state.draft=null;show();
        };
        const pairLabel=make('label','Load nominal reference pairs ');
        const pairInput=make('input');
        pairInput.type='file';pairInput.accept='.csv,text/csv';pairInput.setAttribute('aria-label','Nominal reference pairs CSV');
        pairLabel.append(pairInput);
        const saved=make('button','Use saved lookup as draft reference'), keepPairs=make('button','Keep reference pairs in this browser');
        const pagePrev=make('button','Previous draft rows'),pageNext=make('button','Next draft rows');
        const validate=make('button','Review completed draft rows'),use=make('button','Apply reviewed rows to this Word file'),
            saveReviewed=make('button','Save reviewed rows and apply'),quick=make('button','Confirm exact prefilled instrument boltsets');
        quick.hidden=true;
        for(const b of [saved,keepPairs,pagePrev,pageNext,validate,use,saveReviewed,quick])b.type='button';
        saved.disabled=!savedEntries||!Object.keys(savedEntries).length;
        const clearReview=()=>{
            state.reviewed=null;state.reviewedCsv=null;state.reviewedFamily=null;use.disabled=saveReviewed.disabled=true;preview.textContent='';
        };
        const skips=kind==='variant'?mappingSkips(word):new Set();
        const selected=rows=>kind==='variant'&&mescFamily!=='all'?rows.filter(r=>r.values.family===mescFamily):rows;
        const freshDraft=()=>CapsFamily.buildMasterDraft(kind,word,discovery,getSelections(),
            {entries:state.entryRefs,pairs:state.includePairs?nominalPairReference?.values:null,pairLabel:nominalPairReference?.label,
                ...(kind==='instrument'?{boltWorkbook:repoBoltMappings}:{})});
        const draft=()=>{
            if(!state.draft){
                state.draft=freshDraft();
                for(const row of state.draft.rows){
                    const patch=state.edits.get(row.key);
                    if(!patch)continue;
                    for(const [k,v] of Object.entries(patch))if(row.editable.includes(k))row.values[k]=v;
                    if(kind==='instrument'&&Object.hasOwn(patch,'word_studbolt_code'))
                        row.values.material_description=row.wordDefinitions.find(x=>x.code===row.values.word_studbolt_code)?.material??'';
                    row.edited=true;
                }
            }
            return state.draft;
        };
        const quickRows=()=>kind==='instrument'?draft().rows.filter(r=>r.exactInstrumentPrefill&&!r.edited&&
            !Object.hasOwn(policy.instrumentMaster??{},r.key)):[];
        function refreshQuick(){
            const rows=quickRows();
            quick.hidden=!rows.length;
            quick.disabled=!rows.length;
            quick.textContent='Confirm '+rows.length+' exact prefilled instrument boltset'+(rows.length===1?'':'s')+' for this file';
        }
        quick.onclick=()=>{
            if(kind!=='instrument'||source!==word||state.scope!==scope()||!host.contains(panel)||state.workbook!==repoBoltMappings)return;
            try{
                const rows=quickRows(),fresh=new Map(freshDraft().rows.map(r=>[r.key,r]));
                if(!rows.length||rows.some(r=>!fresh.get(r.key)?.exactInstrumentPrefill||
                    JSON.stringify(fresh.get(r.key).values)!==JSON.stringify(r.values)))throw Error('Source or reference changed; reopen the draft review.');
                const approved=rows.map(r=>({...r,values:{...r.values,disposition:'approved',
                    source_reference:r.values.source_reference+'; confirmed for this Word file'}}));
                const compiled=CapsFamily.compileMasterDraft(kind,approved);
                if(!compiled.entries||compiled.omitted||Object.keys(compiled.entries).length!==rows.length)
                    throw Error('A prefilled row is incomplete; review it manually.');
                const verified=CapsFamily.instrumentCatalogue(discovery,getSelections().standard,word.classIdentity,compiled.entries);
                if(Object.values(verified).filter(r=>r.confirmed).length!==rows.length)
                    throw Error('The exact Word uses or dimensions changed; review the evidence.');
                // File-local only. No persisted master or approval for another source.
                activate({...policy.instrumentMaster,...compiled.entries});
            }catch(error){preview.textContent=error.message;}
        };
        let painted=false,referencePicker=null;
        function show(){
            if(!panel.open)return;
            painted=true;
            keepPairs.disabled=!nominalPairReference;
            const all=draft(),q={...all,rows:selected(all.rows)}, size=25,last=Math.max(0,Math.ceil(q.rows.length/size)-1);
            state.page=Math.min(state.page,last);
            const begin=size*state.page;
            header.textContent='Word fields are locked. Enter missing values from independently approved sources, never from a CAPS benchmark. Changing a value requires its own source. Saving updates reviewed rows and keeps other saved rows. Nothing applies until reviewed. '+
                (state.includePairs&&nominalPairReference?'Nominal reference: '+nominalPairReference.label+'. ':'')+
                (state.entryRefs?'Saved/imported lookup checked for exact reference matches only. ':'')+
                (q.held?q.held+' unsupported or duplicate Word positions are not eligible for a draft.':'');
            review.replaceChildren();
            if(kind==='variant'){
                const skipped=q.rows.filter(r=>skips.has(r.matrixId)).reduce((n,r)=>n+r.previewRows.length,0);
                review.append(make('p','Column K is the Word mapping item. One H code per heading. '+skipped+' Word rows skipped for this scope.'));
                const gaps=(discovery.boltHeadingReviews??[]).filter(g=>mescFamily==='all'||!g.family||mescFamily===g.family);
                const instruments=(discovery.instrumentBolts??[]).reduce((n,g)=>n+(g.uses?.length??0),0);
                if(instruments)review.append(make('p',instruments+' instrument assembly uses are reviewed separately under Instrument boltsets.'));
                if(discovery.matrices.standard.some(m=>m.dialect&&m.kind==='bolt')&&mescFamily!=='coated')
                    review.append(make('p','Compact standard bolt tables use the separate Standard Boltset Review.'));
                for(const g of gaps){
                    const box=make('div'), select=make('select'), yes=make('button','Confirm for this file'),skip=make('button',skips.has(g.id)?'Reopen heading':'Skip heading');
                    box.append(make('p','Word heading: '+g.raw+' | '+g.count+' rows. '+g.reason));
                    box.append(boltPreview(g.cells,'Word heading table '+g.number+'; values table '+g.bodyTable));
                    if(g.candidates.length&&!skips.has(g.id)){
                        select.setAttribute('aria-label','Suggested K mapping for '+g.raw);
                        const blank=make('option','Choose a subgroup');blank.value='';select.append(blank);
                        for(const c of g.candidates){const o=make('option',c.title);o.value=c.title;select.append(o);}
                        select.value=state.pendingHeadings.get(g.id)??'';
                        yes.type='button';yes.disabled=!select.value;
                        select.onchange=()=>{state.pendingHeadings.set(g.id,select.value);yes.disabled=!select.value;};
                        yes.onclick=()=>confirmBoltHeading(word,g,select.value);
                        box.append(select,yes);
                    }
                    skip.type='button';skip.onclick=()=>{if(skips.has(g.id))skips.delete(g.id);else skips.add(g.id);clearReview();show();};
                    box.append(skip);review.append(box);
                }
            }
            pagePrev.disabled=!state.page;pageNext.disabled=state.page>=last;validate.disabled=!q.rows.length;
            use.disabled=saveReviewed.disabled=!state.reviewed;refreshQuick();
            if(!q.rows.length){
                review.append(make('p','No eligible Word rows in the selected source tables.'));
                return;
            }
            review.append(make('p','Showing '+(begin+1)+'–'+Math.min(begin+size,q.rows.length)+' of '+q.rows.length+' draft rows across the selected families.'));
            const wrap=make('div');wrap.className='caps-master-table-scroll';
            const table=make('table'),thead=make('thead'),head=make('tr'),body=make('tbody');
            if(kind==='variant')table.className='caps-bolt-mapping-table';
            if(kind==='instrument')table.className='caps-instrument-draft-table';
            let cols=kind==='nominal'?['nominal_length_in','source_reference']:
                kind==='variant'?['caps_variant_code','word_studbolt_code','source_reference']:
                ['word_studbolt_code','caps_variant_code','bolt_count','bolt_diameter_in','bolt_length_mm','nominal_length_in','disposition','source_reference'];
            // Do not allocate narrow columns to immutable values already shown as one readable Word item.
            if(kind==='instrument')cols=cols.filter(k=>!['word_studbolt_code','bolt_count','bolt_diameter_in','bolt_length_mm'].includes(k)||
                q.rows.some(row=>row.editable.includes(k)));
            for(const label of kind==='variant'?['K · Comp Description bolts','H · Short name bolts','Remarks']:
                ['Word source','Word fields',...cols.map(k=>draftFieldLabels[k]),'Provenance']){
                const th=make('th',label);th.scope='col';head.append(th);
            }
            thead.append(head);table.append(thead,body);wrap.append(table);review.append(wrap);
            for(const [i,row] of q.rows.slice(begin,begin+size).entries()){
                const n=begin+i+1,v=row.values,tr=make('tr');tr.dataset.draftRow=String(n);
                const name=make('th',row.label);name.scope='row';
                name.append(make('small',row.loc));
                if(kind==='variant'){
                    if(row.mappingLabel!==row.label)name.append(make('small','Matched subgroup: '+row.mappingLabel));
                    name.append(boltPreview(row.previewRows,'Original Word heading: '+row.rawTitle+' | Table '+row.titleTable+' | '+row.matchedHeading));
                }
                tr.append(name);
                const dimensions=[v.family,v.class_number+' · '+v.revision,
                    ...(v.pipe_dn?['DN '+v.pipe_dn,'MESC '+v.mesc]:[]),
                    ...(kind==='nominal'?[v.bolt_count+' × '+v.bolt_diameter_in+' in · '+v.bolt_length_mm+' mm']:[])];
                const wordFields=make('td',(kind==='variant'?row.previewRows.length+' rows · ':'')+dimensions.join(' · '));
                if(kind==='instrument'){
                    const compact=[...(!cols.includes('word_studbolt_code')?[v.word_studbolt_code]:[]),
                        ...(['bolt_count','bolt_diameter_in','bolt_length_mm'].every(k=>!cols.includes(k))?
                            [v.bolt_count+' × '+v.bolt_diameter_in+' in × '+v.bolt_length_mm+' mm']:[])];
                    if(compact.length)wordFields.append(make('small',compact.join(' · ')));
                    if(v.material_description)wordFields.append(make('small',v.material_description));
                }
                if(kind==='variant'){
                    name.append(make('small',wordFields.textContent));
                }else tr.append(wordFields);
                const omitted=kind==='variant'&&skips.has(row.matrixId);
                const origin=make('td'),originText=make('span',omitted?'Skipped':row.edited?'Edited by operator':
                    kind==='variant'&&policy.variantMaster?.[row.key]?'Applied to this file':row.authority);
                const inputs=kind==='variant'?make('td'):null;
                if(inputs){inputs.className='caps-bolt-mapping-inputs';tr.append(inputs);}
                else origin.append(originText);
                for(const k of cols){
                    const td=inputs??make('td');
                    if(!inputs)tr.append(td);
                    if(!row.editable.includes(k)){
                        if(inputs)name.append(make('small',draftFieldLabels[k]+': '+(v[k]||'—')));
                        else td.textContent=v[k]||'—';
                        continue;
                    }
                    const available=k==='word_studbolt_code'?(row.wordDefinitions??[]).map(x=>x.code):row.domains?.[k];
                    const value=make(available?'select':'input');
                    value.setAttribute('aria-label',draftFieldLabels[k]+' row '+n);
                    if(available){
                        for(const k of ['',...available]){const choice=make('option',k||'Choose from Word');choice.value=k;value.append(choice);}
                    }else{value.type='text';value.maxLength=k==='source_reference'?240:k==='caps_variant_code'?12:24;}
                    value.value=v[k]??'';
                    value.disabled=omitted;
                    if(kind==='variant'&&k==='source_reference'&&v[k]?.includes('; confirm ')){
                        value.value='';value.placeholder='Enter independently approved source';
                    }
                    value.oninput=()=>{
                        if(v[k]===value.value.trim())return;
                        v[k]=value.value.trim();row.edited=true;originText.textContent='Edited by operator';clearReview();
                        const patch=state.edits.get(row.key)??{};
                        patch[k]=v[k];state.edits.set(row.key,patch);
                        if(k==='word_studbolt_code'&&kind==='instrument'){
                            v.material_description=row.wordDefinitions.find(x=>x.code===v[k])?.material??'';
                            wordFields.replaceChildren(document.createTextNode(dimensions.join(' · ')));
                            if(v.material_description)wordFields.append(make('small',v.material_description));
                        }
                        if(k!=='source_reference'&&k!=='disposition'){
                            const ref=tr.querySelector('[data-draft-reference]');
                            v.source_reference='';patch.source_reference='';
                            if(ref){ref.value='';ref.placeholder='Enter the source for this edited value';}
                        }
                        refreshQuick();
                    };
                    if(k==='source_reference'){value.dataset.draftReference='true';if(kind==='instrument')value.title=v[k]??'';}
                    if(inputs&&k==='source_reference'){
                        const label=make('label','Approved value source');
                        label.append(value);td.append(label);
                    }else if(!(kind==='variant'&&k==='caps_variant_code'))td.append(value);
                    if(kind==='instrument'&&k==='source_reference'&&row.exactInstrumentPrefill)
                        td.append(make('small',v[k]));
                    if(kind==='variant'&&k==='caps_variant_code'){
                        const options=CapsFamily.boltShortNameOptions(boltShortNameReferences,word.classIdentity,v.family,v.assembly_title);
                        const scoped=options.filter(x=>x.sources.some(r=>
                            r.classId===String(word.classIdentity.classId)&&r.revision===word.classIdentity.classRevision));
                        const suggested=options.length===1?options[0]:scoped.length===1?scoped[0]:null;
                        const choose=make('select');choose.setAttribute('aria-label','Short-name suggestions for '+row.label);
                        const add=(id,label)=>{const o=make('option',label);o.value=id;choose.append(o);};
                        add('',suggested?'Suggested: '+suggested.code:'Select a short name');
                        if(v[k]&&!options.some(x=>x.code===v[k]))add(v[k],v[k]+' (current)');
                        for(const x of options)add(x.code,x.code);
                        if(!options.length)add('@catalog','Load short-name catalog…');
                        add('@manual','Enter a different code…');
                        if(v[k])add('@clear','Clear draft short name');
                        choose.value=v[k]??'';
                        choose.disabled=omitted;
                        value.hidden=true;
                        choose.onchange=()=>{
                            if(source!==word)return;
                            const choice=choose.value;
                            if(choice==='@catalog'){choose.value=v[k]||'';referencePicker?.click();return;}
                            if(choice==='@manual'){value.hidden=false;value.focus();value.select();return;}
                            if(!choice){choose.value=v[k]||'';return;}
                            value.hidden=true;
                            value.value=choice==='@clear'?'':choice;
                            value.dispatchEvent(new Event('input',{bubbles:true}));
                            if(choice==='@clear'){show();review.querySelector('[data-draft-row="'+n+'"] .caps-bolt-mapping-inputs select')?.focus();}
                            else if(![...choose.options].some(o=>o.value==='@clear'))add('@clear','Clear draft short name');
                        };
                        td.append(choose,value);
                        if(options.length){
                            const alternates=options.filter(x=>x!==suggested);
                            const sourceLabel=r=>r.classId+' '+r.revision+'/'+r.referenceRevision;
                            if(alternates.length)origin.append(make('small',(suggested?'Alternates: ':'Resolve manually: ')+
                                alternates.map(x=>x.code+' ('+[...new Set(x.sources.map(sourceLabel))].join(', ')+')').join('; ')));
                            const evidence=make('details');
                            evidence.append(make('summary','Reference sources'));
                            for(const x of options)for(const r of x.sources){
                                evidence.append(make('small',x.code+' · '+sourceLabel(r)+' (Word/CAPS) · '+r.count+' rows · '+r.reference));
                            }
                            origin.append(evidence,make('small','Reference only. An approved value source is required.'));
                        }
                    }
                }
                if(kind==='variant'){
                    origin.append(originText);
                    const skip=make('button',omitted?'Reopen':'Skip');skip.type='button';
                    skip.setAttribute('aria-label',(omitted?'Reopen ':'Skip ')+row.label);
                    skip.onclick=()=>{
                        if(source!==word)return;
                        if(omitted)skips.delete(row.matrixId);else skips.add(row.matrixId);
                        clearReview();rerunBoltMappings();
                    };
                    origin.append(skip);
                }
                tr.append(origin);body.append(tr);
            }
        }
        panel.addEventListener('toggle',()=>{state.open=panel.open;if(panel.open&&!painted)show();});
        const setRefs=(entries)=>{
            state.entryRefs=entries;clearReview();panel.open=true;
            status.textContent='Reference values staged, not active. Unmatched rows stay blank.';
            reset();
        };
        saved.onclick=()=>setRefs(savedEntries);
        pagePrev.onclick=()=>{state.page--;show();};
        pageNext.onclick=()=>{state.page++;show();};
        let pairReadNonce=0;
        pairInput.onchange=async()=>{
            const token=++pairReadNonce;
            const file=pairInput.files?.[0];if(!file)return;
            const current=()=>token===pairReadNonce&&source===word&&host.contains(pairInput);
            try{
                if(file.size>1500000)throw Error('Choose a UTF-8 CSV under 1.5 MB.');
                const csv=await file.text();
                if(!current())return;
                const values=CapsFamily.parseNominalReferencePairs(csv);
                nominalPairReference={values,label:file.name,csv};
                for(const [key,x] of states)if(x.includePairs){x.draft=null;x.reviewed=null;if(key!==kind)x.page=0;}
                clearReview();status.textContent=Object.keys(values).length+' reference pairs loaded for this browser tab. Nothing applied.';reset();
            }catch(error){
                if(current())status.textContent=error.message+(nominalPairReference?' Previous reference retained.':'');
            }
        };
        keepPairs.onclick=()=>{
            if(!nominalPairReference)return;
            const {csv,label}=nominalPairReference;
            try{
                localStorage.setItem(nominalPairStore,JSON.stringify({csv,label}));
                status.textContent='Reference pairs saved for future Word drafts. They do not activate a lookup.';
            }catch{status.textContent='Could not save offline. Reference pairs are still available in this tab.';}
        };
        validate.onclick=()=>{
            clearReview();
            try{
                const result=CapsFamily.compileMasterDraft(kind,selected(draft().rows).filter(r=>!skips.has(r.matrixId)));
                if(kind==='instrument'&&result.entries){
                    const instrumentInputs=CapsFamily.instrumentCatalogue(discovery,getSelections().standard,word.classIdentity,result.entries);
                    const wanted=Object.values(result.entries).filter(e=>e.disposition==='approved');
                    if(wanted.length!==Object.values(instrumentInputs).filter(x=>x.confirmed).length)
                        throw Error('One or more approved instrument rows do not match all Word uses, dimensions and material. Keep them reference-only or resolve the evidence.');
                }
                state.reviewed=result.entries;state.reviewedCsv=result.csv;
                state.reviewedFamily=kind==='variant'?mescFamily:null;
                preview.textContent=(result.entries?Object.keys(result.entries).length:0)+' rows ready to apply; '+
                    result.omitted+' incomplete rows stay out of the lookup. '+(kind==='instrument'?'Reference-only rows never export.':'');
                use.disabled=saveReviewed.disabled=!result.entries;
            }catch(error){preview.textContent=error.message;}
        };
        const fileVariantEntries=(saved={})=>{
            const quote=x=>'"'+String(x).replace(/"/g,'""')+'"';
            const csv=CapsFamily.variantMasterColumns.join(',')+'\n'+
                Object.values({...saved,...policy.variantMaster,...state.reviewed})
                    .map(e=>[e.classId,e.revision,e.family,e.title,e.wordCode,e.variantCode,e.reference].map(quote).join(',')).join('\n');
            return CapsFamily.parseVariantMaster(csv);
        };
        const currentReview=()=>source===word&&state.scope===scope()&&!!state.reviewed&&
            (kind!=='variant'||state.reviewedFamily===mescFamily&&host.contains(panel));
        use.onclick=()=>{
            if(!currentReview())return;
            let reviewed=state.reviewed;
            if(kind==='variant'&&policy.variantMaster){
                try{reviewed=fileVariantEntries();}
                catch(error){preview.textContent=error.message+' Previously applied rows were left unchanged.';return;}
            }
            activate(reviewed);
        };
        saveReviewed.onclick=()=>{
            if(!currentReview()||!state.reviewedCsv)return;
            let applied;
            try{
                const merged=CapsFamily.mergeReviewedMaster(kind,localStorage.getItem(config.store),state.reviewedCsv);
                // A file-only approval must survive this save, but must not be written to storage.
                // Check the combined active keys and codes before changing either state.
                applied=kind==='variant'&&policy.variantMaster?fileVariantEntries(merged.entries):merged.entries;
                localStorage.setItem(config.store,JSON.stringify(merged.stored));
            }catch(error){
                preview.textContent='Not saved; your previous lookup was not replaced. '+error.message+' You can still apply reviewed rows to this file.';
                return;
            }
            activate(applied);
        };
        let referencePanel=null;
        if(kind==='variant'){
            const refs=make('div'),label=make('label','Load short-name reference catalog '),file=make('input'),
                message=make('p'),forget=make('button','Clear short-name references');
            referencePicker=file;
            file.type='file';file.accept='.json,application/json';
            file.setAttribute('aria-label','Short-name reference catalog');
            forget.type='button';
            function report(){
                message.textContent=boltShortNameReferences.length?
                    boltShortNameReferences.length+' reference options loaded. These are suggestions, never approved lookups.':
                    'Load the reference catalog once to fill the short-name dropdowns. You can also choose Enter a different code or Skip.';
                forget.disabled=!boltShortNameReferences.length;
            }
            let token=0;
            file.onchange=async()=>{
                const mine=++token,picked=file.files?.[0];if(!picked)return;
                try{
                    if(picked.size>80000)throw Error('Choose a reference JSON under 80 KB.');
                    const raw=await picked.text();
                    if(mine!==token||source!==word||!file.isConnected)return;
                    const rows=CapsFamily.parseBoltShortNameReferences(raw);
                    boltShortNameReferences=rows;
                    let retained=true;try{localStorage.setItem(boltShortNameStore,raw);}catch{retained=false;}
                    report();if(!retained)message.append(' Available in this tab only.');show();
                }catch(error){
                    if(mine===token&&source===word&&file.isConnected)message.textContent=error.message+' Previous references unchanged.';
                }
            };
            forget.onclick=()=>{
                ++token;
                try{localStorage.removeItem(boltShortNameStore);}catch{message.textContent='Could not clear saved references.';return;}
                boltShortNameReferences=[];file.value='';report();show();
            };
            message.setAttribute('role','status');label.append(file);refs.append(label,forget,message);report();
            referencePanel=refs;
        }
        controls.append(pagePrev,pageNext,quick,validate,use,saveReviewed);
        panel.append(caption,header,...(referencePanel?[referencePanel]:[]),...(kind==='nominal'?[pairLabel,keepPairs]:[]),saved,status,review,controls,preview);
        if(panel.open)show();
        return {panel,setRefs};
    }
    function renderMasterLookup(config,forceOpen=false){
        const host=el(config.id),isVariant=config.id==='mesc-variant-master';
        // Draft edits are per Word file, but a review is only valid in the tab where it was made.
        const boltDraft=isVariant&&masterDrafts.get(source)?.get('variant');
        if(boltDraft?.reviewed&&boltDraft.reviewedFamily!==mescFamily){
            boltDraft.reviewed=null;boltDraft.reviewedCsv=null;boltDraft.reviewedFamily=null;
        }
        const activeBoltTab=mescFamily==='coated'||mescFamily==='standard';
        const wasOpen=forceOpen||(isVariant&&host.dataset.mappingFamily!==mescFamily?activeBoltTab:
            (host.querySelector('details')?.open??(isVariant&&activeBoltTab)));
        if(isVariant)host.dataset.mappingFamily=mescFamily;
        host.replaceChildren();
        host.hidden=!source||!['standard','coated','all'].includes(mescFamily);
        if(host.hidden)return;
        const details=make('details'), summary=make('summary','Master lookup: '+config.label+
            (policy[config.policyKey]?' (active for this Word file)':''));details.open=!!wasOpen;details.append(summary);
        details.append(make('p',config.explain+' Stored locally in this browser; activate it separately for each Word file.'));
        const template=make('a','Download CSV template');
        template.download=config.template;
        template.href='data:text/csv;charset=utf-8,'+encodeURIComponent(config.columns.join(',')+'\r\n');
        const input=make('input');input.type='file';input.accept='.csv,text/csv';input.setAttribute('aria-label',config.inputLabel);
        const label=make('label','Preview CSV ');label.append(input);
        const apply=make('button','Save master and use for this Word file');
        const use=make('button','Use saved master for this Word file');
        const off=make('button','Turn off for this Word file');
        for(const b of [apply,use,off])b.type='button';
        const status=make('p');status.setAttribute('role','status');
        const preview=make('div');let candidate=null,saved=null,nonce=0,legacySaved=false;
        const visible=rows=>config.filterFamily&&mescFamily!=='all'?rows.filter(([,e])=>e.family===mescFamily):rows;
        const classRows=entries=>Object.entries(entries).filter(([,e])=>e.classId===String(source.classIdentity?.classId)&&
            e.revision===source.classIdentity?.classRevision);
        try{
            const raw=localStorage.getItem(config.store);
            if(raw){
                legacySaved=raw.trimStart()[0]!=='{';
                if(legacySaved)saved=config.parse(raw,{restoreLegacy:true});
                else{
                    const stored=JSON.parse(raw);
                    if(stored.schema!=='caps-approved-master/v2'||typeof stored.csv!=='string')throw Error('Unrecognized saved lookup.');
                    saved=config.parse(stored.csv);
                }
            }
        }catch(error){status.textContent='The saved lookup needs review and was not activated. '+error.message;}
        apply.disabled=true;use.disabled=!saved||!classRows(saved).length||!!policy[config.policyKey];off.disabled=!policy[config.policyKey];
        if(config.filterFamily&&(policy[config.policyKey]||saved)){
            const listed=visible(Object.entries(policy[config.policyKey]??Object.fromEntries(classRows(saved))));
            const table=make('table'),head=make('tr'); for(const h of config.headers)head.append(make('th',h)); table.append(head);
            for(const [,e] of listed.slice(0,12)){const row=make('tr');for(const v of config.preview(e))row.append(make('td',v));table.append(row);}
            if(listed.length)details.append(table);
        }
        if(!status.textContent)status.textContent=policy[config.policyKey]?
            Object.keys(policy[config.policyKey]).length+' master rows active for this class/revision.':
            saved?classRows(saved).length+' saved rows for this class/revision; not active.':'No master CSV active.';
        if(legacySaved)status.append(' Legacy lookup values without approved production provenance stay inactive. Re-enter them from an independent source.');
        const change=(entries)=>{
            policy[config.policyKey]=entries?Object.fromEntries(classRows(entries)):null;
            rerunBoltMappings();
            el(config.id).querySelector('details').open=true;
        };
        const draft=makeWordMasterDraft(config,host,change,saved);
        const hint=make('button','Use this CSV as draft reference');
        hint.type='button';hint.disabled=true;
        hint.onclick=()=>{if(candidate)draft.setRefs(candidate.entries);};
        input.onchange=async()=>{
            const token=++nonce;candidate=null;apply.disabled=true;hint.disabled=true;preview.replaceChildren();
            const file=input.files[0];if(!file){status.textContent='No new CSV selected.';return;}
            try{
                if(file.size>1500000)throw Error('Choose a UTF-8 CSV under 1.5 MB.');
                const csv=await file.text(),entries=config.parse(csv);
                if(token!==nonce||!host.contains(input))return;
                const scoped=classRows(entries);
                candidate={csv,entries};apply.disabled=!scoped.length;hint.disabled=!scoped.length;
                status.textContent=Object.keys(entries).length+' valid rows; '+scoped.length+' for this class/revision. Preview only. Save only independently approved input; never use an output benchmark. Saving replaces the previous browser master.';
                const displayed=visible(scoped);
                if(displayed.length){
                    const table=make('table'),head=make('tr');
                    for(const h of config.headers)head.append(make('th',h));
                    table.append(head);
                    for(const [,e] of displayed.slice(0,12)){
                        const row=make('tr');for(const v of config.preview(e))row.append(make('td',v));
                        table.append(row);
                    }
                    preview.append(table);if(displayed.length>12)preview.append(make('p','Showing the first 12 of '+displayed.length+' rows for this class/revision.'));
                }
            }catch(error){if(token===nonce)status.textContent=error.message+' No saved or active lookup changed.';}
        };
        apply.onclick=()=>{
            if(!candidate||!classRows(candidate.entries).length)return;
            try{localStorage.setItem(config.store,JSON.stringify({schema:'caps-approved-master/v2',csv:candidate.csv}));}
            catch{status.textContent='Unable to save the master in this browser. The active lookup was not changed.';return;}
            change(candidate.entries);
        };
        use.onclick=()=>{if(saved&&classRows(saved).length)change(saved);};
        off.onclick=()=>change(null);
        details.append(draft.panel,template,label,apply,hint,use,off,status,preview);host.append(details);
    }
    let wallReview=null;
    function paintInchReview(view){
        const panel=el('mesc-inch-review'), body=el('mesc-inch-rows'), s=el('mesc-inch-status');
        const input=el('mesc-inch-file'), select=el('mesc-inch-class'), save=el('mesc-inch-download');
        const reviewRev=el('mesc-pair-revision'), pairQuery=el('mesc-pair-query'), pairSave=el('mesc-pair-download'),
            pairBody=el('mesc-pair-rows'), pairStatus=el('mesc-pair-status'), pairCount=el('mesc-pair-count');
        const standard=view?.family==='fittings',family=standard?'fittings':'reducing';
        const word=(standard||view?.family==='reducing')&&view.source===source?source:null;
        const group=CapsFamily.families[family].group;
        el('mesc-ref-caption').textContent=standard?'Review Standard Fittings against CAPS':'Review wall thickness in inches';
        el('mesc-pair-caption').textContent=standard?'Review fittings and held materials':'Review both ends against CAPS';
        el('mesc-pair-dn-heading').textContent=standard?'DN':'Run × branch DN';
        el('mesc-pair-branch-heading').hidden=standard;
        input.setAttribute('aria-label',standard?'Standard fittings reference workbook':'Reducing wall reference workbook');
        el('mesc-decimal-note').hidden=standard;
        s.hidden=save.hidden=standard;
        panel.hidden=!word;
        if(!word){save.disabled=true;return;}
        if(!wallReview||wallReview.word!==word||wallReview.family!==family){
            wallReview={word,family,book:null,label:'',edits:new Map(),nonce:0};
            input.value='';select.replaceChildren();select.hidden=true;reviewRev.replaceChildren();pairQuery.value='';
            el('mesc-inch-load').textContent='';panel.open=false;
        }
        const state=wallReview;
        const classId=String(word.classIdentity?.classId??''), revision=word.classIdentity?.classRevision;
        const option=(value,label)=>{const o=make('option',label);o.value=value;return o;};
        const updateRevisions=()=>{
            const keep=reviewRev.value;
            const revisions=[...new Set(state.book?.rows.filter(r=>String(r.cells[0]).trim()===(select.value||classId)&&String(r.cells[11]).trim()===group)
                .map(r=>String(r.cells[5]).trim()).filter(x=>/^[A-Za-z0-9.-]{1,12}$/.test(x))??[])].sort();
            reviewRev.replaceChildren(option('',revision+' (Word revision)'),
                ...revisions.filter(x=>x!==revision).map(x=>option(x,x+' (historical only)')));
            if(revisions.includes(keep))reviewRev.value=keep;
            reviewRev.disabled=!revisions.some(x=>x!==revision);
        };
        const render=()=>{
            if(source!==word||mescView!==view||wallReview!==state)return;
            const chosenClass=select.value||classId, chosenRevision=reviewRev.value||revision;
            const audit=CapsFamilyVerify.reducingPairReview(view.result.accepted,state.book,
                {classId:chosenClass,wordClass:classId,wordRevision:revision,revision:chosenRevision,family,held:view.result.rows,rating:word.classRating?.rating});
            const held=view.result.rows.filter(r=>r.status==='held').length;
            const countStatus=x=>audit.rows.filter(r=>r.status===x).length;
            const ends=audit.rows.flatMap(r=>r.ends);
            pairStatus.textContent=audit.rows.length+' ready Word rows; '+held+' Word rows held separately. '+
                (state.book?(audit.referenceOnly?'Base-class reference only, not a validation pair: '+
                    countStatus('Base-class reference only')+' comparable identities; 0 qualified identities. ':
                    audit.historical?'Historical only, not qualified: '+countStatus('Historical comparison only')+' identity matches. ':
                    countStatus('Qualified identity')+' qualified identities. ')+
                    countStatus('No matching size pair')+' ready rows with no workbook pair; '+countStatus('Multiple workbook rows')+' duplicate identities; '+
                    countStatus('Specification conflict')+' specification conflicts; '+audit.workbookOnly.length+' workbook rows with no ready Word identity. '+
                    ends.filter(e=>e.state==='Different'||e.state==='Different wall type').length+' end-value differences. ':
                    'Load a workbook to compare both ends.');
            const heldList=el('mesc-pair-material-list');
            heldList.replaceChildren();el('mesc-pair-material').hidden=!audit.materialHolds.length;
            for(const r of audit.materialHolds){
                const li=make('li','DN '+r.dn+' · MESC '+r.mesc+' · '+r.reason);
                const defs=make('ul');
                for(const d of r.candidates){
                    const evidence=make('li',d.component+' · '+d.material+' · Word table '+d.table+' row '+d.row+
                        (d.referenceRows.length?' · CAPS row '+d.referenceRows.join(', '):'')+' ');
                    wordLink(evidence,d.materialSource,'Open material in Word');defs.append(evidence);
                }
                li.append(defs);heldList.append(li);
            }
            pairBody.replaceChildren();
            const needle=pairQuery.value.trim().toLowerCase();
            const shown=audit.rows.filter(r=>!needle||[r.component,r.mesc,r.run,r.branch,r.status,r.material].some(v=>v.toLowerCase().includes(needle)));
            const format=(end,from)=>end[from]?.filter(Boolean).join(' / ')||'—';
            for(const r of shown.slice(0,40)){
                const tr=make('tr'), loc=r.wordAt?'Word table '+r.wordAt.table+', row '+r.wordAt.row:'Word';
                const wordCell=make('td',loc+' ');
                wordLink(wordCell,r.ends.flatMap(e=>e.source).find(s=>s?.id),'Open Word evidence');
                const ref=make('td',r.status+(r.referenceRows.length?' · CAPS row '+r.referenceRows.join(', '):''));
                if(r.status==='Specification conflict')ref.append(make('small',' Word: '+r.rating+' / '+r.material+
                    '; CAPS: '+r.referenceRating+' / '+r.referenceMaterial));
                tr.append(make('td',r.component+' / '+r.mesc),make('td',standard?r.run:r.run+' × '+r.branch),wordCell,
                    ...r.ends.map(e=>make('td',format(e,'word')+' → '+format(e,'workbook')+' ('+e.state+')')),ref);
                pairBody.append(tr);
            }
            pairCount.textContent='Showing '+Math.min(40,shown.length)+' of '+shown.length+' matching rows. Download includes all rows.';
            pairSave.disabled=!audit.rows.length;
            pairSave.onclick=()=>{
                if(source!==word||mescView!==view||wallReview!==state)return;
                download(standard?'CAPS-standard-fitting-review.json':'CAPS-reducing-size-pair-review.json',JSON.stringify({schema:'caps-fitting-reference-review/v1',family,
                    wordSha:word.revision,wordClass:classId,wordRevision:revision,referenceClass:chosenClass,
                    referenceRevision:chosenRevision,referenceWorkbook:state.label,referenceSha:state.book?.sha256??null,
                    sourceHolds:held,runRangesExpanded:view.inputs.selection.mescExpandRanges,...audit},null,2),'application/json');
            };

            if(standard){body.replaceChildren();el('mesc-inch-scroll').hidden=true;return;}
            const rows=CapsFamilyVerify.reducingInchReview(view.result.accepted,state.book,select.value||classId);
            const count=name=>rows.filter(r=>r.state===name).length;
            const affected=new Set(rows.filter(r=>r.state==='Different').map(r=>JSON.stringify([r.component,r.mesc,r.run,r.branch])));
            s.textContent=rows.length+' decimal wall fields. '+count('Different')+' differences across '+affected.size+' rows.'+
                (state.book?' Comparing '+state.label+' (class '+(select.value||classId)+', Rev '+revision+').':
                    ' Load a CAPS workbook to compare historical inches.');
            body.replaceChildren();
            el('mesc-inch-scroll').hidden=!rows.length;
            for(const r of rows){
                const tr=make('tr'), sourceCell=make('td',r.mm+' mm ');
                wordLink(sourceCell,r.wordSource,'Open Word');
                const workbook=make('td',r.referenceValue===null?r.state:r.referenceValue+' in ('+r.referenceAddress+')');
                const proposal=make('td',r.referenceValue===null?'Not matched':'');
                if(r.referenceValue!==null&&r.referenceOnly)proposal.textContent='Reference only';
                if(r.referenceValue!==null&&!r.referenceOnly){
                    const x=make('input');x.type='text';x.inputMode='decimal';x.size=9;x.maxLength=12;
                    x.setAttribute('aria-label','Review inches '+r.end+' '+r.component+' '+r.mesc+' DN '+r.run+' x '+r.branch);
                    const editKey=JSON.stringify([select.value||classId,r.id]);
                    x.value=state.edits.get(editKey)??r.referenceValue;
                    const check=()=>{
                        const ok=/^(?:0|[1-9]\d{0,3})(?:\.\d{1,6})?$/.test(x.value.trim())&&Number(x.value)>0;
                        x.setAttribute('aria-invalid',String(!ok));
                        return ok;
                    };
                    check();x.oninput=()=>{state.edits.set(editKey,x.value);check();};
                    proposal.append(x);
                }
                tr.append(make('td',r.component+' / '+r.mesc),make('td',r.run+' x '+r.branch+' / '+r.end),sourceCell,
                    make('td',r.inches+' in'),workbook,proposal);
                body.append(tr);
            }
            save.disabled=!rows.length;
            save.onclick=()=>{
                if(source!==word||mescView!==view||wallReview!==state)return;
                if(body.querySelector('[aria-invalid="true"]')){
                    el('mesc-inch-load').textContent='Correct invalid review values before downloading the comparison.';return;
                }
                const refClass=select.value||classId;
                download('CAPS-reducing-inch-comparison.json',JSON.stringify({schema:'caps-reducing-inch-comparison/v1',
                    wordSha:word.revision,classId,revision,referenceClass:refClass,referenceWorkbook:state.label,
                    referenceSha:state.book?.sha256??null,runRangesExpanded:view.inputs.selection.mescExpandRanges,
                    reviewOnly:true,referenceOnly:refClass!==classId,rows:rows.map(r=>({...r,
                        reviewInches:r.referenceOnly?null:(state.edits.get(JSON.stringify([refClass,r.id]))??r.referenceValue)?.trim()??null}))},null,2),'application/json');
            };
        };
        select.onchange=()=>{reviewRev.value='';updateRevisions();render();};
        reviewRev.onchange=pairQuery.oninput=render;
        input.onchange=async()=>{
            const id=++state.nonce,file=input.files?.[0],notice=el('mesc-inch-load');
            if(!file)return;
            const current=()=>wallReview===state&&state.nonce===id&&source===word;
            try{
                const book=await CapsFamilyVerify.read(file);
                if(!current())return;
                const classes=[...new Set(book.rows.filter(r=>String(r.cells[11]).trim()===group)
                    .map(r=>String(r.cells[0]).trim()).filter(x=>/^[A-Za-z0-9-]{1,32}$/.test(x)))].sort();
                if(!classes.length)throw Error('No '+(standard?'standard':'reducing')+' fittings found in this workbook.');
                state.book=book;state.label=file.name;state.edits.clear();
                reviewRev.value='';
                select.replaceChildren(option('',classId+' (exact Word class)'),...classes.filter(x=>x!==classId).map(x=>option(x,x+' (reference only)')));
                select.hidden=false;
                notice.textContent=classes.includes(classId)?'Workbook loaded for comparison.':
                    'Choose a base class for reference only. It cannot validate this Word export.';
                paintInchReview(mescView);
            }catch(e){if(current())notice.textContent=e.message+(state.book?' Previous comparison retained.':'');}
        };
        updateRevisions();render();
    }
    let mescBenchmark=null, mescBenchmarkEpoch=0;
    function benchmarkMescRun(view){
        const {source:word,family,result}=view;
        if(!mescBenchmark||mescBenchmark.word!==word)return;
        const {classId,classRevision:revision}=word.classIdentity??{};
        if(!classId)return;
        const acceptedByFamily=family==='all'?Object.fromEntries(result.entries.map(e=>[e.family,[]])):{[family]:result.accepted};
        if(family==='all')result.accepted.forEach((row,i)=>acceptedByFamily[result.exports[i].family].push(row));
        return Object.fromEntries(Object.entries(acceptedByFamily).map(([name,accepted])=>[name,
            CapsFamilyVerify.compare({family:name,classId,revision,accepted:accepted.filter(r=>!r.derived?.incompleteBoltset)},mescBenchmark.book)]));
    }
    function renderMescBenchmark(parent,view){
        const details=make('details');details.open=mescBenchmark?.word===view.source;
        details.append(make('summary','Compare CAPS benchmark (read-only)'),
            make('p','The Word revision controls the CSV. Only fully mapped rows are compared with the workbook; incomplete rows are not qualified matches.'));
        const label=make('label','CAPS benchmark workbook '),input=make('input'),status=make('p');
        input.type='file';input.accept='.xlsx';input.setAttribute('aria-label','MESC CAPS benchmark workbook');status.setAttribute('role','status');
        label.append(input);details.append(label,status);parent.append(details);
        input.onchange=async()=>{
            const file=input.files?.[0], token=++mescBenchmarkEpoch;if(!file)return;
            status.textContent='Reading benchmark. Export inputs unchanged.';
            try{const book=await CapsFamilyVerify.read(file);
                if(token!==mescBenchmarkEpoch||view.source!==source)return;
                mescBenchmark={book,word:source,label:file.name};paintMescFirst();
            }catch(error){if(token===mescBenchmarkEpoch&&input.isConnected)status.textContent=error.message;}
        };
        const checks=benchmarkMescRun(view);if(!checks)return;
        const clear=make('button','Clear benchmark');clear.type='button';clear.onclick=()=>{++mescBenchmarkEpoch;mescBenchmark=null;paintMescFirst();};
        status.textContent=mescBenchmark.label+' · comparison only';details.append(clear);
        for(const [family,check] of Object.entries(checks)){
            if(!check.matched&&!check.conflicts.length&&!check.missing.length&&!check.extra.length)continue;
            details.append(make('p',CapsFamily.families[family].title+': '+check.matched+' matched row identities · '+
                check.conflicts.length+' conflicts · '+check.missing.length+' benchmark-only · '+check.extra.length+' output-only.'));
            for(const [rev,count] of Object.entries(check.revisionDifferences))
                details.append(make('p','Benchmark Rev '+rev+' differs from Word for '+count+' rows; ignored for field comparison.'));
            for(const conflict of check.conflicts.slice(0,10)){
                const cols=(conflict.differences??[]).map(d=>d.field).filter(Boolean).join(', ');
                details.append(make('p',(conflict.reason??'Field conflict')+(cols?' · '+cols:'')+' · '+conflict.key));
            }
        }
    }
    function paintThermowellGenericReview(view,host){
        const data=(view.result.thermowellReview??[]).filter(x=>x.genericProposal&&x.automaticGeneric);
        if(!data.length)return;
        const panel=make('details');panel.dataset.thermowellGenericReview='';
        panel.append(make('summary',data.length+' listed thermowell lengths use exact generic Word codes'),
            make('p','A unique DN-only Word definition applies automatically to the lengths explicitly listed for that DN. Length-specific definitions take priority; missing or conflicting definitions remain held.'));
        const groups=new Map();
        for(const x of data){const k=JSON.stringify([x.at.dn,x.genericProposal.codeSource.id]);
            if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
        for(const rows of groups.values()){
            const g=rows[0].genericProposal, line=make('p','DN '+rows[0].at.dn+' · '+g.code+' · '+rows.map(x=>x.length+' mm').join(', ')+' ');
            wordLink(line,g.codeSource,'Open generic Word code');wordLink(line,g.materialSource,'Open Word material');
            panel.append(line);
        }
        host.append(panel);
    }
    function paintDynamicComponentReview(view,host){
        const rows=view.family==='all'?view.result.entries.flatMap(e=>e.rows):view.result.rows;
        const groups=new Map();
        for(const row of rows){
            const q=row.dynamicProposal;
            if(!q)continue;
            if(!groups.has(q.key))groups.set(q.key,{...q,rows:[]});
            groups.get(q.key).rows.push(q.occurrence);
        }
        const applied=new Map(rows.filter(r=>r.dynamicRule).map(r=>[r.dynamicRule.key,r.dynamicRule]));
        if(!groups.size&&!applied.size)return;
        const panel=make('section');panel.dataset.dynamicComponentReview='';
        const current=()=>source===view.source&&mescView===view;
        const refresh=()=>{invalidateBatch();results.clear();outputs.clear();
            if(mescFamily==='all')el('mesc-first-batch-run').click();else renderMescFirst();};
        if(groups.size)panel.append(make('strong',groups.size+' new component '+(groups.size===1?'type':'types')+' detected. '),
            make('span','Confirm one mapping rule per exact definition (including changed definitions). Other ready rows can still be downloaded.'));
        for(const g of groups.values()){
            const button=make('button','Review '+g.component+' · '+g.rows.length+' occurrences');button.type='button';button.setAttribute('aria-haspopup','dialog');
            button.onclick=()=>{
                if(!current())return;
                const dialog=make('dialog');dialog.setAttribute('aria-label','Review new component '+g.component);
                dialog.dataset.dynamicComponentDialog='';
                const heading=make('h3',g.component+' — '+g.description);
                const sizes=g.rows.map(r=>r.at.dn), lo=Math.min(...sizes),hi=Math.max(...sizes);
                dialog.append(heading,make('p',g.rows.length+' Word occurrences · DN '+lo+(lo===hi?'':'–'+hi)+
                    ' · '+CapsFamily.families[g.family].title));
                for(const r of new Map(g.rows.map(r=>[r.definition.id,r])).values()){
                    const item=make('p','Word definition: '+r.material+' · DN '+r.lo+'–'+r.hi+' ');
                    wordLink(item,r.definition,'Open Word definition');dialog.append(item);
                }
                const label=make('label','Schedule applicability '), select=make('select');
                select.setAttribute('aria-label','Schedule applicability');
                for(const [value,title] of [['','Choose applicability'],['none','Not applicable'],
                    ['word',g.family==='reducing'?'Use exact Word run and branch schedules':'Use exact Word schedule']]){
                    const option=make('option',title);option.value=value;select.append(option);
                }
                label.append(select);dialog.append(label,make('p','Only the policy and definition fingerprint are remembered. Changed material, DN range or definition requires reconfirmation. Word remains the source of material, sizes and MESC.'));
                const feedback=make('p');feedback.setAttribute('role','status');dialog.append(feedback);
                const footer=make('footer'), remember=make('button','Confirm & remember'), once=make('button','Confirm for this file'),skip=make('button','Skip with warning'),cancel=make('button','Cancel');
                for(const b of [remember,once,skip,cancel])b.type='button';
                remember.disabled=once.disabled=true;select.onchange=()=>{remember.disabled=once.disabled=!select.value;};
                const apply=(scope,schedule)=>{
                    if(!current())return dialog.close();
                    const files={...(dynamicFiles.get(source)??{})};
                    const decision={schema:dynamicStore,key:g.key,scope,schedule};
                    if(scope==='remember'){
                        const policies={...savedDynamicPolicies(),[g.key]:decision};
                        try{localStorage.setItem(dynamicStore,JSON.stringify({schema:dynamicStore,policies}));}
                        catch{feedback.textContent='Browser storage is unavailable. Choose Confirm for this file instead.';return;}
                        delete files[g.fileKey];
                    }else{decision.fileKey=g.fileKey;files[g.fileKey]=decision;}
                    dynamicFiles.set(source,files);dialog.close();refresh();
                };
                remember.onclick=()=>apply('remember',select.value);once.onclick=()=>apply('file',select.value);
                skip.onclick=()=>apply('file','skip');cancel.onclick=()=>dialog.close();
                footer.append(remember,once,skip,cancel);dialog.append(footer);
                dialog.addEventListener('close',()=>{dialog.remove();if(button.isConnected)button.focus();},{once:true});document.body.append(dialog);CapsModalLayer.open(dialog);
            };
            panel.append(button);
        }
        if(applied.size){
            const reset=make('button','Clear applied component rules');reset.type='button';
            reset.onclick=()=>{
                if(!current())return;
                const policies=savedDynamicPolicies(), files={...(dynamicFiles.get(source)??{})};
                for(const key of applied.keys()){delete policies[key];for(const [k,v] of Object.entries(files))if(v.key===key)delete files[k];}
                try{localStorage.setItem(dynamicStore,JSON.stringify({schema:dynamicStore,policies}));}catch{return;}
                dynamicFiles.set(source,files);refresh();
            };
            panel.append(make('p',applied.size+' confirmed component '+(applied.size===1?'rule':'rules')+' applied ('+[...applied.values()].filter(r=>r.scope==='remember').length+' remembered).'),reset);
        }
        host.append(panel);
    }
    // Material adapter: all component families pass their actual competing
    // source definitions into the same technical conflict engine.
    function paintDefinitionChooser(rows,host,current,applyChoices,clearChoices){
        const unresolved=rows.filter(r=>r.definitionReviewKey&&r.definitionCandidates?.length>1);
        const applied=rows.filter(r=>r.definitionReview);
        const category=r=>{
            const descriptions=[...new Set(r.definitionCandidates.map(c=>c.description))],
                codes=[...new Set(r.definitionCandidates.map(c=>c.component))];
            return CapsFamily.families[r.family]?.title+' · '+(r.component||codes.join(' / '))+' · '+descriptions.join(' / ');
        };
        const sizes=r=>r.at.branchDn!=null?'DN '+r.at.dn+' × '+r.at.branchDn:
            'DN '+r.at.dn+(r.lengthMm!=null?' · '+r.lengthMm+' mm stem':'');
        const ordered=[...unresolved].sort((a,b)=>category(a).localeCompare(category(b))||
            (+a.at.dn)-(+b.at.dn)||(+a.at.branchDn||0)-(+b.at.branchDn||0)||(+a.lengthMm||0)-(+b.lengthMm||0)||
            String(a.wordCode).localeCompare(String(b.wordCode)));
        const records=ordered.map(r=>({family:r.family,key:r.definitionReviewKey,category:category(r),size:sizes(r),section:r.at.section,
            occurrence:String(r.wordCode??''),location:'Table '+r.at.table+' / row '+r.at.row+' / col '+r.at.column,evidence:r.evidence?.mesc,
            candidates:r.definitionCandidates.map(c=>({id:c.id,value:c.material,description:c.description,
                detail:c.component+' · DN '+c.lo+(c.lo===c.hi?'':'–'+c.hi)+' · Table '+c.table+' row '+c.row,
                optionLabel:c.component+' · '+c.material+' · DN '+c.lo+(c.lo===c.hi?'':'–'+c.hi)+' · Table '+c.table+' row '+c.row,
                evidence:c.materialSource,table:c.table,row:c.row}))}));
        CapsConflictReview.mount({host,records,confirmed:applied.length,current,linkEvidence:wordLink,
            apply:selected=>applyChoices(selected.map(({record:r,candidate:c,reference})=>({
                family:r.family,key:r.key,candidateId:c.id,decisionMode:'category-dn-dropdown',
                reference:reference||'User confirmed exact Word item in Category/DN review; Table '+c.table+' row '+c.row}))),
            clearConfirmed:()=>clearChoices(applied)});
    }
    function paintDefinitionReview(view,host){
        const familiesRows=view.family==='all'?view.result.entries.flatMap(x=>x.rows.map(r=>({...r,family:x.family}))):
            view.result.rows.map(r=>({...r,family:view.family}));
        const current=()=>source===view.source&&mescView===view;
        const refresh=()=>{invalidateBatch();results.clear();outputs.clear();
            if(mescFamily==='all')el('mesc-first-batch-run').click();else renderMescFirst();};
        paintDefinitionChooser(familiesRows,host,current,choices=>{
            for(const f of new Set(choices.map(x=>x.family))){
                const selected=selections.get(f)??initial(f), decisions={...(selected.definitionReviews??{})};
                for(const x of choices.filter(x=>x.family===f))decisions[x.key]={candidateId:x.candidateId,reference:x.reference,decisionMode:x.decisionMode};
                selections.set(f,{...selected,definitionReviews:decisions});
            }
            refresh();
        },applied=>{
            for(const f of new Set(applied.map(x=>x.family))){
                const selected=selections.get(f)??initial(f),next={...selected};delete next.definitionReviews;selections.set(f,next);
            }
            refresh();
        });
    }
    function paintWordRangeAction(view,host){
        const panel=el('mesc-range-action'), active=view.inputs.selection.mescExpandRanges;
        const entries=new Map(), reasons=new Map();
        for(const row of view.result.rows){
            if(row.rangePending||row.expandedRun){
                const id=JSON.stringify([row.at.table,row.at.row,row.at.column]);
                if(!entries.has(id))entries.set(id,{row,ready:[],held:[]});
                if(row.expandedRun)entries.get(id)[row.status==='ready'?'ready':'held'].push(row.at.dn);
            }
            if(row.status==='held'&&(active||!row.rangePending)){
                const reason=row.reason||'Unresolved Word evidence.';
                reasons.set(reason,(reasons.get(reason)??0)+1);
            }
        }
        const ranges=[...entries.values()],count=ranges.length;
        const ready=ranges.reduce((n,r)=>n+r.ready.length,0),held=ranges.reduce((n,r)=>n+r.held.length,0);
        const withoutSize=ranges.filter(r=>!r.ready.length&&!r.held.length).length;
        if(count){
            panel.hidden=false;
            const label=active?'Undo expansion':'Expand '+count+' Word '+(count===1?'range':'ranges');
            const action=make('button',label);action.type='button';action.id='mesc-word-range-toggle';
            action.onclick=()=>{
                if(source!==view.source||mescView!==view||mescFamily!=='reducing')return;
                mescRange.checked=!active;renderMescFirst();el('mesc-word-range-toggle')?.focus();
            };
            const expansionNote=active?count+' Word '+(count===1?'range':'ranges')+' reviewed: '+ready+' ready · '+held+' held run/branch rows'+
                (withoutSize?' · '+withoutSize+' '+(withoutSize===1?'range':'ranges')+' without a resolved run DN':'')+'.':
                'Uses only DN sizes listed in the loaded Word file.';
            panel.append(action,make('p',expansionNote));
        }
        if(reasons.size){
            const details=make('details'),list=make('ul');
            details.append(make('summary','View remaining holds'),list);
            for(const [reason,n] of reasons)list.append(make('li',n+' '+(n===1?'row':'rows')+': '+reason));
            host.append(details);
        }
        if(count){
            const detail=make('details'),scroll=make('div'),table=make('table'),thead=make('thead'),head=make('tr'),body=make('tbody');
            scroll.className='family-scroll';
            for(const label of ['Component / MESC','Branch DN','Run DN range',...(active?['Ready run DNs','Held run DNs']:[]),'Word source']){
                const h=make('th',label);h.scope='col';head.append(h);
            }
            for(const {row,ready,held} of ranges){
                const tr=make('tr'),loc=make('td','Table '+row.at.table+' / row '+row.at.row+' / col '+row.at.column+' ');
                wordLink(loc,row.evidence.mesc,'Open source');
                tr.append(make('td',row.component+' · '+row.wordCode),make('td',row.at.branchDn??'—'),
                    make('td',row.runRange.join('–')),...(active?[make('td',ready.join(', ')||'—'),make('td',held.join(', ')||(ready.length?'—':'No resolved run DN'))]:[]),loc);
                body.append(tr);
            }
            thead.append(head);table.append(thead,body);scroll.append(table);
            detail.append(make('summary','View '+count+' Word '+(count===1?'range':'ranges')),scroll);
            host.append(detail);
        }
    }
    function paintLapReferenceReview(view,host){
        if(!['all','lap'].includes(view.family))return;
        const groups=discovery.lapCandidates.filter(g=>g.headerDns.length>1&&CapsFamily.lapReferenceKey(g));
        if(!groups.length)return;
        const selected=selections.get('lap')??initial('lap'), word=source;
        const refresh=()=>{invalidateBatch();results.clear();outputs.clear();
            if(mescFamily==='all')el('mesc-first-batch-run').click();else renderMescFirst();};
        for(const g of groups){
            const panel=make('section');panel.dataset.lapReferenceReview='';panel.className='family-review';
            const current=selected.lapInputs?.[g.key], yes=CapsFamily.lapReferenceChoice(g,current,word);
            panel.append(make('strong',yes?'Confirmed flange DN '+current.dn:'Lap joint flange DN needs confirmation'),
                make('p',g.mesc+' · '+g.uses.length+' Word uses · connection DN '+g.headerDns.join(' / ')+' (not flange DN)'));
            const review=make('button',yes?'Change flange DN review':'Review flange DN');review.type='button';panel.append(review);
            review.onclick=()=>{
                if(source!==word||mescView!==view)return;
                const dialog=make('dialog');dialog.dataset.lapReferenceDialog='';dialog.setAttribute('aria-label','Review lap joint flange DN');
                dialog.append(make('h3','Confirm actual flange DN'),make('p','Only confirm one catalogue item when the independent reference establishes the same actual flange DN for every listed use. Otherwise leave held. Connection headings are not flange DN evidence.'));
                const table=make('table'), header=make('tr'), head=make('thead'),body=make('tbody');
                for(const col of ['Category','Connection DN (clue only)','Word occurrence','Qty']){
                    const th=make('th',col);th.scope='col';header.append(th);
                }head.append(header);table.append(head,body);
                for(const u of g.uses){const row=make('tr'), at=make('td','Table '+u.table+' / row '+u.row+' / col '+u.column+' ');
                    wordLink(at,u.descriptionFact,'Open Word item');wordLink(at,u.headingFact,'Open heading');
                    row.append(make('td','Lap Joint Flanges'),make('td',u.headerDn+' · '+u.heading),at,make('td',u.quantity));body.append(row);}
                const scroll=make('div');scroll.className='family-scroll';scroll.append(table);dialog.append(scroll);
                const dn=make('select'),item=make('select'),reference=make('input'),status=make('p');
                const field=(label,input)=>{const wrap=make('label',label+' ');wrap.append(input);dialog.append(wrap);};
                const option=(select,value,label)=>{const o=make('option',label);o.value=value;select.append(o);};
                option(dn,'','Select actual flange DN');for(const d of Object.keys(CapsFamily.npsByDn))option(dn,d,'DN '+d);
                option(item,'','Select Word item');option(item,g.mesc,g.definition.short+' | '+g.definition.mat+' | '+g.mesc);
                reference.maxLength=240;status.setAttribute('role','status');
                if(yes){dn.value=current.dn;item.value=g.mesc;reference.value=current.reference;}
                field('Actual flange DN',dn);field('Selectable Word item',item);field('Independent source reference',reference);
                const def=make('p');wordLink(def,g.definition.materialFact,'Open Word definition');dialog.append(def,status);
                const save=make('button','Confirm one catalogue item for all listed uses'),cancel=make('button','Cancel');
                save.type=cancel.type='button';cancel.onclick=()=>dialog.close();
                save.onclick=()=>{if(source!==word||mescView!==view){dialog.close();return;}
                    const choice={mode:'input',dn:dn.value,reference:reference.value.trim(),catalogueKey:CapsFamily.lapReferenceKey(g),wordSha:word.revision,htmlSha:word.htmlSha256};
                    if(item.value!==g.mesc||!CapsFamily.lapReferenceChoice(g,choice,word)){status.textContent='Select actual DN and Word item, and enter the independent source reference.';return;}
                    (selected.lapInputs??={})[g.key]=choice;selections.set('lap',selected);dialog.close();refresh();
                };
                const footer=make('footer');footer.append(save,cancel);dialog.append(footer);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);CapsModalLayer.open(dialog);
            };
            if(yes){const off=make('button','Clear flange DN confirmation');off.type='button';off.onclick=()=>{
                if(source!==word||mescView!==view)return;delete selected.lapInputs[g.key];if(!Object.keys(selected.lapInputs).length)delete selected.lapInputs;selections.set('lap',selected);refresh();};panel.append(off);}
            host.append(panel);
        }
    }
    function paintMescReviewQueue(view,host){
        if(view.family!=='all')return;
        const q=CapsFamily.mescReviewQueue(view.result), panel=make('section');
        panel.className='family-review';panel.dataset.mescReviewQueue='';panel.setAttribute('aria-label','Final review queue');
        const {held,incomplete,excluded}=q;
        panel.append(make('h3','Final review queue'),
            make('p',held+' held · '+incomplete+' incomplete (downloadable) · '+excluded+' outside scope · '+q.notes.length+' source warning'+(q.notes.length===1?'':'s')));
        panel.append(make('p','Review by reason. Open a review to inspect the exact source and make a separate decision. No selection is applied by opening it. Partial CSV remains available.'));
        const go=(family)=>{mescFamily=family;mescQuery.value='';renderMescFirst();};
        const focus=(target)=>{if(!target)return false;if(target.tagName==='DETAILS')target.open=true;
            target.scrollIntoView({block:'start'});(target.matches('button,input,select,summary')?target:target.querySelector('summary,button,input,select'))?.focus({preventScroll:true});return true;};
        const open=(g)=>{
            if(view!==mescView||view.source!==source)return;
            switch(g.action){
            case 'valve':el('mesc-valve-id-review').click();break;
            case 'definition':host.querySelector('[data-open-definition-dialog]')?.click();break;
            case 'nominal':el('mesc-variant-master').querySelector('[data-nominal-mapping-review] [data-open-conflict-dialog]')?.click();break;
            case 'range':focus(el('mesc-first-range'));break;
            case 'thermowell':host.querySelector('[data-thermowell-generic-review] button')?.click();break;
            case 'instrument':{
                el('mesc-bolt-special-tools').open=true;
                const master=el('mesc-instrument-master').querySelector(':scope > details');if(master)master.open=true;
                const draft=el('mesc-instrument-master').querySelector('[data-word-master-draft=instrument]');
                if(draft){draft.open=true;focus(draft);}else focus(master);break;
            }
            case 'lap':{
                const nodes=host.querySelectorAll('[data-lap-reference-review]');
                if(nodes.length===1)nodes[0].querySelector('button')?.click();
                else if(nodes.length)focus(nodes[0]);else go('lap');break;
            }
            case 'dynamic':focus(host.querySelector('[data-dynamic-component-review]:not([data-thermowell-generic-review])'));break;
            default:if(g.action.startsWith('family:'))go(g.action.slice(7));
            }
        };
        const names={valve:'Open valve review',definition:'Review technical conflicts',nominal:'Open nominal authority review',range:'Open range setting',
            thermowell:'Open thermowell review',instrument:'Open instrument bolt review',lap:'Open flange DN review',dynamic:'Open component rule review'};
        const hints={valve:'Confirm exact literal identifiers.',definition:'Choose the exact item for each Category / DN.',nominal:'Reconcile saved Y with current DB for all matching physical uses.',range:'Opt in to Word-listed DN expansion.',
            thermowell:'Confirm exact generic Word codes.',instrument:'Inspect DB dimensions and confirm exact prefilled records.',
            lap:'Independent flange DN evidence required.',dynamic:'Confirm the new structural policy.'};
        if(q.groups.length){
            const table=make('table'),head=make('thead'),hr=make('tr'),body=make('tbody'),scroll=make('div');
            for(const name of ['Review group','Rows','Action']){const th=make('th',name);th.scope='col';hr.append(th);}head.append(hr);table.append(head,body);
            for(const g of q.groups){
                const tr=make('tr');tr.dataset.reviewGroup=g.key;const title=make('td'), count=make('td',String(g.rows.length)), action=make('td');
                count.dataset.reviewCount='';title.append(make('strong',g.label));
                const details=make('details'),list=make('ul');details.append(make('summary','Show '+g.rows.length+' source rows'),list);
                for(const row of g.rows){
                    const size=row.runRange&&!row.expandedRun?'DN '+row.runRange.join('–'):
                        row.at.dn!=null?'DN '+row.at.dn:row.requestedDn?'Connection DN '+row.requestedDn+' (clue)':'DN unresolved';
                    const line=make('li',row.wordCode+' · '+size+(row.at.branchDn!=null?' × '+row.at.branchDn:'')+
                        (row.lengthMm!=null?' · '+row.lengthMm+' mm':'')+' · Table '+row.at.table+' / row '+row.at.row+' / col '+row.at.column+' · '+row.reason+' ');
                    wordLink(line,row.evidence.mesc,'Open Word source');list.append(line);
                }
                title.append(details);const b=make('button',names[g.action]??'Open family review');b.type='button';b.onclick=()=>open(g);
                action.append(b,make('small',hints[g.action]??'Inspect source and unresolved fields.'));tr.append(title,count,action);body.append(tr);
            }
            scroll.className='family-scroll';scroll.append(table);panel.append(scroll);
        }else panel.append(make('p','No held or incomplete rows. Source warnings and out-of-scope items remain separate.'));
        if(q.notes.length){
            const warnings=make('details'),list=make('ul');warnings.dataset.reviewWarnings='';warnings.append(make('summary',q.notes.length+' source warning'+(q.notes.length===1?'':'s')+' (not row approvals)'),list);
            for(const {family,note} of q.notes)list.append(make('li',CapsFamily.families[family].title+' · '+note));panel.append(warnings);
        }
        const discrepancies=view.result.sourceDiscrepancies??[];
        if(discrepancies.length){
            const records=discrepancies.map(issue=>{
                const bolt=issue.kind==='bolt-dimension-conflict';
                const uses=[...issue.uses,...(issue.catalogue??[])],groups=new Map();
                for(const u of uses){
                    // Group by the *actual conflicting field*, not identical
                    // physical occurrences. Neutral roles are retained in the
                    // source warning list but aren't competing category values.
                    if(!bolt&&!u.role)continue;
                    const key=bolt?JSON.stringify([u.diameter,u.lengthMm]):u.role;
                    const g=groups.get(key)??[];g.push(u);groups.set(key,g);
                }
                const candidates=[...groups.values()].map(group=>{
                    const u=group[0],sources=group.map(x=>({detail:'Table '+x.at.table+' row '+x.at.row+' col '+x.at.column+' · '+(bolt?x.title:x.description),
                        evidence:bolt?x.dimensionSources?.[4]:x.descriptionSource}));
                    return {id:u.code.id,value:bolt?u.diameter+' in × '+u.lengthMm+' mm':u.description+' ('+u.role+')',
                        detail:sources.length===1?sources[0].detail:sources.length+' occurrences of '+(bolt?'this dimension pair':u.role),
                        evidence:sources[0].evidence,sources};
                });
                return {category:bolt?'Bolt dimensions':'Assembly / catalogue category',size:bolt?[...new Set(uses.map(x=>'DN '+x.dn))].join(' / '):'Source roles',
                    occurrence:issue.mesc,location:issue.message,selectable:false,holdReason:'Source correction required (warning only)',candidates};
            });
            CapsConflictReview.mount({host,records,current:()=>view===mescView&&source===view.source,linkEvidence:wordLink,
                title:'Source data conflict review',candidateHeading:'Conflicting source values',summaryLabel:'source data conflicts',
                openerLabel:'Review source data conflicts',panelAttribute:'sourceConflictReview'});
        }

        if(discrepancies.length){
            const extra=make('details'),list=make('div');extra.dataset.sourceDiscrepancies='';
            extra.append(make('summary','Source discrepancy evidence · '+discrepancies.length+' (includes conversion warnings; not additional held rows)'),list);
            for(const issue of discrepancies){
                const block=make('section');block.append(make('h4',issue.mesc+' · '+(issue.kind==='bolt-dimension-conflict'?'Conflicting bolt dimensions':'Assembly / catalogue category mismatch')),
                    make('p',issue.message));
                for(const row of [...issue.uses,...(issue.catalogue??[])]){
                    const catalogue=issue.catalogue?.includes(row), differing=issue.differing?.includes(row);
                    const desc=issue.kind==='bolt-dimension-conflict'?row.title+' · DN '+row.dn+' · '+row.quantity+' × '+row.diameter+' in × '+row.lengthMm+' mm':
                        row.description+(row.role?' ('+row.role+')':'')+(row.quantity?' · Qty '+row.quantity:'');
                    const line=make('p',(catalogue?'Catalogue':differing?'Conflicting BOM use':'Word use')+' · T'+row.at.table+' R'+row.at.row+' C'+row.at.column+' · '+desc+' ');
                    wordLink(line,row.code,'Open Word MESC');if(row.stem)wordLink(line,row.stem,'Open identifier stem');
                    if(row.descriptionSource)wordLink(line,row.descriptionSource,'Open description');
                    if(row.dimensionSources)wordLink(line,row.dimensionSources[4],'Open bolt length');
                    if(row.titleSource)wordLink(line,row.titleSource,'Open assembly title');
                    block.append(line);
                }
                list.append(block);
            }
            panel.append(extra);
        }
        host.append(panel);
    }
    // Adapt the unique #71 source-list improvement on the current UI.
    // Catalogue consolidation never removes a physical Word occurrence.
    function mescWordUses(row){
        if(row.instrumentUses?.length)return row.instrumentUses.map(u=>({
            at:{...row.at,table:u.table,row:u.row,column:u.column??row.at.column},
            mesc:u.codeFact,heading:u.heading
        }));
        return row.lapUses??[{at:row.at,mesc:row.evidence.mesc}];
    }
    function paintMescFirst(){
        const status=el('mesc-first-status'), host=el('mesc-first-results'), csv=el('mesc-first-export'), audit=el('mesc-first-audit');
        const more=el('mesc-first-more'), view=mescView;
        syncMescSettings();renderSimpleBoltMappings();for(const config of masterViews)renderMasterLookup(config);
        el('mesc-bolt-special-tools').hidden=!source||!['all','coated','standard'].includes(mescFamily);
        paintInchReview(view);
        closeMescTable();
        host.replaceChildren();csv.disabled=true;audit.disabled=true;el('mesc-first-preview').disabled=true;more.hidden=true;
        el('mesc-first-batch-run').hidden=mescFamily!=='all';el('mesc-first-batch-run').disabled=!source;
        el('mesc-first-setup').hidden=!source||mescFamily==='all';
        el('mesc-bolt-review').hidden=!source||!['all','standard'].includes(mescFamily)||!(selections.get('standard')??initial('standard')).compactBolt;
        el('mesc-valve-id-review').hidden=!source||!['all','valves'].includes(mescFamily)||
            !CapsFamily.mescBasis(discovery,'valves',selections.get('valves')??initial('valves')).rows.some(r=>r.valveAlphaKey);
        el('mesc-first-range-option').hidden=!source||mescFamily!=='all';
        const rangeAction=el('mesc-range-action');
        rangeAction.hidden=true;rangeAction.replaceChildren();
        if(!view||view.source!==source){
            status.textContent=source&&mescFamily==='all'?'Review all families to check the current selections together.':
                'Load and convert Word in Step 1 to read its MESC tables.';return;
        }
        paintMescReviewQueue(view,host);
        renderMescBenchmark(host,view);
        paintDynamicComponentReview(view,host);
        paintThermowellGenericReview(view,host);
        paintLapReferenceReview(view,host);
        if(view.family==='all'){paintDefinitionReview(view,host);paintMescBatch(view,host,status,more);return;}
        const {result,family}=view;
        if(!result.supported){status.textContent='This family needs a different MESC table layout. Use the existing family converter for now.';return;}
        const held=result.rows.length-result.accepted.length, incomplete=result.rows.filter(r=>r.status==='incomplete').length;
        const partial=held>0||incomplete>0||result.notes.length>0;
        const reducing=family==='reducing',bolt=CapsFamily.isBoltFamily(family),thermowell=family==='thermowell';
        const query=mescQuery.value.trim().toLowerCase(),shown=result.rows.filter(r=>!query||
            r.wordCode.toLowerCase().includes(query)||String(r.at.dn)===query||r.description.toLowerCase().includes(query));
        const expanded=result.rows.some(r=>r.expandedRun);
        const grouped=result.rows.some(r=>r.lapUses||r.instrumentUses?.length>1);
        const physicalCount=new Set(result.rows.flatMap(r=>mescWordUses(r).map(({at})=>JSON.stringify([at.section??null,at.table,at.row,at.column])))).size;
        status.replaceChildren(make('strong',(result.accepted.length-incomplete)+' ready'+(incomplete?' · '+incomplete+' incomplete (downloadable)':'')+' · '+held+' held'),
            ' · '+physicalCount+' populated MESC cells'+(expanded?' · '+result.rows.length+' run/branch rows':grouped?' · '+result.rows.length+' catalogue rows':'')+
            '.'+(result.notes.length?' '+result.notes.length+' source-scope issues.':'')+
            ' Showing '+Math.min(mescLimit,shown.length)+' of '+shown.length+'. Search filters this source list only.');
        paintDefinitionReview(view,host);
        if(reducing)paintWordRangeAction(view,host);
        if(result.notes.length){
            const notices=make('details'),list=make('ul');notices.append(make('summary','Source-scope issues'),list);
            for(const note of result.notes)list.append(make('li',note));
            host.append(notices);
        }
        if(shown.length){
            const table=make('table'), headers=make('tr'), body=make('tbody');
            for(const title of ['MESC in Word',reducing?'Run DN':bolt?'Pipe DN':'DN','NPS',
                ...(reducing?['Branch DN','Branch NPS']:bolt?['Bolt dimensions and count']:thermowell?['Stem length (mm)']:[]),
                bolt?'Assembly/use':'Description','Earlier Word definition','Result','MESC source']){
                const h=make('th',title);h.scope='col';headers.append(h);
            }
            const head=make('thead');head.append(headers);table.append(head,body);
            for(const r of shown.slice(0,mescLimit)){
                const tr=make('tr'),src=make('td'),uses=mescWordUses(r),linkedInstrument=r.instrumentUses?.length>1;
                if(linkedInstrument)src.append(make('strong',uses.length+' Word uses'+(r.status==='ready'?' → 1 CAPS row':'')));
                for(const [i,u] of uses.entries()){
                    const where=make('div','Table '+u.at.table+' / row '+u.at.row+' / col '+u.at.column+' ');
                    if(linkedInstrument)where.prepend(make('div',u.heading));
                    wordLink(where,u.mesc,linkedInstrument?'Open source: '+u.heading:i?'Open additional assembly use':'Open source');
                    src.append(where);
                }
                tr.append(make('td',r.wordCode),make('td',r.runRange&&!r.expandedRun?r.runRange.join('–'):r.at.dn??(r.requestedDn?r.requestedDn+' (unconfirmed)':'—')),make('td',r.nps??'—'),
                    ...(reducing?[make('td',r.at.branchDn??'—'),make('td',r.branchNps??'—')]:bolt?
                        [make('td',r.cells||r.kind==='bolt'?(r.cells?.[22]??r.boltDiameter??'—')+' in × '+
                            (r.cells?.[23]??r.lengthMm??'—')+' mm · '+(r.cells?.[25]??r.count??'—')+' bolts':
                            (r.count?r.count+' bolts · dimensions unconfirmed':'—'))]:
                        thermowell?[make('td',r.lengthMm??'—')]:[]),
                    make('td',bolt?r.variant??r.description:r.cells?.[9]??r.description),make('td',r.context?'Table '+r.context.table+' / row '+r.context.row:'—'),
                    make('td',r.status==='ready'?(r.expandedRun?'Ready · from '+r.runRange.join('–'):'Ready'):r.reason),src);
                body.append(tr);
            }
            const scroll=make('div');scroll.className='family-scroll';scroll.append(table);host.append(scroll);
        }
        more.hidden=shown.length<=mescLimit;
        setMescDownloads(view,partial,held,status);
    }
    function paintMescBatch(view,host,status,more){
        const {result}=view, {ready,incomplete,held,excluded,notes}=result.totals;
        const table=make('table'),head=make('thead'),tr=make('tr'),body=make('tbody');
        for(const title of ['Family','Ready','Incomplete (downloadable)','Held','Outside scope','Source issues']){
            const h=make('th',title);h.scope='col';tr.append(h);
        }
        head.append(tr);table.append(head,body);
        for(const entry of result.entries){
            const row=make('tr'),name=make('button',CapsFamily.families[entry.family].title),first=make('td');
            name.type='button';name.onclick=()=>{
                mescFamily=entry.family;mescQuery.value='';renderMescFirst();
            };
            first.append(name);row.append(first,make('td',entry.counts.ready),make('td',entry.counts.incomplete),make('td',entry.counts.held),
                make('td',entry.counts.excluded),make('td',entry.notes.length));body.append(row);
        }
        const scroll=make('div');scroll.className='family-scroll';scroll.append(table);host.append(scroll);
        const q=mescQuery.value.trim().toLowerCase(), details=make('details');details.open=true;
        const relevant=result.entries.flatMap(entry=>q?entry.rows:entry.rows.filter(r=>r.status!=='ready'))
            .filter(r=>!q||r.wordCode.toLowerCase().includes(q)||String(r.at.dn)===q||String(r.at.branchDn)===q||
                r.description.toLowerCase().includes(q)||CapsFamily.families[r.family].title.toLowerCase().includes(q));
        details.append(make('summary',q?'Matching occurrences':'Incomplete, held and out-of-scope occurrences'));
        const issues=make('ol');details.append(issues);host.append(details);
        for(const entry of result.entries)for(const note of entry.notes)
            issues.append(make('li',CapsFamily.families[entry.family].title+': '+note));
        for(const row of relevant.slice(0,mescLimit)){
            const item=make('li',CapsFamily.families[row.family].title+' · '+row.wordCode+' · Word table '+row.at.table+
                ', row '+row.at.row+', column '+row.at.column+' · '+
                (row.status==='ready'?'Ready in CSV record '+row.csvRecord:row.reason)+' ');
            wordLink(item,row.evidence.mesc,'Open source');issues.append(item);
        }
        status.textContent=ready+' ready'+(incomplete?' · '+incomplete+' incomplete (downloadable)':'')+' · '+held+' held · '+excluded+' outside selected scope'+
            (notes?' · '+notes+' source issues':'')+'. Showing '+Math.min(mescLimit,relevant.length)+' of '+relevant.length+
            ' review entries. Search does not change the download.';
        more.hidden=relevant.length<=mescLimit;
        setMescDownloads(view,result.partial,held,status);
    }
    function openMescTable(run,family,partial,held,incomplete){
        const [columns,...rows]=CapsTypedExport.csvMatrix(run), size=50;
        let offset=0;
        const scroll=el('mesc-table-scroll'), prev=el('mesc-table-prev'), next=el('mesc-table-next');
        el('mesc-table-title').textContent='CAPS table preview · '+(CapsFamily.families[family]?.title??'All families');
        el('mesc-table-note').textContent=rows.length+' exportable rows · '+columns.length+' columns'+
            (partial?' · Partial export; '+held+' held rows not included. See the audit for details.':'.')+
            (incomplete?' '+incomplete+' incomplete boltset rows included with blank fields.':'')+
            ' Same order as the CSV. The MESC search does not change this table.';
        const table=make('table'), head=make('thead'), header=make('tr'), body=make('tbody');
        for(const column of columns){const cell=make('th',column);cell.scope='col';header.append(cell);}
        head.append(header);table.append(head,body);scroll.replaceChildren(table);
        function paint(){
            const stop=Math.min(offset+size,rows.length), fragment=document.createDocumentFragment();
            for(const values of rows.slice(offset,stop)){
                const tr=make('tr');for(const value of values)tr.append(make('td',value??''));fragment.append(tr);
            }
            body.replaceChildren(fragment);scroll.scrollTop=0;
            el('mesc-table-page').textContent='Rows '+(offset+1)+'–'+stop+' of '+rows.length;
            prev.disabled=offset===0;next.disabled=stop===rows.length;
        }
        prev.onclick=()=>{offset-=size;paint();};
        next.onclick=()=>{offset+=size;paint();};
        paint();CapsModalLayer.open(exportDialog);
    }
    function setMescDownloads(view,partial,held,status){
        const {result,family}=view,all=family==='all';
        const incomplete=result.accepted.filter(r=>r.derived?.incompleteBoltset).length;
        const csv=el('mesc-first-export'),audit=el('mesc-first-audit');
        csv.textContent=family==='reducing'?'Download '+result.accepted.length+(held?' ready':'')+' '+(result.accepted.length===1?'row':'rows'):
            'Download '+(partial?'partial ':'')+(all?'consolidated ':'')+'MESC-first CAPS CSV'+(incomplete?' (includes blanks)':'');
        csv.disabled=!result.accepted.length;
        const current=()=>mescView===view&&source===view.source&&!el('family-mesc').hidden;
        const stem=[source.classIdentity?.classId,source.classIdentity?.classRevision,
            all?'consolidated':family,'MESC-first'].filter(Boolean).join('-');
        const run={columns:result.columns,accepted:result.accepted};
        const preview=el('mesc-first-preview');
        preview.disabled=csv.disabled;
        preview.onclick=()=>{
            if(!current()||preview.disabled)return;
            try{openMescTable(run,family,partial,held,incomplete);}
            catch(error){status.textContent=error.message;}
        };
        csv.onclick=async()=>{
            if(!current()||!result.accepted.length)return;
            try{
                const data=CapsTypedExport.csv(run),sha256=await XYInventory.hash(data);
                if(!current())return;
                const name=stem+(incomplete?'-incomplete':partial?'-partial':'')+'.csv';
                download(name,data,'text/csv;charset=utf-8');
                view.downloaded={name,sha256,rows:result.accepted.length,partial,incomplete};
                status.textContent='Downloaded '+result.accepted.length+' rows ('+(result.accepted.length-incomplete)+' qualified, '+incomplete+' incomplete with blank fields). '+held+' held rows were not exported.';
            }catch(error){if(current())status.textContent=error.message;}
        };
        audit.disabled=false;
        audit.textContent=all?'Download consolidated MESC-first audit':'Download MESC-first audit';
        audit.onclick=()=>{
            if(!current())return;
            const evidence=all?{totals:result.totals,families:result.entries,conflicts:result.conflicts,csvRecords:result.exports,
                ...(result.sourceDiscrepancies?.length?{sourceDiscrepancies:result.sourceDiscrepancies}:{})}:
                {rows:result.rows,notes:result.notes};
            download(stem+'-audit.json',JSON.stringify({schema:all?'caps-mesc-first-batch/v1':'caps-mesc-first/v1',
                family,wordSha:source.revision,htmlSha:source.htmlSha256,inputs:view.inputs,...evidence,
                download:view.downloaded??null},null,2),'application/json');
        };
    }
    function openPage(page){
        if(page!=='mesc')closeMescTable();
        for(const id of ['source','caps','verify','mesc'])el('family-'+id).hidden=id!==page;
        for(const b of root.querySelectorAll('[data-family-page]')){
            if(b.dataset.familyPage===page)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
        }
        if(page==='caps'){el('family-advanced').open=true;renderEditor();}
        if(page==='verify')renderVerify();
        if(page==='mesc')renderMescFirst();
    }
    for(const b of root.querySelectorAll('[data-family-page]'))b.onclick=()=>openPage(b.dataset.familyPage);
    for(const b of root.querySelectorAll('[data-caps-family]'))b.onclick=()=>{activeFamily=b.dataset.capsFamily;renderEditor();el('family-heading').focus();};
    openPage('source');
    let structurePreview=null,structureNonce=0;
    function showStructure(result,error=null){
        structurePreview=result??null;
        const msg=el('caps-structure-summary'),host=el('caps-structure-breakdown');host.replaceChildren();
        el('caps-structure-download').disabled=!result;
        if(!result){msg.textContent=error||'Convert a DOCX or load its preserved HTML.';return;}
        const body=result.physical.filter(t=>t.part==='word/document.xml'),nested=body.filter(t=>t.parentId).length;
        msg.textContent=(result.provenanceMode==='audited-docx'?'Audited DOCX':'HTML-only (not a qualified Word source)')+' · '+body.length+' document tables ('+nested+' nested) · '+result.occurrences.length+' direct component/bolt occurrences · '+result.assemblyUses.length+' assembly uses · '+result.warnings.length+' structural warnings. Original HTML unchanged.';
        const counts=new Map();for(const o of result.occurrences)counts.set(o.kind,(counts.get(o.kind)??0)+1);
        const list=make('ul');for(const [kind,count] of counts)list.append(make('li',kind+': '+count));
        for(const w of result.warnings)list.append(make('li','Warning: table '+w.table+' — '+w.reason));host.append(list);
        const grouped=result.blocks.filter(b=>b.kind==='material-definitions').flatMap(b=>b.definitions.filter(r=>r.continuationCellIds.length).map(r=>({b,r})));
        if(grouped.length){
            const detail=make('details');detail.append(make('summary','Logical records with continuation rows ('+grouped.length+')'));
            const table=make('table'),head=make('thead'),hr=make('tr'),body=make('tbody');
            for(const label of ['Primary key / source','Column B','Column C','Column D']){const th=make('th',label);th.scope='col';hr.append(th);}
            head.append(hr);table.append(head,body);
            for(const {b,r} of grouped.slice(0,100)){
                const tr=make('tr');tr.append(make('td',r.code+' · table '+b.table+' / row '+r.row));
                for(const col of r.columns.slice(1)){const td=make('td');for(const frag of col.fragments){const line=make('div',frag.raw);if(frag.kind==='continuation')line.append(make('small',' [continuation row '+frag.row+']'));td.append(line);}tr.append(td);}
                body.append(tr);
            }
            detail.append(table);if(grouped.length>100)detail.append(make('p','Additional logical records are in the downloaded structure report.'));host.append(detail);
        }
    }
    el('caps-structure-input').onchange=async()=>{
        const file=el('caps-structure-input').files[0],token=++structureNonce;if(!file)return;
        try{if(file.size>32*1024*1024)throw Error('HTML exceeds 32 MiB.');const result=CapsHtmlResolver.fromHtml(await file.text());
            if(token===structureNonce)showStructure(result);
        }catch(error){if(token===structureNonce)showStructure(null,error.message);}
    };
    el('caps-structure-download').onclick=()=>{if(structurePreview)download('caps-html-structure.json',JSON.stringify(structurePreview,null,2),'application/json');};
    el('family-open').onclick=()=>el('fileInput').click();
    el('family-next').onclick=()=>{openPage('mesc');el('mesc-first-precision').focus();};
    function clearSource(){
        ++conversionNonce;++referenceNonce;++structureNonce;showStructure(null);el('caps-structure-input').value='';sourceStages.clear();
        mescRange.checked=DEFAULT_RUN_RANGE_EXPANSION;
        source=currentRun=discovery=reference=null;pipelineAdmissionError=null;classInchesPlaces=null;classBoltLengths={};policy=CapsFamily.exportPolicy();selections=new Map();results=new Map();outputs=new Map();
        el('family-reference').value='';el('family-reference-status').textContent='';el('family-reference-class').replaceChildren();
        el('family-next').disabled=true;invalidateBatch();renderEditor();renderVerify();
        if(!el('family-mesc').hidden)renderMescFirst();
        el('family-source-status').textContent=WordPreservationUI.selected()?.name||'Choose a DOCX to begin.';
    }
    document.addEventListener('word-preservation-invalidated',clearSource);
    el('family-convert').onclick=async()=>{
        const file=WordPreservationUI.selected(), msg=el('family-source-status');
        if(!file){msg.textContent='Choose a DOCX first.';return;}
        el('family-convert').disabled=true;
        try{
            const pending=WordPreservationUI.prepare();
            const token=++conversionNonce;
            msg.textContent='Converting structured Word tables and audit locally…';
            const run=await pending;
            if(token!==conversionNonce||file!==WordPreservationUI.selected())return;
            if(!run)throw Error(el('word-preserve-status').textContent);
            let next;
            try{next=await CapsExplicit.readSource(run.converted.html,run.report);}
            catch(error){
                if(token!==conversionNonce||run!==WordPreservationUI.get())return;
                currentRun=run;source=discovery=null;pipelineAdmissionError=error.message;
                invalidateBatch();renderVerify();throw error;
            }
            if(token!==conversionNonce||run!==WordPreservationUI.get())return;
            if(currentRun!==run||!source){
                source=next;discovery=CapsFamily.discover(source);currentRun=run;pipelineAdmissionError=null;
                ++structureNonce;showStructure(source.structure,source.structureError);
                invalidateBatch();renderVerify();
            }
            el('family-next').disabled=false;
            msg.textContent=source.tables.length+' preserved tables · '+(source.classIdentity?
                'Class '+source.classIdentity.classId+' · Rev '+source.classIdentity.classRevision:'Class and revision are not uniquely stated');
            renderEditor();
        }catch(error){if(file===WordPreservationUI.selected())msg.textContent=error.message;}
        finally{el('family-convert').disabled=false;}
    };
    const hasSchedule=family=>family==='valves'?CapsFamily.valvesNeedSchedule(discovery):family!=='thermowell'&&!CapsFamily.isBoltFamily(family);
    const schedulesFor=family=>CapsFamily.schedulesFor(discovery,family);
    const contextTables=family=>[...new Map(discovery.contexts.filter(t=>t.family===family).map(t=>[t.id,t])).values()];
    function initial(family){
        const matrixIds=discovery.matrices[family].map(t=>t.id), contextIds=contextTables(family).map(t=>t.id);
        const compact=family==='standard'?CapsFamily.compactBoltSource(discovery,{matrixIds,contextIds}):null;
        return {matrixIds,
            contextIds,
            scheduleId:hasSchedule(family)&&schedulesFor(family).length===1?schedulesFor(family)[0].id:'',
            expandRanges:family==='reducing'&&DEFAULT_RUN_RANGE_EXPANSION,...(CapsFamily.isBoltFamily(family)?{boltCodes:{},studboltCode:compact?.definitions.length===1?compact.definitions[0].code:'',
                boltLengths:classBoltLengths,...(compact?.variants.length?{compactBolt:{codes:{},lengths:{},labels:{},evidence:{},touched:{},consolidate:false}}:{})}:{})};
    }
    function renderExportPolicy(){
        const panel=el('family-export-policy');
        panel.replaceChildren();if(!source)return;
        const details=make('details'), summary=make('summary');
        const updateLabel=()=>summary.textContent='CAPS export policy · '+policy.version+' · '+(policy.nominalLookup?
            'nominal bolt lookup enabled':'nominal bolt lookup off');
        updateLabel();details.append(summary,make('p','Applies to Classic family and combined exports. Imported CSV masters apply only in MESC-first. Word-sourced values are not overwritten.'));
        const changed=()=>{
            updateLabel();results.clear();outputs.clear();previousBatch=null;branchReview=null;
            invalidateBatch();renderEditor(false);renderVerify();
        };
        const checkbox=(label,value,edit)=>{
            const wrap=make('label'), input=make('input');input.type='checkbox';input.checked=value;
            input.onchange=()=>{edit(input.checked);changed();};wrap.append(input,document.createTextNode(' '+label));
            const paragraph=make('p');paragraph.append(wrap);details.append(paragraph);
        };
        checkbox('Include CAPS component group codes',policy.includeGroup,v=>policy.includeGroup=v);
        checkbox('Use built-in nominal bolt lengths (column Y)',policy.nominalLookup,v=>policy.nominalLookup=v);
        const rules=make('details');rules.append(make('summary','Inspect DN/NPS, group and schedule rules'),
            make('p','DN from Word is converted by the versioned DN/NPS table. Unmapped DN is held.'),
            make('p',Object.entries(CapsFamily.npsByDn).map(([dn,nps])=>dn+' -> '+nps).join(' · ')),
            make('p',Object.values(CapsFamily.families).map(v=>v.title+' = '+v.group).join(' · ')),
            make('p','Pipe requires its Word schedule. Valves and thermowells have no schedule. Flanges, fittings, miscellaneous and reducing fittings use the recognized component and layout rules; where required, an unresolved schedule is not invented. Standard and coated boltsets use their own Word dimensions.'));
        details.append(rules);
        const lengths=CapsFamily.missingBoltLengths(discovery,true);
        if(lengths.length){
            const list=make('details');list.append(make('summary','Review nominal bolt lengths ('+lengths.length+' sizes)'),
                make('p','Only column Y changes here. Override requires an inch length and its reference. A blank choice never falls back to the lookup.'));
            for(const [mm,count] of lengths){
                const row=make('fieldset'), known=CapsFamily.nominalBoltLengths[mm];
                row.append(make('legend',mm+' mm · '+count+' Word rows · '+(known?'built-in '+known+' in':'no built-in value')));
                const sel=make('select'), caption=make('label','Nominal decision for '+mm+' mm ');
                sel.setAttribute('aria-label','Nominal decision for '+mm+' mm');
                for(const [v,t] of [['','Use class policy or existing profile'],['blank','Leave blank'],['override','Override with reference']]){
                    const o=make('option',t);o.value=v;sel.append(o);
                }
                caption.append(sel);row.append(caption);
                const old=policy.nominalDecisions[mm]??{};sel.value=old.mode??'';
                const value=make('input'), ref=make('input'), inputs=make('div');
                const append=(title,input,max,initial)=>{
                    const label=make('label',title+' ');input.type='text';input.maxLength=max;
                    input.value=initial??'';label.append(input);inputs.append(label);
                };
                append('Override inches for '+mm+' mm',value,12,old.value);
                append('Override reference for '+mm+' mm',ref,240,old.reference);
                const save=()=>{
                    inputs.hidden=sel.value!=='override';
                    if(sel.value)policy.nominalDecisions[mm]={mode:sel.value,...(sel.value==='override'?{value:value.value.trim(),reference:ref.value.trim()}:{})};
                    else delete policy.nominalDecisions[mm];
                    changed();
                };
                inputs.hidden=sel.value!=='override';sel.onchange=value.oninput=ref.oninput=save;
                row.append(inputs);list.append(row);
            }
            details.append(list);
        }
        panel.append(details);
    }
    // Source picks remain document-local; each family has its own layout-only profile.
    function renderSourceSetup(host, family, selected, showMapping, onEdit){
        const title=CapsFamily.families[family].title, setupKey='caps-'+family+'-source-setup/v1';
        const scopeKey=CapsFamily.sourceScopes[family]+'Scope';
        const needsSchedule=family!=='flanges'||discovery.matrices.flanges.some(m=>m.dialect!=='split-flanges/v1');
        const roles=[
            {key:'matrixIds',label:family==='reducing'?'Run / branch matrix':'MESC / DN matrix',why:family==='reducing'?'Lists MESC codes by component, run DN and branch DN.':'Lists MESC codes across DN columns.',items:discovery.matrices[family]},
            {key:'contextIds',label:'Part definitions',why:'Supplies the short name, size range and material.',items:contextTables(family)},
            ...(needsSchedule?[{key:'scheduleId',label:'DN / schedule',why:family==='fittings'?'Butt-weld rows need a schedule at the exact DN. Socket-weld rows leave schedule blank.':'Supplies the schedule at each exact DN where required.',items:schedulesFor(family),single:true}]:[])
        ];
        const ids=role=>role.single?(selected[role.key]?[selected[role.key]]:[]):selected[role.key];
        const byId=new Map(source.tables.map(t=>[t.id,{id:t.id,number:t.number, get rows(){
            return discovery.tables.get(t.id)??CapsExplicit.inspect(source,t);
        }}]));
        const signature=(role,t)=>JSON.stringify([t.dialect??'standard',t.section??'Standard',
            t.dns?.map(String)??(family==='reducing'&&role.key==='matrixIds'?
                [t.kind,t.branch,t.run??null,t.min??null,t.max??null,t.first,t.components.length]:null),role.single?byId.get(t.id).rows[t.start-1]?.slice(0,2).map(c=>c.heading?.toUpperCase()):null]);
        const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b;};
        const stage=make('p','1. Choose sources  /  2. Customize mapping  /  3. Review & export');
        const setup=make('section');setup.setAttribute('aria-label','Choose '+title+' sources');
        const note=make('p');note.setAttribute('role','status');
        const cards=make('div'), picker=make('div');
        cards.className='pipe-source-cards';setup.className='pipe-source-setup';
        const heading=make('h4','1. Choose '+title+' sources');heading.tabIndex=-1;
        const show=make('div');show.append(stage);
        host.append(show,setup);
        setup.append(heading,make('p','Preview the suggested Word tables or choose different sources. Search all preserved tables; only tables recognized for the selected role can be assigned.'));
        if(family==='fittings')setup.append(make('p','Butt-weld uses the applicable Word schedule at each exact DN. Socket-weld does not use a schedule.'));
        setup.append(cards,picker);
        const preview=(entry,t,label)=>{
            const details=make('details');details.dataset.batchSourceTable=entry.number;
            details.append(make('summary',label));
            details.ontoggle=()=>{
                if(!details.open||details.childNodes.length>1)return;
                const grid=make('table');
                for(const row of entry.rows.slice(0,8)){
                    const tr=make('tr');for(const c of row)tr.append(make('td',c.heading??''));grid.append(tr);
                }
                const scroll=make('div');scroll.className='family-scroll';scroll.append(grid);details.append(scroll);
                wordLink(details,entry.rows.flat().find(c=>c.fact?.id)?.fact,'Open Word Table '+entry.number);
                if(t?.headerId){
                    const header=byId.get(t.headerId);
                    details.append(make('p','DN header: Word Table '+header.number+' · DN '+t.dns.join(', ')));
                    wordLink(details,header.rows[1]?.find(c=>c.fact?.id&&String(c.heading).trim())?.fact,'Open Word DN header');
                }
                if(entry.rows.length>8)details.append(make('small','Showing the first 8 of '+entry.rows.length+' Word rows.'));
            };
            return details;
        };
        function change(role){
            const field=make('fieldset');field.append(make('legend','Choose '+role.label));
            const search=make('input');search.type='search';search.setAttribute('aria-label','Search preserved Word tables');
            const list=make('div'), more=make('div');list.className='pipe-table-options';
            const supported=new Map(role.items.map(t=>[t.id,t]));
            // Suggestions are listed first, but the search can find every preserved table.
            const ordered=[...byId.values()].sort((a,b)=>Number(supported.has(b.id))-Number(supported.has(a.id)));
            const index=ordered.map(t=>[t,('Table '+t.number+' '+t.rows.map(r=>r.map(c=>c.heading??'').join(' ')).join(' ')).toLowerCase()]);
            let limit=12;
            function update(){
                list.replaceChildren();more.replaceChildren();
                const query=search.value.toLowerCase().trim(), tableNumber=/^table\s+(\d+)$/.exec(query);
                const words=query.split(/\s+/).filter(Boolean);
                const matches=index.filter(([entry,value])=>tableNumber?entry.number===+tableNumber[1]:words.every(word=>value.includes(word)));
                for(const [entry] of matches.slice(0,limit)){
                    const t=supported.get(entry.id), use=ids(role).includes(entry.id);
                    const row=make('div');
                    row.append(preview(entry,t,'Table '+entry.number+' · '+(t?.title??entry.rows[0]?.[0]?.heading??'Word table')));
                    if(t){
                        const apply=button((use?'Remove':'Use')+' Table '+entry.number,()=>{
                            const next=role.single?(use?'':entry.id):role.items.filter(x=>x.id===entry.id?!use:ids(role).includes(x.id)).map(x=>x.id);
                            if(role.key==='matrixIds'&&use&&selected[scopeKey])delete selected[scopeKey][entry.id];
                            selected[role.key]=next;onEdit();renderCards();update();
                            note.textContent=title+' source updated. Review mapped rows again to download a new CSV.';
                            list.querySelector('[data-pipe-choice="'+CSS.escape(entry.id)+'"]')?.focus();
                        });
                        apply.dataset.pipeChoice=entry.id;row.append(apply);
                    }else row.append(make('small','Not recognized for '+role.label.toLowerCase()+'. Open the Word table to inspect it.'));
                    list.append(row);
                }
                if(!matches.length)list.append(make('p','No tables match this search.'));
                if(matches.length>limit)more.append(button('Show more tables ('+(matches.length-limit)+' remaining)',()=>{limit+=12;update();}));
            }
            search.oninput=()=>{limit=12;update();};
            field.append(search,list,more,button('Close table picker',()=>{picker.replaceChildren();cards.querySelector('[data-pipe-role="'+role.key+'"]').focus();}));
            picker.replaceChildren(field);update();search.focus();
        }
        function renderCards(){
            cards.replaceChildren();
            for(const role of roles){
                const card=make('fieldset');card.append(make('legend',role.label));
                const current=role.items.filter(t=>ids(role).includes(t.id));
                if(!current.length)card.append(make('p','No table selected. '+role.why));
                for(const t of current){
                    card.append(preview(byId.get(t.id),t,'Preview Table '+t.number+
                        (t.title?' · '+t.title:'')+(t.headerTable?' · DN header Table '+t.headerTable:'')));
                }
                const edit=button('Change '+role.label,()=>change(role));
                edit.dataset.pipeRole=role.key;
                if(role.single)edit.dataset.resolve='schedule';
                card.append(edit);cards.append(card);
            }
            if(!needsSchedule&&discovery.matrices.flanges.length)
                cards.append(make('p','The split-header Flanges layout does not use a DN / schedule table.'));
        }
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        const useSources=(next, message)=>{
            if(!roles.every(r=>same(next[r.key],selected[r.key]))){
                for(const r of roles)selected[r.key]=next[r.key];
                delete selected[scopeKey];
                onEdit();renderCards();picker.replaceChildren();
            }
            note.textContent=message;
        };
        setup.append(button('Use suggested sources',()=>{
            useSources(initial(family),'Suggested sources selected. Review any source still missing.');
        }),button('Save '+title+' source setup',()=>{
            if(roles.some(r=>!ids(r).length)){note.textContent='Choose a table for each role before saving a reusable setup.';return;}
            try{
                const saved=Object.fromEntries(roles.map(r=>[r.key,r.items.filter(t=>ids(r).includes(t.id)).map(t=>signature(r,t))]));
                localStorage.setItem(setupKey,JSON.stringify(saved));
                note.textContent='Saved in this browser: source roles and layouts, not Word tables or values.';
            }catch{note.textContent='This browser could not save the source setup.';}
        }),button('Use saved '+title+' setup',()=>{
            try{
                const saved=JSON.parse(localStorage.getItem(setupKey));
                if(!saved){note.textContent='No '+title+' source setup has been saved in this browser.';return;}
                const next={};
                for(const r of roles){
                    const patterns=saved[r.key];
                    if(!Array.isArray(patterns)||!patterns.length||(r.single&&patterns.length!==1)||
                        new Set(patterns).size!==patterns.length)throw Error();
                    const matches=patterns.map(s=>r.items.filter(t=>signature(r,t)===s));
                    if(matches.some(m=>m.length!==1)){
                        note.textContent='Saved setup did not resolve '+r.label.toLowerCase()+' uniquely. No sources changed.';
                        return;
                    }
                    const candidates=new Set(matches.map(([t])=>t.id));
                    next[r.key]=r.single?[...candidates][0]:r.items.filter(t=>candidates.has(t.id)).map(t=>t.id);
                }
                useSources(next,'Saved layouts matched uniquely. Preview the Word sources before continuing.');
            }catch{note.textContent='Saved setup could not be read. No sources changed.';}
        }),note,button('Continue to '+title+' mapping',()=>{sourceStages.set(family,'mapping');sync(true);}));
        const back=button('Back to '+title+' sources',()=>{sourceStages.set(family,'sources');sync(true);});
        show.append(back);
        function sync(focus=false){
            const mapping=sourceStages.get(family)==='mapping';setup.hidden=mapping;back.hidden=!mapping;
            stage.textContent=mapping?title+' sources selected → Customize mapping → Review & export':'Choose '+title+' sources → Customize mapping → Review & export';
            showMapping(mapping,focus);
            if(focus&&!mapping)heading.focus();
        }
        renderCards();sync();
    }
    function renderSourceMapping(host, family, selected, onEdit){
        const title=CapsFamily.families[family].title, scopeKey=CapsFamily.sourceScopes[family]+'Scope';
        host.replaceChildren();
        const heading=make('h4','2. Customize '+title+' mapping');heading.tabIndex=-1;host.append(heading);
        host.append(make('p',family==='reducing'?
            'Narrow by Word row, exact Run DN or exact Branch DN. Blank DN filters include every size. Filtering never enables run range expansion or fills a missing schedule.':
            'Keep the detected columns or narrow the data rows and DN columns. The recognized header and Word evidence stay attached.'));
        for(const m of discovery.matrices[family].filter(t=>selected.matrixIds.includes(t.id))){
            const start=(m.start??2)+1, end=discovery.tables.get(m.id).length, scope=selected[scopeKey]?.[m.id];
            const fields=make('fieldset'), detail=make('details');fields.className='pipe-scope-fields';
            const wide=m.kind==='wide';
            detail.append(make('summary',(wide?'Customize rows and DN columns for Table ':'Customize run and branch DN for Table ')+m.number));
            fields.append(make('legend','Word Table '+m.number));
            const numeric=(title,value)=>{
                const label=make('label',title+' '), n=make('input');n.type='number';n.min=start;n.max=end;n.value=value;label.append(n);fields.append(label);return n;
            };
            const first=numeric('First Word data row',scope?.first??start), last=numeric('Last Word data row',scope?.last??end);
            const checks=(wide?m.dns:[]).map(d=>{
                const label=make('label'),n=make('input');n.type='checkbox';n.checked=!scope?.dns||scope.dns.includes(String(d));
                label.append(n,' DN '+d+' ');fields.append(label);return [String(d),n];
            });
            const optionalDn=(name,value)=>{
                const label=make('label',name+' '), input=make('input');
                input.type='number';input.min=1;input.max=99999;input.placeholder='Any DN';input.value=value??'';
                label.append(input);fields.append(label);return input;
            };
            const run=wide?null:optionalDn('Run DN filter',scope?.run), branch=wide?null:optionalDn('Branch DN filter',scope?.branch);
            const status=make('p');status.setAttribute('role','status');
            const save=make('button','Apply '+title+' range');save.type='button';
            save.onclick=()=>{
                const lo=first.valueAsNumber, hi=last.valueAsNumber, dns=checks.filter(([,n])=>n.checked).map(([d])=>d);
                if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<start||hi>end||lo>hi||(wide&&!dns.length)){
                    status.textContent=wide?'Choose a valid Word row range and at least one DN column. No change applied.':'Choose a valid Word row range. No change applied.';return;
                }
                if(!wide&&[run,branch].some(n=>n.validity.badInput||(n.value&&!/^[1-9]\d{0,4}$/.test(n.value)))){
                    status.textContent='Enter a whole positive DN or leave it blank. No change applied.';return;
                }
                const next={...selected[scopeKey]};
                const allSizes=wide?dns.length===m.dns.length:!run.value&&!branch.value;
                if(lo===start&&hi===end&&allSizes)delete next[m.id];
                else next[m.id]=wide?{first:lo,last:hi,dns}:{first:lo,last:hi,run:run.value||null,branch:branch.value||null};
                if(JSON.stringify(next)!==JSON.stringify(selected[scopeKey]??{})){
                    if(Object.keys(next).length)selected[scopeKey]=next;else delete selected[scopeKey];
                    onEdit();
                }
                status.textContent='Using Word rows '+lo+'-'+hi+(wide?' and '+dns.length+' DN columns':
                    '; run DN '+(run.value||'any')+', branch DN '+(branch.value||'any'))+'. Review mapped rows before exporting.';
            };
            fields.append(save,status);detail.append(fields);host.append(detail);
        }
        return heading;
    }

    function renderEditor(refreshPolicy=true){
        refreshThermowellWorkbook=()=>{};
        if(refreshPolicy)renderExportPolicy();
        const family=activeFamily, nav=root.querySelectorAll('[data-caps-family]');
        for(const b of nav)b.setAttribute('aria-pressed',String(b.dataset.capsFamily===family));
        el('family-heading').textContent=[...nav].find(b=>b.dataset.capsFamily===family)?.textContent??'';
        const editor=el('family-editor');editor.replaceChildren();
        const hasSourceSetup=sourceSetupFamilies.has(family), parent=hasSourceSetup?make('div'):editor;
        if(!CapsFamily.families[family]){
            parent.append(make('p','No source-backed export is wired for this family yet. Use Advanced mapping to review any existing explicit rules.'));return;
        }
        if(!source){editor.append(make('p','Convert a Word document in Tab 1.'));return;}
        if(!selections.has(family))selections.set(family,initial(family));
        const selected=selections.get(family);
        if(family==='lap'){renderLap(parent,selected);return;}
        const valveScope=family==='valves'?make('details'):null;
        const valveScopeSummary=valveScope?make('summary'):null;
        const scopeHost=valveScope??parent;
        const valveBundles=valveScope?CapsFamily.valveBundles(discovery):[];
        const updateValveScope=()=>{
            if(!valveScope)return;
            const active=valveBundles.filter(b=>selected.matrixIds.includes(b.matrix.id));
            const definitions=new Set(active.flatMap(b=>b.definitions.map(d=>d.id)));
            valveScopeSummary.textContent='Word sources: '+active.length+' matrix tables, '+definitions.size+' definition tables';
        };
        if(valveScope){
            updateValveScope();
            valveScope.open=!selected.matrixIds.length||!selected.contextIds.length;
            valveScope.append(valveScopeSummary,make('p','Detected sources are included by default. The MESC matrix, its DN header, and eligible definitions stay together.'));
            parent.append(valveScope);
        }
        const miscSources=family==='misc'?make('section'):null;
        if(miscSources){
            miscSources.className='family-word-sources';
            miscSources.setAttribute('aria-label','Standard Miscellaneous Word sources');
            parent.append(miscSources);
        }
        const thermowellCard=family==='thermowell'?make('section'):null;
        if(thermowellCard){
            thermowellCard.className='family-word-sources';
            thermowellCard.setAttribute('aria-label','Thermowell Word sources and short codes');
            parent.append(thermowellCard);
        }
        const updateThermowell=result=>{
            if(thermowellCard)refreshThermowellWorkbook=renderThermowellCard(thermowellCard,result,selected,invalidate,runReview);
        };
        let resetRangePreview=()=>{};
        function invalidate(){
            resetRangePreview();invalidateBatch();clearReview();
        }
        function clearReview(){
            results.delete(family);outputs.delete(family);review.replaceChildren();msg.textContent='';
            updateMiscSources();updateThermowell();
            renderVerify();
        }
        function scopes(legend, items, prop){
            const group=make('fieldset');group.append(make('legend',legend));
            if(!items.length)group.append(make('p','No matching preserved table found.'));
            for(const t of items){
                const x=make('input');x.type='checkbox';x.value=t.id;x.checked=selected[prop].includes(t.id);
                const label=make('label');label.append(x,' Table '+t.number+' · '+t.section+' · '+t.title+(t.dns?' · '+t.dns.length+' DN columns':''));
                x.onchange=()=>{selected[prop]=x.checked?[...selected[prop],t.id]:selected[prop].filter(i=>i!==t.id);invalidate();if(selected.compactBolt)renderEditor();if(family==='reducing')renderReducingHeaders(parent,selected);};
                group.append(label);
                const details=make('details');details.dataset.batchSourceTable=t.number;details.append(make('summary','Preview Table '+t.number+(t.headerTable&&t.dialect?' with DN header from Table '+t.headerTable:'')));
                const matrix=make('table');
                if(t.headerId){
                    const tr=make('tr');
                    for(const heading of ['Item description','MESC',...t.dns])tr.append(make('th',heading));
                    matrix.append(tr);
                }
                for(const row of discovery.tables.get(t.id).slice(0,7)){
                    const tr=make('tr');for(const column of row)tr.append(make('td',column.heading??'—'));matrix.append(tr);
                }
                const scroll=make('div');scroll.className='family-scroll';scroll.append(matrix);details.append(scroll);group.append(details);
            }
            scopeHost.append(group);
        }
        if(family==='reducing')renderReducingHeaders(parent,selected);
        if(valveScope){
            for(const {matrix:m,definitions} of valveBundles){
                const box=make('section');box.dataset.batchSourceTable=m.number;
                const label=make('label'), pick=make('input');
                pick.type='checkbox';pick.checked=selected.matrixIds.includes(m.id);
                label.append(pick,' '+m.section+' | '+m.title+' | Include Valve matrix Table '+m.number);
                const header=discovery.tables.get(m.headerId??m.id)?.[1]?.[2];
                const details=make('p','DN header: Table '+(m.headerTable??m.number)+
                    ' | Definitions: '+(definitions.map(d=>'Table '+d.number).join(', ')||'none detected')+
                    ' | '+m.dns.length+' DN columns. ');
                wordLink(details,header?.headingFact??header?.fact,'Open Word DN header for Table '+(m.headerTable??m.number));
                for(const d of definitions){
                    const fact=discovery.tables.get(d.id)?.flat().find(c=>c.fact?.id&&c.text)?.fact;
                    wordLink(details,fact,'Open Valve definitions Table '+d.number);
                }
                const matrix=make('details'), grid=make('table'), scroll=make('div');
                matrix.append(make('summary','Preview Valve matrix Table '+m.number));
                const headings=make('tr');for(const h of ['Item description','MESC',...m.dns])headings.append(make('th',h));
                grid.append(headings);
                for(const row of discovery.tables.get(m.id).slice(m.start??2)){
                    const tr=make('tr');for(const c of row)tr.append(make('td',c.text??''));grid.append(tr);
                }
                scroll.className='family-scroll';scroll.append(grid);matrix.append(scroll);
                pick.onchange=()=>{
                    selected.matrixIds=valveBundles.filter(({matrix})=>matrix.id===m.id?pick.checked:
                        selected.matrixIds.includes(matrix.id)).map(({matrix})=>matrix.id);
                    invalidate();updateValveScope();runReview();
                };
                box.append(label,details,matrix);valveScope.append(box);
            }
            const scope=make('label','Limit export to DN '), size=make('select');
            const all=make('option','All DNs');all.value='';size.append(all);
            for(const value of [...new Set(valveBundles.flatMap(b=>b.matrix.dns))].sort((a,b)=>a-b)){
                const option=make('option','DN '+value);option.value=value;size.append(option);
            }
            size.value=selected.valveDn??'';scope.append(size);parent.append(scope,
                make('p','Applies to Valves CSV and batch export. Find only filters the preview.'));
            size.onchange=()=>{selected.valveDn=size.value||null;invalidate();runReview();};
        }else if(CapsFamily.isBoltFamily(family)){
            renderBoltsetSources(parent,family,selected,invalidate,runReview);
            if(family==='standard'){
                scopes('Word studbolt definition and material',contextTables(family),'contextIds');
                if(selected.compactBolt)renderCompactBolt(parent,selected,invalidate);
                renderInstrumentBolts(parent,selected,invalidate,runReview);
            }
        }else if(!hasSourceSetup){
            scopes(family==='thermowell'?'Thermowell length and MESC tables':'MESC / DN matrices',discovery.matrices[family],'matrixIds');
            scopes('Short name, size range and material',contextTables(family),'contextIds');
        }
        if(CapsFamily.isBoltFamily(family)&&(!selected.compactBolt||discovery.matrices[family].some(t=>!t.group))){
            const profile=make('fieldset');profile.dataset.resolve='bolt-profile';
            profile.append(make('legend',CapsFamily.families[family].title+' mapping profile'),make('p',
                'Enter the Word studbolt short name and your CAPS code for each title. The reference workbook does not fill these settings.'));
            function input(label,value,onchange){
                const wrapper=make('label',label+' '), box=make('input');
                box.type='text';box.maxLength=12;box.value=value;
                if(label.endsWith('CAPS code'))box.dataset.resolve='bolt-code';
                box.oninput=()=>{onchange(box.value);invalidate();};
                wrapper.append(box);profile.append(wrapper);
            }
            input('Word studbolt short name',selected.studboltCode,v=>selected.studboltCode=v);
            for(const title of new Set(discovery.matrices[family].filter(t=>!t.group).map(t=>t.title)))
                input(title+' CAPS code',selected.boltCodes[title]??'',v=>selected.boltCodes[title]=v);
            parent.append(profile);
            const missingLengths=CapsFamily.missingBoltLengths(discovery);
            if(missingLengths.length){
                const lengths=make('details');lengths.dataset.resolve='bolt-lengths';lengths.append(make('summary','Nominal bolt lengths to complete ('+missingLengths.length+')'));
                const fields=make('fieldset');
                fields.append(make('legend','Approved inch lengths for this Word revision'),make('p',
                    'Shared by coated and standard boltsets. Enter the nominal inch length from your approved source (for example, 12 1/2). These inputs fill column Y only. Without a valid value, Y stays blank; diameter (W) and length in mm (X) still export directly from Word.'));
                for(const [mm,count] of missingLengths){
                    const title=make('label','Nominal inch length for '+mm+' mm '),box=make('input');
                    box.type='text';box.maxLength=12;box.value=classBoltLengths[mm]??'';
                    box.oninput=()=>{
                        const value=box.value.trim();
                        if(value)classBoltLengths[mm]=value;else delete classBoltLengths[mm];
                        for(const kind of ['coated','standard']){results.delete(kind);outputs.delete(kind);}
                        invalidate();
                    };
                    title.append(box);fields.append(title,make('small',count+' source rows'));
                }
                lengths.append(fields);parent.append(lengths);
            }
        }
        const sch=make('select'), label=make('label','Schedule source ');sch.dataset.resolve='schedule';
        function option(value,label){const o=make('option',label);o.value=value;return o;}
        sch.append(option('','Select the schedule table'));
        schedulesFor(family).forEach(t=>sch.append(option(t.id,'Table '+t.number+' · DN and Schedule')));
        sch.value=selected.scheduleId;sch.onchange=()=>{selected.scheduleId=sch.value;invalidate();if(family==='valves')runReview();};label.append(sch);if(hasSchedule(family)&&!hasSourceSetup)parent.append(label);
        const updateMiscSources=result=>{
            if(!miscSources)return;
            label.hidden=!renderMiscWordSources(miscSources,selected,result);
        };
        if(miscSources)updateMiscSources(results.get(family));
        if(thermowellCard)updateThermowell(results.get(family));
        if(family==='reducing'){
            const expand=make('input');expand.dataset.resolve='run-ranges';expand.type='checkbox';expand.checked=selected.expandRanges;
            const policy=make('label');policy.append(expand,' Expand run ranges using only the DNs listed in the selected schedule table');
            expand.onchange=()=>{selected.expandRanges=expand.checked;invalidate();};
            const preview=make('button','Preview run-range expansion');preview.type='button';
            preview.dataset.resolve='range-preview';
            const detail=make('section');
            detail.setAttribute('aria-label','Run-range comparison');
            resetRangePreview=()=>{detail.replaceChildren();detail.hidden=true;preview.setAttribute('aria-expanded','false');};
            resetRangePreview();
            preview.onclick=()=>{
                detail.hidden=false;preview.setAttribute('aria-expanded','true');
                if(!source.classIdentity||!selected.matrixIds.length||!selected.scheduleId){
                    detail.replaceChildren(make('p','A piping class, a selected matrix, and a Word DN schedule table are required for this preview.'));
                    return;
                }
                const baseline=CapsFamily.map(source,discovery,family,{...selected,expandRanges:false},classInchesPlaces,classicExportPolicy());
                const expanded=CapsFamily.map(source,discovery,family,{...selected,expandRanges:true},classInchesPlaces,classicExportPolicy());
                const before=new Set(baseline.accepted.map(r=>r.key)), after=new Set(expanded.accepted.map(r=>r.key));
                const added=expanded.accepted.filter(r=>!before.has(r.key)), removed=baseline.accepted.filter(r=>!after.has(r.key));
                const ranges=baseline.issues.filter(r=>r.reason.startsWith('Run range needs explicit expansion')).length;
                const summary=make('p',ranges+' source range entries. '+baseline.accepted.length+' without expansion; '+
                    expanded.accepted.length+' with expansion. '+added.length+' added, '+removed.length+' removed.');
                summary.setAttribute('role','status');detail.replaceChildren(summary);
                const classNotes=expanded.issues.filter(r=>r.scope==='class');
                if(classNotes.length)detail.append(make('p',classNotes.map(r=>r.reason).join(' ')));
                if(removed.length)detail.append(make('p','Some otherwise exportable rows are lost when ranges are enabled. Review the new mapping issues before export.'));
                const missing=expanded.branchScheduleNeeds.filter(g=>!g.input);
                if(missing.length){
                    const active=missing.filter(g=>g.rows.some(r=>!r.expanded)).length;
                    const audit=make('button','Review branch schedule evidence');audit.type='button';
                    audit.onclick=()=>{openPage('verify');el('branch-schedule-form')?.querySelector('input')?.focus();};
                    detail.append(make('p',missing.length+' branch schedule inputs still need evidence; '+active+
                        ' affect direct rows even without expansion.'),audit);
                }
                if(added.length||removed.length){
                    const rows=make('details'),list=make('ul');
                    rows.append(make('summary','Compare changed rows'));
                    for(const [label,items] of [['Added',added],['Removed',removed]]){
                        for(const r of items){
                            const item=make('li',label+': '+r.cells[6]+' · Run DN '+r.at.dn+' × branch DN '+r.at.branchDn+
                                ' · Word Table '+r.at.table+', row '+r.at.row+', column '+r.at.column);
                            wordLink(item,r.fields.find(f=>f.index===26)?.sources[0]);list.append(item);
                        }
                    }
                    rows.append(list);detail.append(rows);
                }
                if(ranges&&!selected.expandRanges){
                    const apply=make('button','Enable run-range expansion');apply.type='button';
                    apply.onclick=()=>{expand.checked=true;expand.onchange();expand.focus();};detail.append(apply);
                }
            };
            parent.append(preview,detail,policy,make('p','Exact Run x Branch rows and point ranges do not need expansion. Ranges retain their original bounds in the audit.'));
        }
        const sourceMapping=hasSourceSetup?make('section'):null;
        if(sourceMapping)parent.append(sourceMapping);
        const precision=make('select'), pl=make('label','Corrosion allowance in inches ');
        const precisionPanel=make('div'), precisionStatus=make('p');
        precisionPanel.className='family-precision';
        precisionStatus.id='family-precision-status';precisionStatus.setAttribute('role','status');
        precision.id='family-precision';precision.setAttribute('aria-describedby',precisionStatus.id);
        const exact=CapsFamily.corrosionDecision(source,null);
        const choices=CapsFamily.inchPrecisions.map(x=>{
            const d=CapsFamily.corrosionDecision(source,x);
            return option(String(x),x+' decimal '+(x===1?'place':'places')+
                (d.status==='resolved'?' ('+d.outputInches.toFixed(x)+' in)':''));
        });
        precision.append(option('','Exact only'),...choices);
        precision.value=classInchesPlaces??'';
        function updatePrecisionStatus(staleCount=0){
            const current=CapsFamily.corrosionDecision(source,classInchesPlaces);
            const required=current.status==='precision-required';
            precisionPanel.classList.toggle('family-precision-required',required);
            precision.setAttribute('aria-invalid',String(required));
            const base=current.status==='unresolved'
                ? 'Word does not state one corrosion allowance for this piping class.'
                : 'Word source: '+current.sourceMm+' mm. '+(required
                    ? 'That is approximately '+Number((Number(current.sourceMm)/25.4).toPrecision(10))+
                        ' in and cannot be represented as an exact decimal. Choose an inch precision to export.'
                    : 'CSV value: '+current.outputInches+' in ('+(exact.status==='resolved'&&classInchesPlaces===null?
                        'exact':'rounded to '+classInchesPlaces+' decimal '+(classInchesPlaces===1?'place':'places'))+').');
            precisionStatus.textContent=base+' This setting applies to all families in this piping class.'+
                (staleCount?' Review and download the other '+staleCount+' previously reviewed '+(staleCount===1?'family':'families')+' again.':'');
        }
        precision.onchange=()=>{
            const next=precision.value===''?null:+precision.value;
            if(next===classInchesPlaces)return;
            const staleCount=results.size-Number(results.has(family));
            classInchesPlaces=next;resetRangePreview();invalidateBatch();
            results.clear();outputs.clear();renderVerify();
            updatePrecisionStatus(staleCount);runReview();
        };
        pl.append(precision);precisionPanel.append(pl,precisionStatus);parent.append(precisionPanel);
        updatePrecisionStatus();
        const guidance={
            misc:'Standard only for existing components; exact Word-backed socket-welded plug bossets are also included. Legacy rated orifice flange sets and butt-weld Y-strainers use the schedule at their exact DN. The split-header orifice flange sets and gaskets have no schedule in this layout. Gaskets, meter runs, threaded hex plugs and flanged Y-strainers leave schedule blank. Other Alternative Miscellaneous is not exported.',
            pipe:'Each pipe uses the selected schedule at its exact DN.',
            flanges:'Weld-neck and socket-weld flanges in a standard matrix use its selected schedule. The split Flanges layout does not specify wall schedule, so it stays blank; the Pipe schedule is not inherited.',
            fittings:'Butt-weld fittings use the schedule. Socket-weld fittings leave it blank.',
            valves:'Valves use the exact DN and source body/trim description. Pipe schedule and branch fields are not applicable.',
            coated:'Only explicit coated tables are mapped. Pipe DN and bolt diameter, count and length (mm) are taken from Word. Inch length uses the nominal lookup or your explicit entry, not arithmetic rounding. Workbook-only variants remain visible in Verify.',
            standard:'Only explicit standard boltset tables are mapped. Coated boltsets have a separate profile and CSV. Use the nominal lookup or an explicit inch length; assembly uses do not supply missing boltset rows.',
            thermowell:'Each length row uses its own full MESC and the explicit DN from its title. Named length variants are kept separate. If a length has no Word short code, the review card accepts an explicit code with a source reference where the Word evidence is unambiguous. Stem length is shown here and in Audit; CAPS has no separate stem-length column. Pipe schedule, branch and bolt fields stay blank.',
            reducing:'For scheduled reducing and branch fittings, run and branch schedules are read independently. Socket-weld reducing couplings, inserts and tees leave both blank.'
        };
        parent.append(make('p',guidance[family]+' Application, material and component codes are not taken from the reference.'));
        if(hasSourceSetup||CapsFamily.isBoltFamily(family))parent.append(make('h4','3. Review & export'));
        const action=make('button','Review mapped rows');
        action.type='button';
        if(CapsFamily.isBoltFamily(family))action.dataset.boltReview='';
        parent.append(action);
        const review=make('div');review.className='family-review';parent.append(review);
        const msg=make('p');msg.setAttribute('role','status');parent.append(msg);
        function renderReview(result){
            updateMiscSources(result);updateThermowell(result);
            const unlisted=result.excluded.filter(r=>r.code==='no-mesc-listed').length;
            const outOfScope=result.excluded.filter(r=>['valve-user-scope','coated-user-scope','standard-user-scope'].includes(r.code)||r.code===CapsFamily.sourceScopes[family]+'-user-scope').length;
            review.replaceChildren(make('h4',result.accepted.length+' exportable · '+result.issues.length+' to review · '+
                (result.excluded.length-unlisted-outOfScope)+' not applicable'+(unlisted?' · '+unlisted+' blank cells with no MESC':'')));
            if(outOfScope)review.append(make('p',outOfScope+(family==='reducing'?
                ' source entries or expanded pairs outside your selected rows or DNs.':family==='valves'?
                ' Valve source entries outside selected bundles or export DN.':CapsFamily.isBoltFamily(family)?
                ' '+(family==='coated'?'Coated Boltset':'Standard Boltset')+' rows from unselected assemblies.':
                ' matrix cells outside your selected rows or DN columns.')+' See Audit for their Word locations.'));
            if(CapsFamily.isBoltFamily(family)){
                const incomplete=result.accepted.filter(r=>!r.cells[24]);
                if(incomplete.length){
                    const details=make('details'), list=make('ul');
                    details.append(make('summary',incomplete.length+' CSV rows with Bolt length (in) blank (column Y)'));
                    for(const r of incomplete){
                        const nominalState=r.derived.boltLengthIn.status;
                        list.append(make('li','Table '+r.at.table+', row '+r.at.row+', '+r.cells[23]+' mm: '+
                            (nominalState==='invalid-input'?'Invalid nominal inch length input.':nominalState==='left-blank'?'Explicitly left blank.':nominalState==='lookup-not-selected'?'Built-in nominal lookup not selected.':'No nominal inch length supplied.')));
                    }
                    details.append(list);review.append(details);
                }
            }
            const waiting=result.waitingForClass.length;
            if(waiting)review.append(make('p',waiting+' otherwise mapped '+(waiting===1?'row is':'rows are')+
                ' waiting for the piping-class settings above.'));
            const heldValves=family==='valves'?result.issues.filter(x=>x.code==='valve-alphanumeric-identifier'):[];
            if(heldValves.length){
                const held=make('details'), list=make('ul');
                held.append(make('summary',heldValves.length+' Word valve IDs not exported'),
                    make('p','These IDs contain letters. The numeric CAPS export cannot represent them. The source IDs remain unchanged in Audit.'));
                for(const x of heldValves){
                    const place=make('li',(x.component?x.component+' | ':'')+'DN '+x.dn+' | '+x.mesc+
                        ' | Word Table '+x.table+', row '+x.row+', column '+x.column+' ');
                    wordLink(place,x.source,'Open Word identifier');list.append(place);
                }
                held.append(list);review.append(held);
            }
            const overlapRows=result.issues.filter(x=>x.definitionReviewKey).map(x=>({...x,family,
                at:{table:x.table,row:x.row,column:x.column,dn:x.dn,branchDn:x.branchDn,section:x.section},
                component:x.definitionCandidates?.[0]?.component,lengthMm:x.stemLengthMm,wordCode:x.mesc??x.source?.raw,
                evidence:{mesc:x.source}}));
            const reviewedRows=result.accepted.filter(r=>r.derived?.definitionReview).map(r=>({family,definitionReview:r.derived.definitionReview}));
            paintDefinitionChooser([...overlapRows,...reviewedRows],review,()=>results.get(family)===result,choices=>{
                const decisions={...(selected.definitionReviews??{})};
                for(const x of choices)decisions[x.key]={candidateId:x.candidateId,reference:x.reference,decisionMode:x.decisionMode};
                selected.definitionReviews=decisions;invalidate();runReview();
            },()=>{delete selected.definitionReviews;invalidate();runReview();});
            const visibleIssues=result.issues.filter(x=>family!=='valves'||x.code!=='valve-alphanumeric-identifier');
            const mappingIssues=visibleIssues.filter(x=>x.scope!=='class');
            if(mappingIssues.length||visibleIssues.some(x=>x.scope==='class'&&x.code!=='class-inch-precision'&&x.code!=='class-corrosion')){
                const details=make('details'), ul=make('ul');
                details.append(make('summary','Mapping issues'));
                for(const x of visibleIssues.filter(x=>x.code!=='class-inch-precision'&&x.code!=='class-corrosion')){
                    const item=make('li',(x.table?'Table '+x.table+(x.row?', row '+x.row:'')+(x.dn?', DN '+x.dn:'')+': ':'')+x.reason);
                    if(family==='valves'){
                        for(const fact of new Map([x.source,...(x.notExported??[])].filter(f=>f?.id).map(f=>[f.id,f])).values())
                            wordLink(item,fact);
                    }
                    ul.append(item);
                }
                details.append(ul);review.append(details);
            }
            const partial=Boolean(selected.compactBolt&&(result.issues.length||result.accepted.some(r=>!r.cells[24])));
            const csv=make('button','Download '+(partial?'partial ':'')+CapsFamily.families[family].title+' CSV');csv.type='button';csv.disabled=!result.accepted.length;
            if(!csv.disabled)csv.classList.add('family-export-ready');
            csv.onclick=async()=>{
                try{
                    const data=CapsTypedExport.csv(result), digest=await XYInventory.hash(data);
                    if(results.get(family)!==result)return;
                    const name=result.classId+'-'+result.revision+'-'+family+(partial?'-partial':'')+'-CAPS.csv';
                    download(name,data,'text/csv;charset=utf-8');
                    outputs.set(family,{name,sha256:digest,rows:result.accepted.length});renderVerify();
                    msg.textContent='Downloaded '+name+' ('+result.accepted.length+' rows).';
                }catch(error){msg.textContent=error.message;}
            };
            review.append(csv);
            const draft=CapsFamily.draftExport([{family,result}],result);
            if(draft)appendDraftDownloads(review,draft,result.classId+'-'+result.revision+'-reducing',
                ()=>results.get(family)===result,msg);
            const table=make('table');
            const shown=CapsFamily.isBoltFamily(family)?[5,6,7,10,20,21,22,23,24,25,26,28]:family==='reducing'?[5,6,9,12,13,14,15,16,17,18,19,26,28]:[5,6,9,12,13,16,17,26,28];
            const header=make('tr');for(const i of shown){const th=make('th',result.columns[i]);th.scope='col';header.append(th);}
            if(family==='thermowell'){const th=make('th','Stem length (mm)');th.scope='col';header.append(th);}
            const sourceHeader=make('th',family==='valves'?'Word evidence':'Word source');sourceHeader.scope='col';header.append(sourceHeader);table.append(header);
            const previewRows=[];
            for(const r of result.accepted){
                const tr=make('tr');previewRows.push([r,tr]);for(const i of shown)tr.append(make('td',r.cells[i]??''));
                if(family==='thermowell')tr.append(make('td',r.derived.stemLengthMm));
                const locator=make('td','Table '+r.at.table+' / row '+r.at.row+' / column '+r.at.column);
                if(family==='valves'){
                    const evidence=make('details');evidence.append(make('summary','See Word evidence'));
                    const mesc=r.fields.find(f=>f.index===26);
                    const id=make('p','ID assembled from the Word MESC stem and suffix. ');
                    wordLink(id,mesc?.sources[0],'Open Word MESC stem');
                    wordLink(id,mesc?.sources[1],'Open Word MESC suffix');
                    const material=r.fields.find(f=>f.index===28);
                    const def=make('p','Body material: Word Table '+r.context.table+', row '+r.context.row+' ('+r.context.section+'). ');
                    wordLink(def,material?.sources[0],'Open Word body material');
                    evidence.append(id,def);
                    for(const trim of material?.supporting??[]){
                        const note=make('p',trim.value+(trim.includedInOutput?' | Included in column AC. ':' | Audit only; not exported. '));
                        wordLink(note,trim.source,'Open Word trim');evidence.append(note);
                    }
                    locator.append(evidence);
                }
                if(r.derived?.groupedVariants){
                    const d=make('details');d.append(make('summary',r.derived.groupedVariants.length+' Word variants'));
                    for(const v of r.derived.groupedVariants){
                        const place=make('div','Table '+v.at.table+' row '+v.at.row+': '+v.title+' ');
                        wordLink(place,v.source,'Open Word label');d.append(place);
                    }
                    locator.append(d);
                }
                tr.append(locator);table.append(tr);
            }
            if(family==='valves'&&previewRows.length){
                const find=make('input'),label=make('label','Find valve by short name, DN or MESC '), count=make('p');
                find.type='search';count.setAttribute('role','status');label.append(find);
                const filter=()=>{
                    const query=find.value.trim().toUpperCase(), dn=/^(?:DN\s*)?(\d+)$/.exec(query)?.[1];
                    let visible=0;
                    for(const [r,tr] of previewRows){
                        tr.hidden=Boolean(query&&String(r.cells[12])!==dn&&!String(r.cells[26]).includes(query)&&
                            !String(r.cells[6]).toUpperCase().includes(query));
                        if(!tr.hidden)visible++;
                    }
                    count.textContent=visible+' of '+previewRows.length+' exportable valves shown. Download includes all exportable rows.';
                };
                find.oninput=filter;filter();review.append(label,count);
            }
            if(selected.compactBolt){
                const bucket=make('select'), group=make('label','Preview group '), find=make('input'),
                    search=make('label','Find DN or MESC '), counter=make('p');
                for(const [value,label] of [['','All groups'],['flange','Flange joints'],['spacer','Blind/spacer']]){
                    const o=make('option',label);o.value=value;bucket.append(o);
                }
                find.type='search';group.append(bucket);search.append(find);
                const filter=()=>{
                    const q=find.value.trim().replace(/^DN\s*/i,'');
                    let count=0;
                    for(const [r,tr] of previewRows){
                        tr.hidden=Boolean((bucket.value&&bucket.value!==r.derived.group)||
                            (q&&String(r.cells[20])!==q&&!String(r.cells[26]).includes(q)));
                        if(!tr.hidden)count++;
                    }
                    counter.textContent=count+' of '+previewRows.length+' rows shown; download includes all exportable rows.';
                };
                bucket.onchange=find.oninput=filter;filter();review.append(group,search,counter);
            }
            const scroll=make('div');scroll.className='family-scroll';scroll.append(table);review.append(scroll);
        }
        if(results.has(family))renderReview(results.get(family));
        function runReview(){
            clearReview();msg.textContent='';
            try{
                const result=CapsFamily.map(source,discovery,family,structuredClone(selected),classInchesPlaces,classicExportPolicy());
                results.set(family,result);renderReview(result);renderVerify();
            }catch(error){msg.textContent=error.message;}
        }
        if(sourceMapping){
            let heading;
            renderSourceSetup(editor,family,selected,(visible,focus)=>{
                parent.hidden=!visible;
                if(visible){
                    if(family==='reducing')renderReducingHeaders(parent,selected);
                    heading=renderSourceMapping(sourceMapping,family,selected,invalidate);
                    if(focus)heading.focus();
                }
            },invalidate);
            editor.append(parent);
        }
        action.onclick=()=>{
            runReview();
            if(CapsFamily.corrosionDecision(source,classInchesPlaces).status==='precision-required')precision.focus();
        };
    }


    function renderInstrumentBolts(parent,selected,invalidate,runReview){
        const items=discovery.instrumentBolts??[];
        if(!items.length)return;
        const panel=make('details');
        panel.dataset.resolve='instrument-boltsets';
        panel.append(make('summary','Instrument assembly boltsets ('+items.length+' to check)'),
            make('p','Count is from the assembly item. Pipe DN is suggested from its heading. Dimensions from another standard Word table are suggestions only; its count is never copied. Confirm each boltset to include it in both exports.'));
        const definitions=CapsFamily.instrumentDefinitions(discovery,selected);
        for(const g of items){
            const form=make('fieldset');form.className='family-instrument-bolt';
            form.append(make('legend','Instrument connection DN '+g.dn+' · '+g.mesc+' · '+(g.count?g.count+' studs':'ambiguous count')));
            const sourceList=make('ul');
            for(const x of g.uses){
                const line=make('li','Table '+x.table+', row '+x.row+' · '+x.count+' studs · '+x.heading+' ');
                wordLink(line,x.countFact,'Open Word stud row');wordLink(line,x.headingFact,'Open Word heading');sourceList.append(line);
            }
            form.append(sourceList);
            if(g.matches.length){
                const dimensions=make('details'), list=make('ul');
                dimensions.append(make('summary',g.conflicts?'Conflicting Word dimensions':'Word dimensional evidence (suggestion only)'));
                for(const x of g.matches){
                    const d=make('li','Table '+x.table+', row '+x.row+' · '+x.title+' · '+x.diameter+' in × '+x.mm+' mm · counted '+x.count+' there ');
                    wordLink(d,x.diameterFact,'Open Word dimensional row');list.append(d);
                }
                dimensions.append(list);form.append(dimensions);
            }else form.append(make('p','No matching diameter and metric length in the standard Word tables.'));
            if(!g.count){form.append(make('p','This assembly needs source clarification before it can be exported.'));panel.append(form);continue;}
            const old=selected.instrumentInputs?.[g.key];
            const inputs={};
            function add(name,label,value,max){
                const l=make('label',label+' '), x=make('input');x.type='text';x.value=value??'';x.maxLength=max;
                inputs[name]=x;l.append(x);form.append(l);
            }
            add('dn','Pipe DN',old?.dn??g.dn,5);
            add('diameter','Bolt diameter (in)',old?.diameter??g.suggestion?.diameter,12);
            add('mm','Bolt length (mm)',old?.mm??g.suggestion?.mm,5);
            add('code','CAPS instrument boltset code',old?.code,12);
            add('reference','Source reference for confirmation',old?.reference,240);
            const l=make('label','Word studbolt definition '), select=make('select');
            const blank=make('option','Choose short name and material');blank.value='';select.append(blank);
            for(const d of definitions){
                const o=make('option',d.short+' · '+d.mat+' (table '+d.table+', row '+d.row+')');o.value=d.id;select.append(o);
            }
            select.value=old?.definition??'';inputs.definition=select;l.append(select);form.append(l);
            const note=make('p', old?.confirmed?'Confirmed for export.':'Not confirmed.'), confirm=make('button','Confirm instrument boltset');
            note.setAttribute('role','status');confirm.type='button';
            for(const x of Object.values(inputs))x.addEventListener(x===select?'change':'input',()=>{
                if(!selected.instrumentInputs?.[g.key])return;
                delete selected.instrumentInputs[g.key];invalidate();note.textContent='Changed; confirm again before export.';
            });
            confirm.onclick=()=>{
                const draft={confirmed:true,...Object.fromEntries(Object.entries(inputs).map(([k,x])=>[k,x.value.trim()]))};
                const check=CapsFamily.instrumentDecision(g,draft,definitions);
                const codeUsed=[...Object.values(selected.boltCodes??{}),...Object.values(selected.compactBolt?.codes??{})].includes(draft.code);
                if(check.error||codeUsed){note.textContent=check.error??'Enter a distinct CAPS code for the instrument boltset variant.';return;}
                (selected.instrumentInputs??={})[g.key]=draft;
                note.textContent='Confirmed for export.';invalidate();runReview();
            };
            form.append(confirm,note);panel.append(form);
        }
        parent.append(panel);
    }

    function renderLap(parent,selected){
        const revision=make('input'), revisionLabel=make('label','CAPS export revision '),
            controls=make('div'), preview=make('div');
        controls.className='pipeline-controls';preview.className='family-review';
        revision.setAttribute('aria-label','CAPS export revision');
        revision.value=selected.lapRevision??source.classIdentity?.classRevision??'';
        revision.maxLength=20;
        revisionLabel.append(revision);
        const precision=make('select'), precisionLabel=make('label','Corrosion allowance inch precision ');
        for(const value of ['',...CapsFamily.inchPrecisions]){
            const option=make('option',value===''?'Exact only':String(value));option.value=value;precision.append(option);
        }
        precision.value=classInchesPlaces??'';precisionLabel.append(precision);
        controls.append(revisionLabel,precisionLabel);
        parent.append(make('p','Review the Word item and its table header. A connection DN is a suggestion until you confirm it. Quantity is shown for traceability and is not exported. The optional FL group uses the shared CAPS export policy above.'),
            controls);
        if(!discovery.lapCandidates.length)parent.append(make('p','No Lap Joint Flange item rows found in supported Word tables.'));
        const status=make('p');status.setAttribute('role','status');
        function result(){
            results.delete('lap');preview.replaceChildren();status.textContent='';
            try{
                const r=CapsFamily.map(source,discovery,'lap',structuredClone(selected),classInchesPlaces,classicExportPolicy());
                results.set('lap',r);
                preview.append(make('h4','CAPS preview: '+r.accepted.length+' exportable · '+(r.issues.length+r.waitingForClass.length)+' to review'));
                if(source.classIdentity?.classRevision!==r.revision)
                    preview.append(make('p','Word Rev '+source.classIdentity.classRevision+' → export Rev '+r.revision+' (your input). This override applies only to the Lap Joint Flanges CSV.'));
                for(const issue of r.issues){
                    const line=make('p',(issue.table?'Table '+issue.table+', row '+issue.row+': ':'')+issue.reason);
                    wordLink(line,issue.source);preview.append(line);
                }
                if(r.accepted.length){
                    const raw=make('table'), scroll=make('div'), head=make('tr');
                    scroll.className='family-scroll';raw.append(head);scroll.append(raw);
                    const shown=[0,1,2,3,4,5,6,9,11,12,26,28];
                    for(const i of shown){const h=make('th',r.columns[i]);h.scope='col';head.append(h);}
                    for(const item of r.accepted){
                        const line=make('tr');for(const i of shown)line.append(make('td',item.cells[i]??''));raw.append(line);
                    }
                    preview.append(scroll);
                }
                const csv=make('button','Download Lap Joint Flanges CSV');csv.type='button';csv.disabled=!r.accepted.length;
                csv.onclick=async()=>{
                    try{
                        const data=CapsTypedExport.csv(r),sha256=await XYInventory.hash(data);
                        if(results.get('lap')!==r)return;
                        const name=r.classId+'-'+r.revision+'-lap-CAPS.csv';
                        download(name,data,'text/csv;charset=utf-8');
                        outputs.set('lap',{name,sha256,rows:r.accepted.length});renderVerify();
                        status.textContent='Downloaded '+r.accepted.length+' CAPS rows.';
                    }catch(error){status.textContent=error.message;}
                };
                preview.append(csv);renderVerify();
            }catch(error){status.textContent=error.message;renderVerify();}
        }
        const changed=()=>{outputs.delete('lap');invalidateBatch();result();};
        precision.onchange=()=>{classInchesPlaces=precision.value===''?null:+precision.value;results.clear();outputs.clear();changed();};
        revision.oninput=()=>{selected.lapRevision=revision.value;changed();};
        for(const g of discovery.lapCandidates){
            const box=make('section'), evidence=make('ul'), footer=make('p');
            box.className='family-review';
            const first=g.uses[0];
            box.append(make('h4',g.name+' | Qty '+first.quantity+' | '+(g.mesc||first.code||'MESC not stated')));
            for(const u of g.uses){
                const line=make('li','Table '+u.table+', row '+u.row+' · Qty '+u.quantity+' · '+u.heading+' ');
                wordLink(line,u.descriptionFact,'Open Word item');wordLink(line,u.headingFact,'Open Word header');evidence.append(line);
            }
            box.append(evidence);
            if(g.definition){
                const def=make('p',g.definition.short+' | '+g.definition.mat+' ');
                wordLink(def,g.definition.materialFact,'Open Word definition');box.append(def);
            }
            if(g.sourceDn){box.append(make('p','Flange DN '+g.sourceDn+' explicitly stated in Word.'));parent.append(box);continue;}
            const label=make('label','Size 1 (DN) '), input=make('input'), ref=make('input'), refLabel=make('label','Source reference for a different or missing DN ');
            const choice=selected.lapInputs?.[g.key], catalogueKey=CapsFamily.lapCatalogueKey(g);
            const referenceKey=CapsFamily.lapReferenceKey(g);
            const grouped=make('input'), groupedLabel=make('label');
            grouped.type='checkbox';grouped.checked=!!catalogueKey&&choice?.catalogueKey===catalogueKey||!!referenceKey&&CapsFamily.lapReferenceChoice(g,choice,source);
            groupedLabel.append(grouped,document.createTextNode(' Use one MESC-first catalogue row; keep all Word assembly references'));
            input.inputMode='numeric';input.maxLength=5;input.value=choice?.dn??g.suggestedDn??'';
            ref.value=choice?.reference??'';ref.maxLength=240;
            label.append(input);refLabel.append(ref);
            const confirm=make('button','Confirm flange DN');confirm.type='button';
            const update=()=>{
                footer.textContent=selected.lapInputs?.[g.key]?'Confirmed DN '+selected.lapInputs[g.key].dn+'.':
                    g.suggestedDn?'Suggested from table header · Confirm DN '+g.suggestedDn+'.':
                        g.headerDns.length>1?'Different header DNs: '+g.headerDns.join(', ')+'. Enter DN and a source reference.':'Enter DN and a source reference.';
            };
            input.oninput=ref.oninput=grouped.onchange=()=>{
                if(selected.lapInputs?.[g.key]){delete selected.lapInputs[g.key];changed();}
                update();
            };
            confirm.onclick=()=>{
                const value=input.value.trim(), reference=ref.value.trim();
                if(!/^[1-9]\d{0,4}$/.test(value)||!Object.hasOwn(CapsFamily.npsByDn,value)){
                    footer.textContent='Enter a supported DN.';input.focus();return;
                }
                const header=g.suggestedDn===value&&!g.ownedDns.length&&g.headerDns.length===1;
                if(!header&&!reference){footer.textContent='Enter a source reference for this DN.';ref.focus();return;}
                if(!header&&g.uses.length>1&&(!referenceKey||!grouped.checked)){footer.textContent='Confirm one actual flange DN applies to all listed uses, with independent reference.';return;}
                (selected.lapInputs??={})[g.key]={dn:value,mode:header?'header':'input',reference:header?'':reference,
                    ...(header&&catalogueKey&&grouped.checked?{catalogueKey}:!header&&referenceKey&&grouped.checked?{catalogueKey:referenceKey,wordSha:source.revision,htmlSha:source.htmlSha256}:{})};
                update();changed();
            };
            footer.setAttribute('role','status');update();box.append(label,refLabel);
            if(catalogueKey||referenceKey)box.append(groupedLabel);
            box.append(confirm,footer);parent.append(box);
        }
        parent.append(preview,status);result();
    }

    function renderCompactBolt(parent,selected,invalidate){
        const profile=selected.compactBolt, physical=CapsFamily.compactBoltSource(discovery,selected);
        const groups=new Map();
        for(const v of physical.variants)groups.set(v.key,[...(groups.get(v.key)??[]),v]);
        const multi=[...groups].filter(([,vs])=>vs.length>1);
        const id=source.classIdentity, savedKey='caps-standard-bolt/v1:'+JSON.stringify([id.classId,id.classRevision,source.revision]);
        const box=make('fieldset'), status=make('p');box.dataset.resolve='bolt-profile';status.setAttribute('role','status');
        box.append(make('legend','Standard boltset export profile'),
            make('p',id.classId+' · Rev '+id.classRevision+' · '+physical.variants.length+' Word variants · '+groups.size+' distinct group specifications'));
        const mode=make('select'), modeLabel=make('label','Export format ');
        function opt(sel,value,label){const o=make('option',label);o.value=value;sel.append(o);}
        opt(mode,'variants','Keep all '+physical.variants.length+' Word variants');
        opt(mode,'groups','Consolidate to '+groups.size+' CAPS rows');
        mode.value=profile.consolidate?'groups':'variants';
        mode.onchange=()=>{profile.consolidate=mode.value==='groups';invalidate();renderEditor();};
        modeLabel.append(mode);box.append(modeLabel,make('p','Word inch column is bolt diameter. Nominal bolt length in column Y is a separate value.'));
        const evidenceKey=(field,key)=>JSON.stringify([field,key]);
        const get=(field,key)=>field==='short'?profile.short:profile[field][key];
        function put(field,key,value,evidence,manual=false){
            if(manual)profile.touched[evidenceKey(field,key)]=true;
            if(field==='short')profile.short=value;else profile[field][key]=value;
            if(evidence||manual&&value)profile.evidence[evidenceKey(field,key)]=evidence??{sourceType:'approved-input',reference:'User-entered in this Word file'};else delete profile.evidence[evidenceKey(field,key)];
        }
        function input(parent,label,value,edit){
            const wrap=make('label',label+' '), el=make('input');el.type='text';el.maxLength=12;el.value=value??'';
            if(label.endsWith('CAPS code'))el.dataset.resolve='bolt-code';
            el.oninput=()=>{edit(el.value.trim());invalidate();};wrap.append(el);parent.append(wrap);
        }
        input(box,'Word studbolt short name',selected.studboltCode,v=>selected.studboltCode=v);
        input(box,'CAPS short-name override',profile.short,v=>put('short','short',v,null,true));
        input(box,'Flange joint CAPS code',profile.codes.flange,v=>put('codes','flange',v,null,true));
        input(box,'Blind/spacer CAPS code',profile.codes.spacer,v=>put('codes','spacer',v,null,true));

        const openReview=make('button','Review boltset choices…');openReview.type='button';
        openReview.dataset.resolve='bolt-choice-review';
        box.append(openReview);
        openReview.onclick=()=>{
            const word=source, dlg=make('dialog'), title=make('h3','Review boltset choices');
            dlg.style.cssText='width:min(720px,92vw);max-height:85vh;overflow:auto;padding:1rem';
            title.id='caps-bolt-choice-title';title.tabIndex=-1;dlg.setAttribute('aria-labelledby',title.id);
            const owner=make('input'),checks=make('div'),notice=make('p');
            notice.setAttribute('role','status');owner.type='file';owner.accept='.csv,text/csv';
            owner.setAttribute('aria-label','DB nominal length CSV');
            const close=make('button','Cancel'),apply=make('button','Apply choices to this Word file');
            close.type=apply.type='button';close.onclick=()=>dlg.close();
            let pairs=nominalPairReference?.values??{},ownerName=nominalPairReference?.label??'DB CSV';
            let ownerEpoch=0, controls=[], codeInput={}, pendingOwner=false;
            const labels={flange:'Flange joint CAPS code',spacer:'Blind/spacer CAPS code'};
            const sizeCount=new Map();
            for(const r of physical.variants)sizeCount.set(r.mm,(sizeCount.get(r.mm)??0)+1);
            function field(parent,label,node){
                const wrap=make('label',label+' ');
                wrap.style.cssText='display:block;margin:.35rem 0';
                wrap.append(node);parent.append(wrap);
            }
            function draw(){
                const priorCodes=Object.fromEntries(Object.entries(codeInput).map(([g,el])=>[g,el.value]));
                const priorChoices=new Map(controls.map(c=>[c.mm,{type:c.select.value,manual:c.manual.value,explicit:c.explicit}]));
                checks.replaceChildren();controls=[];codeInput={};
                const section=make('fieldset');section.append(make('legend','Variant codes (column H)'));
                for(const group of ['flange','spacer']){
                    const el=make('input');el.maxLength=12;el.value=priorCodes[group]??profile.codes[group]??'';codeInput[group]=el;
                    field(section,labels[group],el);
                }
                checks.append(section);
                const useAgreed=make('button','Select available DB values');
                useAgreed.type='button';
                useAgreed.onclick=()=>{for(const c of controls)if(c.ownerOption&&c.select.value==='hold'){c.select.value=c.ownerOption;c.explicit=true;}};
                checks.append(make('h4','Nominal inch lengths (column Y)'),useAgreed);
                for(const [mm,count] of [...sizeCount].sort((a,b)=>a[0]-b[0])){
                    const opts=new Map(), manual=make('input');manual.setAttribute('aria-label','Custom inches for '+mm+' mm');manual.maxLength=12;manual.hidden=true;
                    const existing=profile.lengths[mm],ownerValue=pairs[mm];
                    if(existing)opts.set('existing',{value:existing,reference:profile.evidence?.[evidenceKey('lengths',mm)]?.reference??'Existing Word-file profile'});
                    if(ownerValue)opts.set('owner',{value:ownerValue,reference:'DB nominal length CSV: '+ownerName});
                    const conflict=existing&&ownerValue&&CapsFamily.boltInch(existing)!==CapsFamily.boltInch(ownerValue);
                    const review=conflict?CapsConflictReview.control([...opts.entries()].map(([id,v])=>({
                        id,value:v.value+' in',detail:v.reference,optionLabel:(id==='existing'?'Existing profile: ':'DB table: ')+v.value+' in'
                    })),{label:'Select nominal length for '+mm+' mm',emptyLabel:'Leave unresolved'}):null;
                    const sel=review?.select??make('select');
                    if(review)sel.options[0].value='hold';
                    else{
                        opt(sel,'hold','Leave unresolved');
                        if(existing)opt(sel,'existing','Keep existing: '+existing+' in');
                        if(ownerValue)opt(sel,'owner','DB table: '+ownerValue+' in');
                    }
                    opt(sel,'manual','Enter a value…');
                    const prior=priorChoices.get(mm),validPrior=prior&&([...sel.options].some(o=>o.value===prior.type));
                    sel.value=validPrior&&(!conflict||prior.explicit)?prior.type:conflict?'hold':existing?'existing':'hold';
                    if(sel.value==='manual'){manual.value=prior?.manual??'';manual.hidden=false;}
                    const control={mm,select:sel,opts,manual,ownerOption:ownerValue?'owner':null,explicit:!!prior?.explicit};
                    sel.onchange=()=>{control.explicit=true;manual.hidden=sel.value!=='manual';};
                    const row=make('div');
                    if(review){row.append(make('strong',mm+' mm ('+count+' uses) — Conflicting nominal lengths'),review.alternatives);field(row,'Select value',sel);}
                    else field(row,mm+' mm ('+count+' uses)',sel);
                    row.append(manual);
                    checks.append(row);controls.push(control);
                }
            }
            field(dlg.appendChild(make('div')),'DB nominal length CSV',owner);
            dlg.prepend(title,make('p','Word '+id.classId+' Rev '+id.classRevision+'. Keep the original short name, grade, metric dimensions and separate assembly labels. Nothing changes until Apply.'));
            const footer=make('footer');footer.style.cssText='position:sticky;bottom:-1rem;background:Canvas;color:CanvasText;padding:.35rem 0;border-top:1px solid GrayText';
            footer.append(notice,close,document.createTextNode(' '),apply);
            dlg.append(checks,footer);
            owner.onchange=async()=>{
                const token=++ownerEpoch, f=owner.files[0];if(!f)return;
                pendingOwner=true;apply.disabled=true;
                try{if(f.size>1500000)throw Error('Choose a CSV below 1.5 MB.');
                    const next=CapsFamily.parseNominalReferencePairs(await f.text());
                    if(token!==ownerEpoch||!dlg.open)return;
                    pairs=next;ownerName=f.name;notice.textContent='DB table loaded for review.';draw();
                }catch(err){if(token===ownerEpoch&&dlg.open)notice.textContent=err.message;}
                finally{if(token===ownerEpoch&&dlg.open){pendingOwner=false;apply.disabled=false;}}
            };
            apply.onclick=()=>{
                if(pendingOwner)return;
                if(source!==word||!box.isConnected||selected.compactBolt!==profile)return dlg.close();
                const def=physical.definitions.length===1?physical.definitions[0]:null;
                const codes=Object.fromEntries(Object.entries(codeInput).map(([g,el])=>[g,el.value.trim()]));
                if(!def||Object.values(codes).some(v=>!/^[A-Z0-9]{2,12}$/.test(v))||codes.flange===codes.spacer){
                    notice.textContent='Use a unique Word studbolt definition and two distinct CAPS variant codes.';return;
                }
                const next=[];
                for(const c of controls){
                    if(c.select.value==='hold'){next.push([c.mm,null]);continue;}
                    const chosen=c.select.value==='manual'?{value:CapsFamily.boltInch(c.manual.value),reference:'User-entered value in Word-file review'}:c.opts.get(c.select.value);
                    if(!chosen?.value){notice.textContent='Enter a valid inch value for '+c.mm+' mm.';return;}
                    next.push([c.mm,chosen]);
                }
                selected.studboltCode=def.code; delete profile.short;
                for(const [group,code] of Object.entries(codes))put('codes',group,code,{sourceType:'approved-input',reference:'User-entered code confirmed in Word-file review'},true);
                profile.reviewHolds={};profile.reviewChoices={};
                for(const [mm,chosen] of next){
                    put('lengths',mm,chosen?.value??'',chosen?{sourceType:'approved-input',reference:chosen.reference}:null,true);
                    if(!chosen)profile.reviewHolds[mm]=true;else profile.reviewChoices[mm]=true;
                }
                profile.consolidate=false;
                dlg.close();invalidate();renderEditor();
            };
            dlg.addEventListener('close',()=>{
                dlg.remove();
                if(openReview.dataset.returnToMesc==='true'){openPage('mesc');el('mesc-bolt-review').focus();}
                else if(openReview.isConnected)openReview.focus();
            },{once:true});
            document.body.append(dlg);draw();CapsModalLayer.open(dlg,{initialFocus:title});
        };
        const missing=[...new Set(physical.variants.filter(v=>v.missingLength).map(v=>v.mm))].sort((a,b)=>a-b);
        const lengths=make('details');lengths.dataset.resolve='bolt-lengths';lengths.append(make('summary','Nominal inch lengths · '+missing.length+' profile fields'));
        for(const mm of missing)input(lengths,'Nominal inch length for '+mm+' mm',profile.lengths[mm],v=>{put('lengths',mm,v,null,true);if(v&&profile.reviewHolds)delete profile.reviewHolds[mm];});
        if(missing.length)box.append(lengths);
        const labels=make('details');labels.dataset.resolve='bolt-labels';labels.append(make('summary','Grouped label choices · '+multi.length+' groups'));
        for(const [k,vs] of multi){
            const l=make('label','DN '+vs[0].pipe+' · '+vs[0].mesc+' · '+vs[0].group+' '),sel=make('select');
            opt(sel,'','Choose a Word label');
            for(const v of vs)opt(sel,v.title,v.title+' (Word T'+v.table+' r'+v.row+')');
            sel.value=profile.labels[k]??'';
            sel.onchange=()=>{put('labels',k,sel.value,null,true);invalidate();};
            l.append(sel);labels.append(l);
        }
        if(profile.consolidate)box.append(labels);
        const save=make('button','Save approved boltset profile'), restore=make('button','Reuse saved boltset profile');
        save.type=restore.type='button';
        save.onclick=()=>{
            try{
                const approved={authorityVersion:2,short:profile.short,codes:profile.codes,lengths:profile.lengths,labels:profile.labels,evidence:profile.evidence,reviewHolds:profile.reviewHolds,reviewChoices:profile.reviewChoices};
                localStorage.setItem(savedKey,JSON.stringify(approved));restore.disabled=false;status.textContent='Saved for this exact Word document and revision.';
            }catch{status.textContent='Could not save this profile on this browser.';}
        };
        try{restore.disabled=!localStorage.getItem(savedKey);}catch{restore.disabled=true;}
        restore.onclick=()=>{
            try{
                const raw=JSON.parse(localStorage.getItem(savedKey)||'null');
                if(!raw)return;
                const saved=CapsFamily.savedCompactProfile(raw);
                if(saved.reviewHolds&&!profile.reviewHolds)profile.reviewHolds=Object.fromEntries(Object.entries(saved.reviewHolds)
                    .filter(([mm,hold])=>/^[1-9]\d{0,4}$/.test(mm)&&hold===true&&!profile.lengths[mm]&&!profile.touched[evidenceKey('lengths',mm)]));
                if(saved.reviewChoices&&!profile.reviewChoices)profile.reviewChoices=Object.fromEntries(Object.entries(saved.reviewChoices)
                    .filter(([mm,chosen])=>/^[1-9]\d{0,4}$/.test(mm)&&chosen===true&&!profile.lengths[mm]&&!profile.touched[evidenceKey('lengths',mm)]&&CapsFamily.boltInch(saved.lengths?.[mm])));
                for(const [field,items] of Object.entries({short:{short:saved.short},codes:saved.codes,lengths:saved.lengths,labels:saved.labels}))
                    for(const [key,value] of Object.entries(items??{}))
                        {
                            const evidence=saved.evidence?.[evidenceKey(field,key)];
                            if(typeof value==='string'&&value&&!get(field,key)&&!profile.touched[evidenceKey(field,key)])put(field,key,value,evidence);
                        }
                invalidate();renderEditor();
                if(saved.quarantined){const alert=make('p',saved.quarantined+' legacy bolt values need an independent source before reuse.');alert.setAttribute('role','status');document.querySelector('[data-resolve="bolt-profile"]')?.append(alert);}
            }catch{status.textContent='Could not read the saved profile.';}
        };
        box.append(save,restore,status);parent.append(box);
    }
    function download(name,data,type){
        const url=URL.createObjectURL(new Blob([data],{type})),a=make('a');
        a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
    const batchRun=el('family-batch-run'), batchStatus=el('family-batch-status'), batchResults=el('family-batch-results');
    function invalidateBatch(){
        ++batchEpoch;
        const invalidated=!!batch||batchResults.hasChildNodes()||(batchRun.disabled&&!!source);
        if(!source){previousBatch=null;branchReview=null;}
        batch=null;batchResults.replaceChildren();batchRun.disabled=!source;
        batchStatus.textContent=!source?'Convert a Word document in Step 1 first.':
            invalidated?'Batch cleared. Run again with the current settings. Unchanged families can be reused.':'Uses the current settings in each subtab.';
    }
    const batchLabels={ready:'Ready',review:'Needs review',input:'Needs input',empty:'No rows to export',
        absent:'No matching source',unsupported:'Not supported yet',failed:'Failed'};
    function renderBatchResolver(run,host){
        const section=make('section');
        section.className='family-review';section.setAttribute('aria-label','Resolve and export');
        section.append(make('h3','Resolve & Export'),make('p',run.combined.accepted.length+' rows ready for this CSV. Workbook comparison is separate and never blocks a download.'));
        const groups=new Map(), add=(category,entry,kind,item)=>{
            if(!groups.has(category))groups.set(category,new Map());
            const bucket=groups.get(category), key=(kind==='Corrosion precision'?'class':entry.family)+'|'+kind;
            if(!bucket.has(key))bucket.set(key,{entry,kind,items:[]});
            bucket.get(key).items.push(item);
        };
        function goAudit(focus){
            if(!el('family-verify').hidden)renderVerify();else openPage('verify');
            const target=typeof focus==='string'?el(focus):focus?.();
            if(target){if(!target.matches('input,select,button,[tabindex]'))target.tabIndex=-1;target.focus();}
        }
        const targetFor=(family,kind)=>{
            if(kind==='Branch schedules')return goAudit(()=>el('branch-schedule-form')?.querySelector('input'));
            if(kind==='Corrosion precision')return reviewFamily(family,null,'[id="family-precision"]');
            if(kind==='Run-range expansion')return reviewFamily(family,null,'[data-resolve="range-preview"]');
            if(kind==='Schedule table')return reviewFamily(family,null,'[data-resolve="schedule"]');
            if(kind==='Instrument boltsets')return reviewFamily(family,null,'[data-resolve="instrument-boltsets"] summary');
            if(kind==='Boltset variant codes')return reviewFamily(family,null,'[data-resolve="bolt-code"]');
            if(kind==='Word studbolt definition')return reviewFamily(family,null,'[data-resolve="bolt-profile"] input');
            if(kind==='Grouped bolt labels')return reviewFamily(family,null,'[data-resolve="bolt-labels"] summary');
            if(kind==='Nominal bolt lengths')return reviewFamily(family,null,'[data-resolve="bolt-lengths"] input');
            return reviewFamily(family);
        };
        for(const e of run.entries){
            const r=e.result;
            if(e.state==='unsupported'||e.state==='failed')
                add('Source review',e,e.state==='unsupported'?'Not supported by this exporter':'Family export failed',{reason:e.message});
            if(!r)continue;
            for(const item of r.issues){
                const reason=item.reason??'', code=item.code;
                const kind=code==='branch-schedule-input'?'Branch schedules':
                    code==='class-inch-precision'?'Corrosion precision':
                    code==='bolt-label-input'?'Grouped bolt labels':
                    code==='instrument-boltset-input'?'Instrument boltsets':
                    /explicit expansion/.test(reason)?'Run-range expansion':
                    /choose .*schedule|select .*schedule|unique schedule/i.test(reason)&&!e.selection?.scheduleId?'Schedule table':
                    /^Enter (?:a unique CAPS variant code|distinct CAPS codes)/.test(reason)?'Boltset variant codes':
                    /^Enter the exact Word studbolt/.test(reason)?'Word studbolt definition':null;
                add(kind?'Needs input':'Source review',e,kind??({
                    'valve-alphanumeric-identifier':'Alphanumeric valve IDs',
                    'thermowell-short-code-unresolved':'Unconfirmed thermowell codes',
                    'class-corrosion':'Corrosion allowance missing from Word',
                    'class-rating':'Rating missing from Word'
                }[code]??reason),kind==='Corrosion precision'?{...item,affected:r.waitingForClass.length,familyTitle:e.title}:item);
            }
            if(CapsFamily.isBoltFamily(e.family))for(const row of r.accepted.filter(x=>x.cells[24]==null))
                add('Needs input',e,'Nominal bolt lengths',{...row.at,reason:(row.derived?.boltLengthIn?.rule??'Column Y is blank')+'; Word diameter and mm length are retained.',source:row.derived?.boltLengthIn?.millimetres});
            for(const x of r.excluded)add('Excluded or unlisted',e,x.code==='no-mesc-listed'?'No MESC listed':'Other excluded source cells',x);
        }
        for(const x of run.combined.conflicts)for(const source of x.sources)
            add('Source review',run.entries.find(e=>e.family===source.family)??{family:source.family,title:source.family},
                'Conflicting export values',{...source.at,reason:'Consolidation withheld a conflicting result.'});
        for(const category of ['Needs input','Source review','Excluded or unlisted']){
            const types=groups.get(category);
            const group=make('details');
            group.open=category==='Needs input'&&!!types?.size;
            group.append(make('summary',category+(types?.size?' · '+types.size+' groups':' · none')));
            for(const {entry,kind,items} of types?.values()??[]){
                const d=make('details'), count=kind==='Corrosion precision'?items.reduce((n,x)=>n+x.affected,0):items.length;
                const unit=category==='Excluded or unlisted'?' source cells':kind==='Run-range expansion'?' source range entries':
                    kind==='Nominal bolt lengths'?' exportable rows with blanks':items[0].affected!=null?' otherwise exportable rows':' findings';
                d.append(make('summary',(kind==='Corrosion precision'?'Piping class':entry.title)+' · '+kind+' · '+count+unit));
                if(kind==='Branch schedules'&&entry.result?.branchScheduleNeeds.length){
                    const active=entry.result.branchScheduleNeeds.filter(g=>g.rows.some(r=>!r.expanded)||entry.selection?.expandRanges);
                    d.append(make('p',active.length+' schedule inputs affect the currently selected rows. The form also lists schedules needed only if run-range expansion is enabled.'));
                }
                if(category==='Needs input'){
                    const b=make('button','Open '+kind.toLowerCase());b.type='button';b.onclick=()=>targetFor(entry.family,kind);d.append(b);
                }
                if(category!=='Excluded or unlisted'){
                    const list=make('ul');
                    for(const x of items){
                        const li=make('li',(x.table?'Word Table '+x.table+(x.row?', row '+x.row:'')+': ':'')+(x.familyTitle?x.familyTitle+' · '+x.affected+' otherwise exportable rows. ':'')+(x.reason??kind)+' ');
                        const fact=x.source??x.notExported?.[0];
                        if(fact?.id)wordLink(li,fact,'Open Word source');
                        else if(x.table){
                            const b=make('button','Open source table');b.type='button';b.onclick=()=>reviewFamily(entry.family,x.table);li.append(b);
                        }
                        list.append(li);
                    }
                    d.append(list);
                }
                group.append(d);
            }
            section.append(group);
        }
        const workbook=make('details');
        workbook.append(make('summary',reference?'Workbook comparison · does not change CSV':'Workbook comparison · no reference loaded'));
        if(reference){
            const selectedClass=el('family-reference-class').value;
            for(const e of run.entries.filter(e=>e.result)){
                const m=compareWorkbook(e.result,selectedClass);
                if(!m.matched&&!m.referenceOverlaps&&!m.conflicts.length&&!m.missing.length&&!m.outsideSelection?.length&&!m.extra.length&&!m.invalid.length)continue;
                const comparedLabel=e.title+': '+(m.referenceOnly?'reference only, '+m.referenceOverlaps+' overlapping keys; 0 validated; ':m.matched+' matched keys; ')+m.conflicts.length+' conflicts, '+m.missing.length+' reference-only, '+m.extra.length+' export-only'+
                    (m.outsideSelection?' · '+m.outsideSelection.length+' outside selected scope':'')+
                    (m.invalid.length?', '+m.invalid.length+' invalid or outside selected class/revision':'')+
                    (Object.keys(m.revisionDifferences).length?' · revision differs':'');
                workbook.append(make('p',comparedLabel+'.'));
            }
        }
        const b=make('button',reference?'Open workbook comparison':'Load reference in Audit');b.type='button';
        b.onclick=()=>goAudit(reference?'family-comparison':'family-reference');workbook.append(b);section.append(workbook);
        host.replaceChildren(section);
    }
    function appendDraftDownloads(host,draft,prefix,isCurrent,status){
        const panel=make('section');
        panel.setAttribute('aria-label','Draft CAPS export');
        panel.append(make('p',draft.additional+' additional '+(draft.additional===1?'row has':'rows have')+
            ' a branch schedule missing in Word. Draft only: columns S and T are blank for those rows. Do not import this file.'));
        for(const format of ['csv','xlsx']){
            const button=make('button','Download draft CAPS '+format.toUpperCase());button.type='button';
            button.onclick=async()=>{
                try{
                    if(!isCurrent())return;
                    const data=await CapsTypedExport[format](draft);
                    if(!isCurrent())return;
                    const name=prefix+'-CAPS-DRAFT-do-not-import.'+format;
                    download(name,data,format==='csv'?'text/csv;charset=utf-8':
                        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                    status.textContent='Downloaded draft: '+draft.accepted.length+' rows, including '+draft.additional+' with blank branch schedules.';
                }catch(error){if(isCurrent())status.textContent=error.message;}
            };
            panel.append(button);
        }
        host.append(panel);
    }
    function renderBatch(){
        const run=batch, table=make('table'), tr=make('tr');
        for(const name of ['Subtab','CSV rows','Issues','Result']){
            const h=make('th',name);h.scope='col';tr.append(h);
        }
        table.append(tr);
        const details=make('details'), notes=make('ul');
        details.append(make('summary','Review issues and exclusions'),notes);
        const byFamily=new Map();
        for(const row of run.combined.accepted)byFamily.set(row.family,(byFamily.get(row.family)??0)+1);
        const collisionCounts=new Map();
        for(const conflict of run.combined.conflicts){
            for(const family of new Set(conflict.sources.map(x=>x.family)))collisionCounts.set(family,(collisionCounts.get(family)??0)+1);
            notes.append(make('li','Conflicting CSV values; group omitted: '+conflict.sources.map(x=>
                x.family+' Table '+x.at.table+' row '+x.at.row).join(' / ')));
        }
        for(const entry of run.entries){
            const row=make('tr'), link=make('button',entry.title);
            link.type='button';
            link.onclick=()=>reviewFamily(entry.family);
            const name=make('td');name.append(link);
            const result=entry.result, blocked=result?.waitingForClass.length??0;
            const missingInches=entry.inchBlanks??0, collisionCount=collisionCounts.get(entry.family)??0;
            const issues=(result?.issues.length??0)+collisionCount;
            const label=collisionCount&&entry.state==='ready'?'Needs review':batchLabels[entry.state];
            row.append(name,make('td',byFamily.get(entry.family)??0),make('td',issues),
                make('td',label+(blocked?' · '+blocked+' rows waiting':'')+(missingInches?' · '+missingInches+' blank inch lengths':'')));
            table.append(row);
            if(entry.message)notes.append(make('li',entry.title+': '+entry.message));
            for(const issue of result?.issues??[]){
                const item=make('li'), locator=make('button',entry.title+(issue.table?' · Table '+issue.table:'')+
                    (issue.row?' row '+issue.row:'')+(issue.column?' column '+issue.column:''));
                locator.type='button';locator.onclick=()=>reviewFamily(entry.family,issue.table);
                item.append(locator,' '+issue.reason);notes.append(item);
            }
            if(result?.excluded.length)notes.append(make('li',entry.title+': '+result.excluded.length+' excluded or unlisted cells (see audit).'));
        }
        if(run.combined.duplicates.length)notes.append(make('li',run.combined.duplicates.length+' identical row groups combined; all source locations retained.'));
        const scroll=make('div');scroll.className='family-scroll';scroll.append(table);
        const csvButton=make('button',run.partial?'Download partial CSV':'Download consolidated CAPS CSV');
        const auditButton=make('button','Download batch audit');
        csvButton.type=auditButton.type='button';csvButton.disabled=!run.combined.accepted.length;
        csvButton.onclick=async()=>{
            try{
                const data=CapsTypedExport.csv(run.combined), sha256=await XYInventory.hash(data);
                if(batch!==run)return;
                const name=run.classId+'-'+run.revision+(run.partial?'-partial':'')+'-consolidated-CAPS.csv';
                download(name,data,'text/csv;charset=utf-8');
                run.output={name,sha256,rows:run.combined.accepted.length};
                batchStatus.textContent='Downloaded '+name+' ('+run.output.rows+' rows).';renderVerify();
            }catch(error){if(batch===run)batchStatus.textContent=error.message;}
        };
        auditButton.onclick=()=>{
            if(batch===run)download('CAPS-batch-audit.json',JSON.stringify(run,null,2),'application/json');
        };
        const resolver=make('div');resolver.id='family-batch-resolver';
        // Keep ready downloads visible even if excluded source or reference differences remain.
        batchResults.replaceChildren(resolver,csvButton,auditButton,scroll,details);
        const draft=CapsFamily.draftExport(run.entries,run.combined);
        if(draft)appendDraftDownloads(batchResults,draft,run.classId+'-'+run.revision+'-consolidated',
            ()=>batch===run,batchStatus);
        batchStatus.textContent=run.combined.accepted.length+' CSV rows across '+byFamily.size+' subtabs. '+
            (run.partial?'Partial: see statuses and audit for excluded or incomplete work.':'All detected mapping work is ready.')+
            ' Rechecked '+run.rechecked+' subtabs; reused '+run.reused+' unchanged.';
    }
    batchRun.onclick=async()=>{
        if(!source||batchRun.disabled)return;
        const epoch=++batchEpoch, currentSource=source, currentDiscovery=discovery, inches=classInchesPlaces;
        const currentPolicy=classicExportPolicy();
        const prior=previousBatch?.source===currentSource&&previousBatch.inches===inches?previousBatch.entries:new Map();
        const nextCache=new Map();
        let rechecked=0,reused=0;
        const ordered=[...root.querySelectorAll('[data-caps-family]')].map(button=>{
            const family=button.dataset.capsFamily;
            return {family,title:button.textContent,selection:CapsFamily.families[family]?
                structuredClone(selections.get(family)??initial(family)):null};
        });
        batch=null;batchResults.replaceChildren();batchRun.disabled=true;
        const entries=[];
        try{
            for(const [i,entry] of ordered.entries()){
                const {family,selection}=entry, signature=JSON.stringify(selection);
                const cached=prior.get(family);
                if(cached?.signature===signature){
                    entries.push(cached.entry);nextCache.set(family,cached);reused++;continue;
                }
                const keep=value=>{entries.push(value);if(value.state!=='failed')nextCache.set(family,{signature,entry:value});};
                rechecked++;
                batchStatus.textContent='Checking '+(i+1)+' of '+ordered.length+': '+entry.title;
                await new Promise(resolve=>setTimeout(resolve,0));
                if(epoch!==batchEpoch)return;
                if(!selection){keep({...entry,state:'unsupported',message:'No source-backed exporter is wired for this subtab.'});continue;}
                if(!currentDiscovery.matrices[family].length&&!(family==='standard'&&currentDiscovery.instrumentBolts?.length)&&
                    !currentDiscovery.discoveryIssues.some(x=>x.family===family)){
                    keep({...entry,state:'absent',message:'No matrix matched this subtab’s supported layouts.'});continue;
                }
                try{
                    const result=CapsFamily.map(currentSource,currentDiscovery,family,selection,inches,currentPolicy);
                    // A serialization failure stays local to this family; other valid exports survive.
                    if(family==='lap'&&result.revision!==currentSource.classIdentity?.classRevision){
                        keep({...entry,state:'review',message:'Lap Joint export revision differs from the Word revision used for this batch. Download its separate CSV.'});continue;
                    }
                    if(result.accepted.length)CapsTypedExport.csv(result);
                    const inchBlanks=CapsFamily.isBoltFamily(family)?result.accepted.filter(r=>r.cells[24]==null).length:0;
                    const needsInput=result.waitingForClass.length||result.issues.some(x=>x.scope==='class')||
                        result.issues.some(x=>['branch-schedule-input','instrument-boltset-input'].includes(x.code))||
                        (!selection.scheduleId&&result.issues.some(x=>x.reason.includes('unique schedule')))||
                        result.issues.some(x=>/explicit expansion|Enter a unique CAPS variant code|Enter distinct CAPS codes|Enter the exact Word studbolt/i.test(x.reason));
                    const state=needsInput?'input':result.issues.length||inchBlanks?'review':result.accepted.length?'ready':'empty';
                    keep({...entry,state,inchBlanks,result});
                }catch(error){keep({...entry,state:'failed',message:error.message});}
            }
            const combined=CapsFamily.consolidate(entries);
            batch={schema:'caps-family-batch/v1',classId:currentSource.classIdentity?.classId??null,
                revision:currentSource.classIdentity?.classRevision??null,wordSha:currentSource.revision,
                htmlSha:currentSource.htmlSha256,inchesPlaces:inches,exportPolicy:currentPolicy,entries,combined,rechecked,reused,
                partial:!!(combined.conflicts.length||entries.some(x=>!['ready','absent','empty'].includes(x.state)))};
            previousBatch={source:currentSource,inches,entries:nextCache};renderBatch();renderVerify();
        }catch(error){batchStatus.textContent=error.message;}
        finally{if(epoch===batchEpoch)batchRun.disabled=!source;}
    };
    function reviewFamily(family,tableNumber,target){
        const tab=root.querySelector('[data-caps-family="'+family+'"]');
        if(!tab)return;
        if(tab.parentElement.tagName==='DETAILS')tab.parentElement.open=true;
        activeFamily=family;
        if(sourceSetupFamilies.has(family)&&(target==='[data-resolve="schedule"]'||tableNumber!=null))sourceStages.set(family,'sources');
        else if(sourceSetupFamilies.has(family)&&target)sourceStages.set(family,'mapping');
        openPage('caps');el('family-heading').focus();
        if(target){
            const field=el('family-editor').querySelector(target);
            if(field){if(field.closest('details'))field.closest('details').open=true;field.focus();}
        }
        if(tableNumber!=null){
            const preview=[...el('family-editor').querySelectorAll('[data-batch-source-table]')]
                .find(node=>node.dataset.batchSourceTable===String(tableNumber));
            if(preview){
                if(preview.tagName==='DETAILS')preview.open=true;
                else if(family==='valves'){preview.closest('details').open=true;preview.querySelector('details').open=true;}
                preview.querySelector('summary')?.focus();
            }
        }
    }
    const auditView=()=>pipelineCache??(pipelineCache=CapsPipelineAudit.build({run:currentRun,source,batch,results,outputs,admissionError:pipelineAdmissionError}));
    const pipelinePageSize=35;
    const wordLink=(node,fact,label='Open Word source audit')=>{
        if(!fact?.id)return;
        const receipt=currentRun?.report;
        if(!receipt)return;
        const original=source?.ledger.get(fact.id)??fact;
        const openAudit=()=>{node.closest('dialog[data-definition-dialog]')?.close();openPage('source');WordPreservationUI.focusOccurrence(original);};
        const b=make('button',label);b.type='button';b.onclick=()=>{
            if(label==='Open Word source audit')openAudit();
            else WordPreservationUI.previewOccurrence(original,openAudit);
        };
        node.append(b);
    };
    function renderBoltsetSources(parent,family,selected,invalidate,runReview){
        const card=make('section');card.className='family-word-sources';
        const labelName=family==='coated'?'Coated Boltset':'Standard Boltset';
        card.setAttribute('aria-label',labelName+' Source Setup');
        const matrices=discovery.matrices[family], summary=make('p');
        summary.setAttribute('role','status');
        const update=()=>summary.textContent=selected.matrixIds.length+' of '+matrices.length+' Word assemblies selected';
        card.append(make('h4','1. Source Setup'),summary,
            make('p','Choose whole Word assemblies. Their heading, DN, bolt count, diameter, length and MESC stay together. Applies to this CSV and batch export.'));
        const definitions=contextTables(family);
        if(family==='standard')card.append(make('p','Instrument assembly confirmations are separate and are not changed by this selection.'));
        if(!matrices.length)card.append(make('p','No supported '+labelName+' assembly was found in Word.'));
        for(const m of matrices){
            const assembly=make('fieldset');assembly.className='family-instrument-bolt';
            assembly.append(make('legend',m.title));
            const label=make('label'), pick=make('input');pick.type='checkbox';pick.checked=selected.matrixIds.includes(m.id);
            label.append(pick,' Include '+m.title+' (Word Table '+m.number+')');assembly.append(label);
            const body=discovery.tables.get(m.id).slice(m.start);
            const links=make('p','Heading Table '+m.titleTable+' | Columns Table '+m.headerTable+' | '+body.length+' data rows ');
            wordLink(links,m.titleFact,'Word assembly heading');wordLink(links,m.headers[0],'Word column headings');
            for(const d of definitions.filter(x=>x.section===m.section&&(!m.definitionIds||m.definitionIds.includes(x.id)))){
                const fact=discovery.tables.get(d.id)?.find(row=>/^Studbolt with nuts$/i.test(row[1]?.text??''))?.[0]?.fact;
                wordLink(links,fact,'Word studbolt definitions (Table '+d.number+')');
            }
            assembly.append(links);
            const details=make('details');details.dataset.batchSourceTable=m.number;
            details.append(make('summary','Preview Word Table '+m.number));
            const scroll=make('div'), table=make('table'), head=make('tr');scroll.className='family-scroll';
            for(const h of ['Pipe DN','Bolt count','Bolt diameter (in)','Bolt length (mm)','MESC','Word source']){
                const th=make('th',h);th.scope='col';head.append(th);
            }
            table.append(head);
            for(const [i,row] of body.entries()){
                const tr=make('tr');for(const col of [0,1,2,4,5])tr.append(make('td',row[col]?.text??''));
                const jump=make('td');wordLink(jump,row[5]?.fact,'Word row '+(m.start+i+1));tr.append(jump);table.append(tr);
            }
            scroll.append(table);details.append(scroll);assembly.append(details);card.append(assembly);
            pick.onchange=()=>{
                selected.matrixIds=matrices.filter(t=>t.id===m.id?pick.checked:selected.matrixIds.includes(t.id)).map(t=>t.id);
                update();invalidate();
                if(selected.compactBolt)renderEditor();
                runReviewAfterScopeChange();
            };
        }
        function runReviewAfterScopeChange(){
            if(selected.compactBolt){
                parent.querySelector('button[data-bolt-review]')?.click();
            }else runReview();
        }
        update();parent.append(card,make('h4','2. Customize mapping'));
    }
    function renderThermowellCard(card,result,selected,invalidate,runReview){
        card.replaceChildren(make('h4','Word sources and short codes'));
        if(!result?.thermowellReview?.length){
            card.append(make('p','Review mapped rows to see each length, MESC, and its Word evidence.'));
            return ()=>{};
        }
        const data=result.thermowellReview;
        card.append(make('p',data.length+' variants | '+data.filter(x=>!x.short&&!x.input&&!x.automaticGeneric).length+
            ' need review. Workbook comparison never fills a short code.'));
        if(data.some(x=>x.genericProposal&&!x.automaticGeneric&&!x.input)){
            const review=make('button','Review exact generic Word codes in MESC-first');review.type='button';
            review.onclick=()=>{mescFamily='thermowell';openPage('mesc');};card.append(review);
        }
        const workbook=make('button','Workbook comparison settings');workbook.type='button';
        workbook.onclick=()=>{openPage('verify');el(reference?'family-reference-class':'family-reference').focus();};
        card.append(make('p','For a workbook with a different class ID, choose that class in Audit before comparing.'),workbook);
        const lines=[];
        const list=make('div');list.className='family-scroll';
        for(const x of data){
            const group=make('fieldset');group.className='family-instrument-bolt';
            group.append(make('legend',x.length+' mm | DN '+x.at.dn+' | MESC '+x.mesc),
                make('p',x.short?'Word short code: '+x.short:x.input?'Approved input: '+x.input.code+' | '+x.input.reference:
                    x.automaticGeneric?'Automatic generic Word short code: '+x.genericProposal.code:
                    x.conflicting?'Conflicting Word definitions. Correct the source before exporting.':'No length-specific Word short code.'));
            const evidence=make('p','Word Table '+x.at.table+', row '+x.at.row+' ');
            wordLink(evidence,x.titleFact,'Word heading');wordLink(evidence,x.stemLength,'Word length');
            wordLink(evidence,x.codeFact,'Word MESC');wordLink(evidence,x.definitionFact??x.genericProposal?.codeSource,'Word short code');
            wordLink(evidence,x.materialFact,'Word material');group.append(evidence);
            const difference=make('p');difference.hidden=true;group.append(difference);lines.push([x,difference]);
            if(x.id){
                const input=(label,value,max)=>{
                    const wrap=make('label',label+' '), node=make('input');node.type='text';node.maxLength=max;
                    node.value=value??'';wrap.append(node);group.append(wrap);return node;
                };
                const code=input('Approved short code',x.input?.code,12);
                const ref=input('Approved source reference',x.input?.reference,240);
                const save=make('button','Confirm short code'), status=make('p');save.type='button';status.setAttribute('role','status');
                save.onclick=()=>{
                    if(!/^[A-Z0-9]{2,12}$/.test(code.value.trim())||!ref.value.trim()){
                        status.textContent='Enter a 2–12 character short code (uppercase letters or digits) and its approved source reference.';return;
                    }
                    (selected.thermowellInputs??={})[x.id]={confirmed:true,code:code.value.trim(),reference:ref.value.trim()};
                    invalidate();runReview();card.querySelector('h4')?.focus();
                };
                group.append(save);
                if(x.input){
                    const remove=make('button','Remove approval');remove.type='button';remove.onclick=()=>{
                        delete selected.thermowellInputs[x.id];invalidate();runReview();card.querySelector('h4')?.focus();
                    };group.append(remove);
                }
                group.append(status);
            }
            list.append(group);
        }
        card.querySelector('h4').tabIndex=-1;card.append(list);
        const refresh=match=>{
            for(const [x,n] of lines){
                const conflicts=(match?.conflicts??[]).filter(c=>c.at?.table===x.at.table&&c.at?.row===x.at.row)
                    .flatMap(c=>(c.differences??[]).filter(d=>d.field==='Short name').map(d=>
                        'Workbook row '+c.referenceRow+' lists '+d.reference+'; export retains '+d.source+'.'));
                n.textContent=conflicts.join(' ');n.hidden=!conflicts.length;
            }
        };
        if(reference)refresh(compareWorkbook(result,el('family-reference-class').value));
        return refresh;
    }
    function renderMiscWordSources(card,selected,result){
        const matrices=discovery.matrices.misc.filter(m=>selected.matrixIds.includes(m.id));
        const definitions=contextTables('misc').filter(d=>selected.contextIds.includes(d.id));
        const factAt=(id,row=0,col=0)=>{
            const cell=discovery.tables.get(id)?.[row]?.[col];
            return cell?.headingFact??cell?.fact;
        };
        const tableLink=(item,id,number,role,row=0,col=0)=>
            wordLink(item,factAt(id,row,col),'Open Word Table '+number+' '+role);
        card.replaceChildren(make('h4','Word sources'),make('p','Standard Miscellaneous plus supported socket-welded plug bossets with exact Word evidence.'));
        const list=make('ul');card.append(list);
        for(const m of matrices){
            const item=make('li','MESC matrix: Table '+m.number+' | DN header: Table '+(m.headerTable??m.number)+'. ');
            tableLink(item,m.id,m.number,'matrix');
            tableLink(item,m.headerId??m.id,m.headerTable??m.number,'DN header',1,2);
            const applicable=definitions.filter(d=>d.section===m.section&&d.dialect===m.dialect&&
                (!m.definitionIds||m.definitionIds.includes(d.id)));
            item.append(make('p',applicable.length?'Eligible component definitions: '+applicable.map(d=>'Table '+d.number).join(', ')+'.':
                'No eligible component definition table selected.'));
            for(const d of applicable)tableLink(item,d.id,d.number,'definitions');
            list.append(item);
        }
        if(!matrices.length)list.append(make('li','No eligible Miscellaneous matrix selected.'));
        const requiresSchedule=matrices.some(m=>!m.dialect&&discovery.tables.get(m.id).slice(m.start??2).some(row=>
            CapsFamily.miscSchedule(row[0]?.text)===true&&row.slice(2).some(c=>c.text?.trim()&&c.text.trim()!=='-')));
        const schedule=schedulesFor('misc').find(s=>s.id===selected.scheduleId);
        const scheduled=result?.accepted.filter(r=>r.cells[16]!=null).length;
        const status=make('li',!matrices.length?'Schedule applicability requires a selected matrix.':requiresSchedule?
            (schedule?'Schedule source: Table '+schedule.number+'. Only schedule-dependent items use it.':
                'Schedule source not selected. Schedule-dependent rows stay out of the CSV.')+
                (scheduled===undefined?'':' '+scheduled+' reviewed rows use a schedule.'):
            'No schedule needed for the selected layout. Schedule cells stay blank.');
        if(requiresSchedule&&schedule)tableLink(status,schedule.id,schedule.number,'schedule',schedule.start);
        list.append(status);
        const details=new Map();
        for(const r of result?.accepted??[])for(const detail of r.fields.find(f=>f.index===28)?.supporting??[]){
            if(!detail.source?.id)continue;
            const entry=details.get(detail.source.id)??{source:detail.source,rows:new Set()};
            entry.rows.add(r.key);details.set(detail.source.id,entry);
        }
        if(details.size){
            const evidence=make('ul');
            for(const {source,rows} of details.values()){
                const item=make('li',rows.size+' mapped '+(rows.size===1?'row refers':'rows refer')+' to this gasket detail. ');
                wordLink(item,source,'Open gasket detail in Word: '+WordPreservationUI.sourceLocation(source));
                evidence.append(item);
            }
            card.append(make('p','Gasket material continuations are included in column AC; exact source links are retained in the audit.'),evidence);
        }else if(!result&&matrices.some(m=>m.dialect))card.append(make('p','Review mapped rows to see any exact gasket evidence links.'));
        return requiresSchedule;
    }
    function renderReducingHeaders(parent,selected){
        let panel=parent.querySelector('[data-reducing-headers]');
        if(!panel){
            panel=make('section');panel.dataset.reducingHeaders='';parent.prepend(panel);
        }
        const matrices=discovery.matrices.reducing.filter(m=>selected.matrixIds.includes(m.id));
        panel.replaceChildren(make('h4','Detected from Word'),make('p',matrices.length?
            'Recognized layouts fill the column mapping. Change the included tables below if needed.':
            'No supported matrix selected. Columns are not guessed.'));
        if(!matrices.length)return;
        const list=make('ul');
        const letter=n=>{let label='';for(let i=n+1;i>0;i=Math.floor((i-1)/26))label=String.fromCharCode(65+(i-1)%26)+label;return label;};
        for(const m of matrices){
            const cols=m.kind==='pair'?[['Run DN',m.run],['Branch DN',m.branch]]:
                [['Branch DN',m.branch],['Run min DN',m.min],['Run max DN',m.max]];
            const item=make('li','Table '+m.number+' · '+cols.map(([name,i])=>name+' '+letter(i)).join(' · ')+
                ' · MESC: '+m.components.map((name,i)=>name+' '+letter(m.first+i)).join(', '));
            const header=discovery.tables.get(m.id)?.[0]?.[cols[0][1]];
            wordLink(item,header?.headingFact??header?.fact,'Open Word header for Table '+m.number);list.append(item);
        }
        panel.append(list);
    }
    function renderBranchSchedules(){
        const host=el('pipeline-branch-schedules');
        host.hidden=true;host.replaceChildren();
        if(el('family-verify').hidden||!source?.classIdentity||!discovery.matrices.reducing.some(
            m=>m.dialect==='split-branch-ranges/v1'))return;
        const selected=selections.get('reducing')??initial('reducing');
        // List all available resolutions, without changing the user's range expansion setting.
        const signature=JSON.stringify([selected,classInchesPlaces,classicExportPolicy()]);
        if(branchReview?.source!==source||branchReview.signature!==signature)
            branchReview={source,signature,groups:CapsFamily.map(source,discovery,'reducing',
                {...selected,expandRanges:true},classInchesPlaces,classicExportPolicy()).branchScheduleNeeds};
        const groups=[...branchReview.groups];
        if(!groups.length)return;
        const form=make('form');form.id='branch-schedule-form';
        const heading=make('h4','Reducing Fittings: Resolve branch schedules');
        const intro=make('p','For '+source.classIdentity.classId+' Rev '+source.classIdentity.classRevision+
            '. Fill only values confirmed by an engineering reference. Blank inputs leave those rows out of the import-ready CSV; a separate draft keeps the schedule cells blank. '+
            'Entries apply only to this document and never replace a Word value.');
        const note=make('p');note.setAttribute('role','status');
        form.append(heading,intro);
        const controls=[];
        for(const g of groups.sort((a,b)=>a.component.localeCompare(b.component)||a.dn-b.dn)){
            const title=g.component+' branch DN '+g.dn;
            const box=make('fieldset');box.append(make('legend',title));
            const n=g.rows.filter(r=>r.expanded).length;
            const evidence=make('p',g.rows.length+' affected '+(g.rows.length===1?'row':'rows')+
                (n?' ('+n+' only with run-range expansion)':'')+' | Blank schedule: Word Table '+g.table+
                ', row '+g.row+', column 2.');
            wordLink(evidence,g.blankCell,'Open blank Word schedule cell');box.append(evidence);
            const affected=make('details'),list=make('ul');
            affected.append(make('summary','Show affected Word rows'));
            for(const r of g.rows){
                const row=make('li','Run DN '+r.at.dn+' × branch DN '+g.dn+' · Table '+r.at.table+
                    ', row '+r.at.row+', column '+r.at.column+(r.expanded?' (range only)':''));
                const fact=[...discovery.matrices.reducing].filter(m=>m.number===r.at.table&&selected.matrixIds.includes(m.id))
                    .map(m=>discovery.tables.get(m.id)?.[r.at.row-1]?.[r.at.column-1]?.fact).find(f=>f?.id);
                wordLink(row,fact);list.append(row);
            }
            affected.append(list);box.append(affected);
            const schedule=make('input');schedule.type='text';schedule.maxLength=4;schedule.size=7;
            schedule.value=g.input?.value??'';
            const reference=make('input');reference.type='text';reference.maxLength=240;reference.size=35;
            reference.value=g.input?.reference??'';
            const a=make('label',title+' schedule '),b=make('label',title+' engineering reference ');
            a.append(schedule);b.append(reference);box.append(a,b);form.append(box);
            controls.push({g,schedule,reference});
        }
        const apply=make('button','Apply confirmed branch schedules');apply.type='submit';
        const go=make('button','Go to Reducing Fittings');go.type='button';go.onclick=()=>reviewFamily('reducing',null,'[data-resolve="range-preview"]');
        form.append(apply,' ',go,note);
        form.onsubmit=event=>{
            event.preventDefault();
            const next={...selected.branchSchedules};
            for(const {g,schedule,reference} of controls){
                const value=schedule.value.trim().toUpperCase(), ref=reference.value.trim();
                if(!value&&!ref){delete next[g.key];continue;}
                if(!CapsFamily.scheduleToken(value)){
                    note.textContent='Enter a numeric schedule (for example, 40 or 40S), or clear both fields.';
                    schedule.focus();return;
                }
                if(!ref){note.textContent='Add the engineering reference for this branch schedule.';reference.focus();return;}
                next[g.key]={value,reference:ref};
            }
            selections.set('reducing',{...selected,branchSchedules:next});
            results.delete('reducing');outputs.delete('reducing');invalidateBatch();renderVerify();
            const updated=el('branch-schedule-form');
            updated?.querySelector('[role="status"]').replaceChildren(
                'Entries saved for this document. Rerun Reducing Fittings or the batch before downloading.');
            updated?.querySelector('button[type="submit"]').focus();
        };
        host.append(form);host.hidden=false;
    }
    function renderPipeline(){
        if(el('family-verify').hidden)return;
        const audit=auditView(), {labels,action,title}=CapsPipelineAudit;
        const scope=el('pipeline-filter').value,q=el('pipeline-search').value.trim().toLowerCase();
        const stageButtons=[...root.querySelectorAll('[data-pipeline-stage]')];
        for(const b of stageButtons)b.setAttribute('aria-pressed',String(b.dataset.pipelineStage===pipelineStage));
        el('pipeline-context').textContent=currentRun?
            (audit.classId?'Class '+audit.classId+' | Rev '+audit.revision+' | ':'')+
            audit.totals.wordOccurrences+' Word occurrences, '+audit.totals.wordResources+' resources | '+
            (pipelineAdmissionError?'CAPS could not read HTML':batch?audit.totals.mappedBatchRows+' mapped batch rows':'Batch not run')+' | '+
            (audit.files.length?audit.files.map(x=>x.rows+' rows in '+x.scope+' CSV').join('; '):'No CSV download recorded')+
            '. Word occurrences and CAPS rows are different counts.':
            'Convert a DOCX in Step 1 to begin the audit.';
        el('pipeline-download').disabled=!currentRun;el('pipeline-word').disabled=!currentRun;
        const here=audit.items.filter(x=>x.stage===pipelineStage);
        const layoutEntries=here.filter(x=>x.layout), layoutPanel=el('pipeline-layout-notices');
        layoutPanel.hidden=!layoutEntries.length;layoutPanel.replaceChildren();
        if(layoutEntries.length){
            const panel=make('details');panel.open=scope.startsWith('layout-');
            panel.append(make('summary','Word layout only: '+layoutEntries.length+' raw entries'));
            panel.append(make('p','These are kept for traceability and do not need CAPS mapping. Page-number values are preserved as text; HTML does not recalculate them.'));
            for(const [type,label] of [['page-field','Page-number fields'],['note-separator','Note separators']]){
                const entries=layoutEntries.filter(x=>x.layout.type===type);
                if(!entries.length)continue;
                const b=make('button',label+' ('+new Set(entries.map(x=>x.layout.group)).size+
                    ' instances, '+entries.length+' raw entries)');
                b.type='button';b.onclick=()=>{el('pipeline-filter').value='layout-'+type;
                    el('pipeline-search').value='';pipelineOffset=0;renderPipeline();
                    el('pipeline-filter').focus();};
                panel.append(b);
            }
            layoutPanel.append(panel);
        }
        for(const o of el('pipeline-filter').options)if(o.value.startsWith('layout-'))
            o.hidden=o.disabled=pipelineStage!=='word';
        const rows=here.filter(x=>(scope==='all'||(scope==='action'&&action.has(x.state)&&!x.layout)||
            (x.layout&&scope==='layout-'+x.layout.type)||
            (scope==='excluded'&&['excluded','unlisted','outOfScope'].includes(x.state))||(scope==='exported'&&x.state==='exported'))&&
            (!q||[labels[x.state],x.reason,x.mesc,x.column,x.family&&title(x.family),x.file,x.key,x.id,
                x.at?.component,x.layout?.command,x.word?.text,x.word?.htmlText,x.word&&WordPreservationUI.sourceLocation(x.word),
                x.at?.table&&'table '+x.at.table,x.at?.row&&'row '+x.at.row,
                ...(x.fields??[]).map(f=>CapsFamily.columns[f.index]+' '+(f.value??''))]
                .some(v=>typeof v==='string'&&v.toLowerCase().includes(q))));
        pipelineOffset=Math.min(pipelineOffset,Math.max(0,Math.floor((rows.length-1)/pipelinePageSize)*pipelinePageSize));
        el('pipeline-count').textContent=labels[pipelineStage]+': '+rows.length+' of '+here.length+
            ' audit entries'+(rows.length?' | '+(pipelineOffset+1)+'–'+Math.min(pipelineOffset+pipelinePageSize,rows.length):'')+
            (pipelineStage==='csv'&&scope==='action'?' | Use All evidence to see ready rows.':'');
        el('pipeline-prev').disabled=pipelineOffset===0;el('pipeline-next').disabled=pipelineOffset+pipelinePageSize>=rows.length;
        const list=make('ol');
        for(const x of rows.slice(pipelineOffset,pipelineOffset+pipelinePageSize)){
            const li=make('li'), location=x.at?.table?'Table '+x.at.table+
                (x.at.row?', row '+x.at.row:'')+(x.at.column?', column '+x.at.column:''):
                x.word?WordPreservationUI.sourceLocation(x.word):'';
            const caption=[x.layout?'Word layout only':labels[x.state],x.layout?.command,x.family&&title(x.family),
                x.at?.component,location,x.column,x.mesc&&(x.at?.code==='valve-alphanumeric-identifier'?'Identifier ':'MESC ')+x.mesc,
                x.csvRow&&'CSV row '+x.csvRow,x.scope].filter(Boolean).join(' | ');
            li.append(make('strong',caption),make('p',x.stage==='word'&&x.word?WordPreservationUI.humanReason(x.word):x.reason));
            if(x.stage==='word'&&x.word?.text)li.append(make('p',x.word.text));
            if(x.state==='changed'&&typeof x.word?.htmlText==='string'&&x.word.htmlText!==x.word.text)
                li.append(make('p','In HTML: '+(x.word.htmlText||'(empty)')));
            if(x.layout){
                const technical=make('details');
                technical.append(make('summary','Raw Word evidence'),make('pre',x.word.xml??x.word.path));
                li.append(technical);
            }
            if(x.word)wordLink(li,x.word);
            else if(x.sources?.length)wordLink(li,x.sources[0]);
            if(x.family&&x.stage==='mapping'){
                const review=make('button','Open '+title(x.family));review.type='button';
                review.onclick=()=>reviewFamily(x.family,x.at?.table);li.append(review);
            }
            if(x.fields?.length||x.contributors?.length||x.versions?.length){
                const d=make('details');d.append(make('summary','Trace fields and sources'));
                d.addEventListener('toggle',()=>{
                    if(!d.open||d.childElementCount>1)return;
                    if(x.file)d.append(make('p',x.file+' | CSV record '+x.csvRow+' (header = row 1)'));
                    const trace=make('ul'), contributors=x.contributors?.length?x.contributors:[x];
                    for(const c of contributors){
                        if(c.at)d.append(make('p',title(c.family??x.family)+' | Table '+c.at.table+' row '+c.at.row));
                        for(const f of c.fields??[]){
                            const tag=f.basis==='unresolved'?' (not exported)':f.sources.length===0&&f.basis!=='rule'?
                                ' (source locator unavailable)':'';
                            const row=make('li',CapsFamily.columns[f.index]+': '+(f.value??'(blank)')+' | '+f.rule+tag);
                            for(const ref of f.sources)wordLink(row,ref,WordPreservationUI.sourceLocation(ref));
                            for(const detail of f.supporting??[]){
                                const note=make('p',detail.label+': '+detail.value);
                                wordLink(note,detail.source,WordPreservationUI.sourceLocation(detail.source));row.append(note);
                            }
                            trace.append(row);
                        }
                    }
                    if(x.versions?.length)d.append(make('pre',JSON.stringify(x.versions,null,2)));
                    d.append(trace);
                });
                li.append(d);
            }
            list.append(li);
        }
        el('pipeline-rows').replaceChildren(...(list.children.length?[list]:[make('p','Nothing matches this stage and filter.')]));
    }
    for(const b of root.querySelectorAll('[data-pipeline-stage]'))b.onclick=()=>{
        pipelineStage=b.dataset.pipelineStage;pipelineOffset=0;
        el('pipeline-filter').value=pipelineStage==='csv'?'all':'action';renderPipeline();
    };
    el('pipeline-filter').onchange=el('pipeline-search').oninput=()=>{pipelineOffset=0;renderPipeline();};
    el('pipeline-prev').onclick=()=>{pipelineOffset-=pipelinePageSize;renderPipeline();};
    el('pipeline-next').onclick=()=>{pipelineOffset+=pipelinePageSize;renderPipeline();};
    el('pipeline-workbook').onclick=()=>el('pipeline-workbook-heading').focus();
    el('pipeline-download').onclick=()=>{
        if(currentRun)download('CAPS-pipeline-audit.json',JSON.stringify({...auditView(),workbookComparison:comparison(),
            referenceSha:reference?.sha256??null},null,2),'application/json');
    };
    el('pipeline-word').onclick=async()=>{
        const run=currentRun, version=pipelineVersion, msg=el('pipeline-status');
        if(!run)return;
        try{
            const marked=await run.converted.capsHighlighted(CapsPipelineAudit.highlights(auditView()),run.report);
            if(run!==currentRun||version!==pipelineVersion)return;
            download(run.name+'-CAPS-pipeline-review.docx',marked.bytes,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
            msg.textContent=marked.counts.green+' green literal transfers | '+marked.counts.yellow+' yellow unresolved or awaiting export | '+
                marked.counts.magenta+' pink Word omissions. Other or uncertain runs are unmarked. '+
                'When a batch CSV is available, its trace takes precedence over individual previews.';
        }catch(error){if(run===currentRun&&version===pipelineVersion)msg.textContent=error.message;}
    };
    const verificationResults=()=>[
        ...results,
        ...(batch?.entries??[]).filter(e=>e.result&&!results.has(e.family)).map(e=>[e.family,e.result])
    ];
    // Compare against the entire workbook. Only an otherwise exportable exact Word
    // key is evidence that a workbook row is absent because of the selected scope.
    const unscopedWorkbookEvidence=new WeakMap();
    function compareWorkbook(result,selectedClass){
        let scopedOut=null;
        const valveScoped=result.family==='valves'&&(result.selection.valveDn!=null||
            result.selection.matrixIds.length!==discovery.matrices.valves.length);
        const boltScoped=CapsFamily.isBoltFamily(result.family)&&result.selection.matrixIds.length!==discovery.matrices[result.family].length;
        if(valveScoped||boltScoped||(result.family==='reducing'&&Object.keys(result.selection?.reducingScope??{}).length)){
            scopedOut=unscopedWorkbookEvidence.get(result);
            if(!scopedOut){
                const {reducingScope,valveDn,inchesPlaces,...selection}=result.selection;
                if(valveScoped||boltScoped)selection.matrixIds=discovery.matrices[result.family].map(m=>m.id);
                const unscoped=CapsFamily.map(source,discovery,result.family,selection,inchesPlaces,result.exportPolicy);
                const retained=new Set(result.accepted.map(r=>r.key));
                // Compact groups can change their representative when scoped.
                // Only physically deselected rows supply boltset exclusion evidence.
                const omitted=boltScoped?new Set(result.excluded.filter(x=>x.code===result.family+'-user-scope')
                    .map(x=>JSON.stringify([x.table,x.row,x.mesc]))):null;
                scopedOut=new Map(unscoped.accepted.filter(r=>!retained.has(r.key)&&
                    (!omitted||omitted.has(JSON.stringify([r.at.table,r.at.row,r.cells[26]]))))
                    .map(r=>[r.key,boltScoped?r:r.at]));
                unscopedWorkbookEvidence.set(result,scopedOut);
            }
        }
        return CapsFamilyVerify.compare(result,reference,selectedClass,scopedOut);
    }
    const comparison=()=>Object.fromEntries(reference?verificationResults().map(([k,v])=>[k,compareWorkbook(v,el('family-reference-class').value)]):[]);
    function renderVerify(){
        ++pipelineVersion;pipelineCache=null;el('pipeline-status').textContent='';renderPipeline();renderBranchSchedules();
        el('family-reference-scope').hidden=!reference||el('family-reference-class').options.length<2;
        const node=el('family-comparison');node.replaceChildren();
        const reviewed=verificationResults();
        if(!reviewed.length){node.append(make('p','Run the batch or review mapped rows in Tab 2 first.')); }
        const compared=comparison(), across=new Map();
        refreshThermowellWorkbook(compared.thermowell);
        const resolver=el('family-batch-resolver');
        if(batch&&resolver)renderBatchResolver(batch,resolver);
        for(const [family,r] of reviewed){
            const title=CapsFamily.families[family].title, out=results.has(family)?outputs.get(family):null, match=compared[family];
            node.append(make('h4',title));
            node.append(make('p',r.accepted.length+' exportable · '+r.issues.length+' issues · '+(out?'CSV downloaded':results.has(family)?'CSV not downloaded':'Batch mapping; see CSV export for consolidated status')));
            r.accepted.forEach(row=>{const found=across.get(row.key)||new Set();found.add(family);across.set(row.key,found);});
            if(!match)continue;
            if(match.outsideSelection)node.append(make('p','Full-workbook comparison: '+match.outsideSelection.length+
                ' otherwise exportable workbook rows are outside the selected scope. They are not counted as missing.'));
            if(match.scopedRelabels?.length)node.append(make('p',match.scopedRelabels.length+
                ' grouped bolt specifications remain under a different selected Word assembly label.'));
            if(match.classMapping)node.append(make('p','Reference only, not a validation pair: Word class '+match.classMapping.source+' → workbook class '+match.classMapping.reference+' (Rev '+match.classMapping.revision+').'));
            node.append(make('p',(match.referenceOnly?match.referenceOverlaps+' reference overlaps (0 validated) by ':match.matched+' matched by ')+(CapsFamily.isBoltFamily(family)?'Word variant title, pipe DN and MESC':family==='reducing'?'short name, run DN, branch DN and MESC':'short name, DN and MESC')+' · '+match.missing.length+' missing · '+match.extra.length+
                ' extra · '+match.conflicts.length+' conflicts · '+match.invalid.length+' invalid or other-class reference rows'+(family==='flanges'?' · '+match.otherScope.length+' Lap Joint rows reserved for their own tab':'')));
            if(family==='misc')node.append(make('p',match.otherScopeKinds.bolting+' boltset and '+
                match.otherScopeKinds.alternative+' deferred Alternative reference rows excluded; '+
                match.unclassified.length+' other OT rows not classified.'));
            for(const [rev,count] of Object.entries(match.revisionDifferences))
                node.append(make('p','Revision differs: DOCX '+r.revision+' vs reference '+rev+' ('+count+' matched rows). Source revision is retained.'));
            const notes=make('ul');
            if(match.unresolvedBoltLength?.length){
                node.append(make('p',match.unresolvedBoltLength.length+' matched by key but not fully verified: Bolt length (in) is blank in the CSV and present in the workbook.'));
                for(const r of match.unresolvedBoltLength)notes.append(make('li','Reference row '+r.referenceRow+
                    ': nominal inch length unavailable for '+r.lengthMm+' mm; workbook lists '+r.reference+'.'));
            }
            if(match.materialNotation?.length){
                node.append(make('p',match.materialNotation.length+' material grade spelling differences only. The CSV retains the Word spelling.'));
                for(const r of match.materialNotation)notes.append(make('li','Reference row '+r.referenceRow+': '+r.source+' / '+r.reference+' (same grade)'));
            }
            for(const [field,count] of Object.entries(match.unresolvedOptional))notes.append(make('li',field+': '+count+' reference values not supplied by this mapping.'));
            for(const row of match.conflicts)notes.append(make('li','Reference row(s) '+(row.referenceRows??[row.referenceRow]).join(', ')+': '+
                (row.reason??row.differences.map(x=>x.field+' ['+x.source+' / '+x.reference+']').join(', '))));
            for(const row of match.unclassified??[])notes.append(make('li','Unclassified OT reference row '+row));
            for(const row of match.outsideSelection??[])notes.append(make('li','Outside selected scope: workbook row '+row.referenceRow+
                ' matches Word Table '+row.at.table+', row '+row.at.row+', column '+row.at.column+' ('+row.key+').'));
            for(const row of match.scopedRelabels??[])notes.append(make('li','Workbook row '+row.referenceRow+': '+
                row.reference+' (unselected Word Table '+row.omittedAt.table+') uses the same bolt specification as '+
                row.source+' (selected Word Table '+row.retainedAt.table+').'));
            for(const row of match.missing)notes.append(make('li','Missing reference row '+row.referenceRow+': '+row.key));
            for(const row of match.extra)notes.append(make('li','Extra source Table '+row.at.table+' row '+row.at.row+': '+row.key));
            if(notes.children.length){const d=make('details');d.append(make('summary','Review comparison details'),notes);node.append(d);}
        }
        const duplicates=[...across].filter(([,found])=>found.size>1).map(([k])=>k);
        if(duplicates.length)node.append(make('p',duplicates.length+' duplicate row keys across family exports.'));
        el('family-download-receipt').disabled=!results.size;
        el('family-download-word').disabled=!currentRun||!results.size;
        return duplicates;
    }
    el('family-reference-class').onchange=renderVerify;
    el('family-reference').onchange=e=>loadReference(e.target.files[0],el('family-reference-status'));
    async function loadReference(file,msg){
        const token=++referenceNonce;
        if(!file)return false;
        try{
            const next=await CapsFamilyVerify.read(file);
            if(token!==referenceNonce)return;
            reference=next;
            const select=el('family-reference-class'), sourceClass=source?.classIdentity?.classId;
            const def=make('option','Exact Word class ID');def.value='';select.replaceChildren(def);
            const alternatives=new Set(next.rows.filter(r=>String(r.cells[5]).trim()===source?.classIdentity?.classRevision)
                .map(r=>String(r.cells[0]).trim()).filter(x=>/^[A-Za-z0-9-]{1,32}$/.test(x)&&x!==sourceClass));
            for(const id of alternatives){const opt=make('option',id);opt.value=id;select.append(opt);}
            msg.textContent=file.name+' · '+reference.rows.length+' reference rows';renderVerify();
        }catch(error){if(token===referenceNonce){msg.textContent=error.message+(reference?' Previous reference retained.':'');return false;}}
        return token===referenceNonce;
    }
    el('family-download-receipt').onclick=()=>{
        if(!source||!results.size)return;
        const receipt={schema:'caps-family-trace/v1',wordSha:source.revision,htmlSha:source.htmlSha256,
            exportPolicy:classicExportPolicy(),referenceSha:reference?.sha256??null,referenceProfile:reference?.profile??null,families:Object.fromEntries(results),outputs:Object.fromEntries(outputs),
            comparison:comparison(),crossFamilyDuplicateKeys:renderVerify()};
        download('CAPS-family-audit.json',JSON.stringify(receipt,null,2),'application/json');
    };
    el('family-download-word').onclick=async()=>{
        const run=currentRun,msg=el('family-verify-status');
        try{
            const exported=[],notExported=[],snapshot=[...results];
            for(const [family,result] of snapshot){
                (outputs.has(family)?exported:notExported).push(...result.accepted.flatMap(r=>r.direct));
                notExported.push(...result.issues.flatMap(x=>x.notExported??(x.source?[x.source]:[])));
            }
            const marked=await run.converted.capsHighlighted({wordSha:source.revision,htmlSha:source.htmlSha256,exported,notExported},run.report);
            if(currentRun!==run||results.size!==snapshot.length||snapshot.some(([key,value])=>results.get(key)!==value))return;
            download(run.name+'-CAPS-family-review.docx',marked.bytes,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
            msg.textContent=marked.counts.green+' green · '+marked.counts.yellow+' yellow · '+marked.counts.magenta+' pink.';
        }catch(error){msg.textContent=error.message;}
    };
})();
