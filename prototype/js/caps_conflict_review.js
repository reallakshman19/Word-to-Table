// Shared technical conflict engine. Adapters supply exact evidence and commit
// actions; no family, material, DN, or catalogue inference lives here.
const CapsConflictReview=(()=>{
    'use strict';
    const make=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
    function candidateLetter(i){
        let n=i+1,label='';while(n){n--;label=String.fromCharCode(65+n%26)+label;n=Math.floor(n/26);}return label;
    }
    function normalize(candidates){
        if(!Array.isArray(candidates)||candidates.length<2)throw Error('At least two evidenced alternatives are required.');
        const seen=new Set();
        return candidates.map((c,i)=>{
            if(typeof c.id!=='string'||!c.id||seen.has(c.id)||typeof c.value!=='string'||!c.value.trim())
                throw Error('Invalid or duplicate conflict alternative.');
            seen.add(c.id);return {...c,letter:candidateLetter(i)};
        });
    }
    // The very same candidate list creates the visible alternatives and selector.
    // Read-only conflicts do not expose a selector and cannot be "confirmed".
    function control(candidates,{label,selectable=true,emptyLabel='Select Word item',linkEvidence}={}){
        const options=normalize(candidates),alternatives=make('div');alternatives.className='caps-conflict-alternatives';
        for(const c of options){
            const row=make('div');row.dataset.conflictCandidate=c.id;
            const value=make('div');value.append(make('strong',c.letter+' — '),document.createTextNode(c.value));row.append(value);
            if(c.detail)row.append(make('small',c.detail));
            if(c.evidence&&linkEvidence)linkEvidence(row,c.evidence,'Open source '+c.letter);
            // Repeated corroborating occurrences are one alternative, never
            // mislabeled competing A/B values. Keep every literal source accessible.
            if(c.sources?.length>1){
                const more=make('details');more.append(make('summary',c.sources.length+' exact source occurrences'));
                for(const [i,source] of c.sources.entries()){
                    const item=make('p',source.detail+' ');
                    if(source.evidence&&linkEvidence)linkEvidence(item,source.evidence,'Open source '+c.letter+'.'+(i+1));
                    more.append(item);
                }
                row.append(more);
            }
            alternatives.append(row);
        }
        const select=selectable?make('select'):null;
        if(select){
            select.setAttribute('aria-label',label??'Select conflict alternative');
            const empty=make('option',emptyLabel);empty.value='';select.append(empty);
            for(const c of options){const opt=make('option',c.letter+' — '+(c.optionLabel??c.value));opt.value=c.id;opt.disabled=c.selectable===false;select.append(opt);}
        }
        return {options,alternatives,select,chosen:()=>select?options.find(c=>c.id===select.value&&c.selectable!==false)??null:null,
            reset:()=>{if(select)select.value='';}};
    }
    function mount({host,records,confirmed=0,current,apply,clearConfirmed,linkEvidence,
        title='Technical conflicts — select Word item',candidateHeading='Suggested material',
        summaryLabel='technical conflicts',openerLabel='Review technical conflicts',panelAttribute='definitionReview',
        selectHeading='Selectable Word item',confirmLabel='Confirm selected Word items',referenceLabel='Additional reference (optional)',
        referenceAria='Material selection reference (optional)',sizeHeading='DN (run × branch where applicable)',occurrenceHeading='Word occurrence',
        instruction=null,emptyChoiceLabel='Select Word item',referencePlaceholder='Optional external source or engineering reference',summaryText=null}){
        if(!records.length&&!confirmed)return;
        const panel=make('details'), summary=make('summary',summaryText??(records.length+' '+summaryLabel+' · '+confirmed+' confirmed'));
        panel.open=true;panel.dataset[panelAttribute]='';panel.append(summary);
        if(confirmed&&clearConfirmed){
            const button=make('button','Clear reviewed material choices');button.type='button';
            button.onclick=()=>{if(current())clearConfirmed();};panel.append(button);
        }
        if(!records.length){host.append(panel);return;}
        const opener=make('button',openerLabel);opener.type='button';opener.dataset.openConflictDialog='';
        if(panelAttribute==='definitionReview')opener.dataset.openDefinitionDialog='';
        const dialog=make('dialog');dialog.dataset.definitionDialog='';dialog.setAttribute('aria-label',panelAttribute==='definitionReview'?'Technical conflict review — Category / DN':title);
        const h=make('h3',title);h.tabIndex=-1;
        const selectableCount=records.filter(r=>r.selectable!==false).length;
        dialog.append(h,make('p',instruction??(selectableCount?'Compare the exact source alternatives listed below. A/B labels are not recommendations. Only confirmed selections apply; unselected conflicts remain held.':
            'These source discrepancies require authoritative evidence or source correction. Values are shown for comparison only; no selection changes the export.')));
        const table=make('table'),head=make('thead'),hr=make('tr'),body=make('tbody'),choices=[];
        table.dataset.categoryDnOverlap='';table.dataset.conflictTable='';
        for(const text of ['Category',sizeHeading,candidateHeading,selectHeading,occurrenceHeading]){
            const th=make('th',text);th.scope='col';hr.append(th);
        }
        head.append(hr);table.append(head,body);
        for(const r of records){
            const tr=make('tr'),cat=make('td',r.category),dn=make('td',r.size),alts=make('td'),item=make('td'),location=make('td',r.occurrence);
            const c=control(r.candidates,{label:'Select item for '+r.category+' '+r.size+' · '+r.occurrence,selectable:r.selectable!==false,linkEvidence,emptyLabel:emptyChoiceLabel});
            alts.dataset.conflictAlternatives='';alts.append(c.alternatives);
            if(r.section)cat.append(make('div',r.section));
            if(r.location)location.append(make('div',r.location));
            if(r.evidence&&linkEvidence)linkEvidence(location,r.evidence,'Open Word MESC');
            if(c.select){
                const selectedEvidence=make('div');selectedEvidence.className='overlap-item-evidence';
                const display=()=>{selectedEvidence.replaceChildren();const chosen=c.chosen();if(chosen){
                    selectedEvidence.append(make('span',chosen.description??chosen.value));if(chosen.evidence&&linkEvidence)linkEvidence(selectedEvidence,chosen.evidence,'Open selected Word item');
                }};
                item.append(c.select,selectedEvidence);choices.push({r,c,display});
            }else item.append(make('span',r.holdReason??'Source correction required'));
            tr.append(cat,dn,alts,item,location);body.append(tr);
        }
        const scroll=make('div');scroll.className='family-scroll';scroll.tabIndex=0;scroll.setAttribute('aria-label','Technical conflict rows');scroll.append(table);dialog.append(scroll);
        const ref=make('input');ref.type='text';ref.maxLength=200;ref.placeholder=referencePlaceholder;
        ref.setAttribute('aria-label',referenceAria);
        const label=make('label',referenceLabel+' ');label.append(ref);
        const counter=make('p');counter.setAttribute('aria-live','polite');
        const confirm=make('button',confirmLabel),clear=make('button','Clear pending selections'),cancel=make('button',selectableCount?'Cancel':'Close');
        for(const b of [confirm,clear,cancel])b.type='button';
        const enable=()=>{const selected=choices.filter(x=>x.c.chosen()),n=selected.length,needsRef=selected.some(x=>x.c.chosen().requiresReference===true);clear.disabled=!n;confirm.disabled=!n||needsRef&&!ref.value.trim();counter.textContent=n+'/'+choices.length+' items selected; not yet confirmed.'+(needsRef&&!ref.value.trim()?' Enter the engineering reference for the override.':'');};
        ref.oninput=enable;
        const reset=()=>{for(const x of choices){x.c.reset();x.display();}ref.value='';enable();};
        for(const x of choices)x.c.select.onchange=()=>{x.display();enable();};
        cancel.onclick=()=>dialog.close();clear.onclick=()=>{if(current())reset();};
        opener.onclick=()=>{if(!current()||dialog.open)return;reset();CapsModalLayer.open(dialog,{initialFocus:h,returnFocus:opener});};
        dialog.addEventListener('close',()=>{reset();if(opener.isConnected)opener.focus({preventScroll:true});});
        confirm.onclick=()=>{if(!current()||confirm.disabled)return dialog.close();
            const selected=choices.flatMap(({r,c})=>{const chosen=c.chosen();return chosen?[{record:r,candidate:chosen,reference:ref.value.trim()}]:[];});
            if(!selected.length)return;dialog.close();apply?.(selected);
        };
        const footer=make('footer');if(selectableCount){dialog.append(label);footer.append(counter,cancel,clear,confirm);}else footer.append(cancel);
        enable();dialog.append(footer);panel.append(opener,dialog);host.append(panel);
    }
    return {normalize,control,mount};
})();
