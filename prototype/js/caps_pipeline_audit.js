/* Evidence-only joins for Tab 3. No workbook data feeds the pipeline. */
const CapsPipelineAudit = (() => {
    'use strict';
    const labels={
        word:'DOCX to HTML',mapping:'HTML to CAPS',csv:'CSV export',
        omitted:'Not converted',changed:'Changed in HTML',preserved:'Preserved in HTML',unexpected:'Unexpected HTML',
        input:'Needs input',unsupported:'No supported mapping',untraced:'Trace unavailable',review:'Needs review',
        excluded:'Explicitly not applicable',unlisted:'No MESC listed',conflict:'Conflict withheld',
        ready:'Ready, not exported',exported:'Exported',combined:'Combined into one row'
    };
    const action=new Set(['omitted','changed','unexpected','input','unsupported','untraced','review','conflict']);
    const title=f=>CapsFamily.families[f]?.title??(f==='lap'?'Lap Joint Flanges':f);
    const inputReason=x=>x.scope==='class'||/enter a unique CAPS variant code|enter the exact word studbolt|explicit expansion|no unique schedule/i.test(x.reason);
    const sourceValid=(out,result)=>out?.rows===result.accepted.length&&result.accepted.length>0&&/^[a-f0-9]{64}$/.test(out.sha256??'');
    function build({run,source,batch,results,outputs,admissionError}){
        const items=[],files=[],counts={word:{},mapping:{},csv:{}};
        const add=(stage,state,info)=>{items.push({stage,state,...info});counts[stage][state]=(counts[stage][state]??0)+1;};
        if(!run)return {schema:'caps-pipeline-audit/v1',items,counts,files};
        const report=run.report;
        for(const occurrence of [...report.dispositions,...report.assets]){
            const state={'not-converted':'omitted',changed:'changed',preserved:'preserved'}[occurrence.status]??'untraced';
            add('word',state,{word:occurrence,reason:occurrence.reason??'Matched the Word occurrence in HTML.'});
        }
        for(const id of report.extras??[])add('word','unexpected',{reason:'HTML contains an unexpected occurrence ID.',id});

        if(!source){
            if(admissionError)add('mapping','review',{reason:'CAPS could not read the structured HTML: '+admissionError});
            return {schema:'caps-pipeline-audit/v1',wordSha:report.revision,htmlSha:report.htmlSha256,
                totals:{wordOccurrences:report.dispositions.length,wordResources:report.assets.length,mappedBatchRows:0},
                items,counts,files};
        }
        const batchEntries=new Map((batch?.entries??[]).map(e=>[e.family,e]));
        const mappedBatch=new Set();
        const checkedTables=new Set();
        function mapping(family,result,scope){
            for(const id of [...result.selection.matrixIds,...result.selection.contextIds,result.selection.scheduleId])
                if(id)checkedTables.add(id);
            for(const issue of result.issues)add('mapping',inputReason(issue)?'input':
                /applicability is not mapped|has no NPS entry|not supported by this profile/i.test(issue.reason)?'unsupported':'review',{family,scope,
                at:issue,reason:issue.reason,sources:issue.notExported??(issue.source?[issue.source]:[])});
            for(const waiting of result.waitingForClass)add('mapping','input',{family,scope,at:waiting.at,
                reason:'Mapped row is waiting for piping-class settings.',sources:waiting.source?[waiting.source]:[],key:waiting.key});
            for(const x of result.excluded)add('mapping',x.code==='no-mesc-listed'?'unlisted':'excluded',
                {family,scope,at:x,reason:x.reason});
            for(const row of result.accepted){
                for(const f of row.fields??[])if(f.basis==='unresolved')add('mapping','input',{family,scope,at:row.at,
                    key:row.key,mesc:row.cells[26],column:CapsFamily.columns[f.index],reason:f.rule,sources:f.sources});
            }
        }
        function csv(result,out,scope){
            const published=sourceValid(out,result);
            if(published)files.push({...out,scope});
            for(const [i,row] of result.accepted.entries()){
                const state=published?'exported':'ready';
                add('csv',state,{family:row.family??result.family,scope,at:row.at,key:row.key,mesc:row.cells[26],
                    csvRow:published?i+2:null,file:published?out.name:null,
                    reason:published?'CSV download generated for this row.':'Mapped. No CSV download recorded for this result.',
                    fields:row.fields??[],contributors:row.sources??[],direct:row.direct??[]});
                if(row.sources?.length>1)add('csv','combined',{family:row.family,scope,at:row.at,mesc:row.cells[26],
                    csvRow:published?i+2:null,contributors:row.sources,
                    reason:row.sources.length+' identical mappings contribute to this one CSV record.'});
            }
        }
        if(batch){
            for(const entry of batchEntries.values()){
                if(entry.result){mapping(entry.family,entry.result,'batch');mappedBatch.add(entry.family);}
                else if(entry.state==='unsupported'||entry.state==='absent'||entry.state==='failed')add('mapping',
                    entry.state==='failed'?'review':entry.state==='absent'?'untraced':'unsupported',
                    {family:entry.family,scope:'batch',reason:entry.message});
            }
            for(const conflict of batch.combined.conflicts)add('csv','conflict',{scope:'batch',at:conflict.sources[0]?.at,
                contributors:conflict.sources,versions:conflict.versions,reason:'Different values share the same row identity. No batch CSV row was generated.'});
            csv(batch.combined,batch.output,'batch');
        }
        for(const [family,result] of results){
            if(!mappedBatch.has(family))mapping(family,result,'individual');
            csv(result,outputs.get(family),'individual');
        }
        // A preserved table outside the current selections may be ordinary prose,
        // a definition or an unsupported matrix. Do not label it a lost CAPS row.
        const sourceOnly=source.tables.filter(t=>!checkedTables.has(t.id));
        for(const table of sourceOnly)add('mapping','untraced',{at:{table:table.number},
            word:source.ledger.get(table.id)??{id:table.id,part:table.part,path:table.path},
            reason:(table.title?table.title+' — ':'')+'Preserved table not covered by the current mapping results. CAPS relevance is unverified.'});
        return {schema:'caps-pipeline-audit/v1',classId:source.classIdentity?.classId??null,
            revision:source.classIdentity?.classRevision??null,wordSha:source.revision,htmlSha:source.htmlSha256,
            totals:{wordOccurrences:report.dispositions.length,wordResources:report.assets.length,
                uncheckedTables:sourceOnly.length,mappedBatchRows:batch?.combined.accepted.length??0},
            items,counts,files};
    }

    function highlights(audit){
        const exported=[],notExported=[];
        const scope=audit.files.some(x=>x.scope==='batch')?'batch':audit.files.length?'individual':
            audit.items.some(x=>x.scope==='batch')?'batch':'individual';
        for(const x of audit.items){
            if(x.scope&&x.scope!==scope)continue;
            if(x.stage==='csv'&&(x.state==='exported'||x.state==='ready')){
                const fields=x.contributors.length?x.contributors.flatMap(c=>c.fields??[]):x.fields;
                // Green means the literal Word value made it. Transformed or
                // derived values remain traceable in the audit without painting
                // their operands as verbatim output.
                const exact=fields.filter(f=>f.basis==='source'&&f.sources.length===1&&
                    f.value!=null&&String(f.value)===f.sources[0].raw).flatMap(f=>f.sources);
                (x.state==='exported'?exported:notExported).push(...exact);
                if(x.state==='ready')notExported.push(...fields.flatMap(f=>f.sources));
            }else if(x.stage==='csv'&&x.state==='conflict'){
                notExported.push(...x.contributors.flatMap(c=>(c.fields??[]).flatMap(f=>f.sources)));
            }else if(x.stage==='mapping'&&(x.state==='input'||x.state==='review')&&!x.column){
                notExported.push(...(x.sources??[]));
            }
        }
        return {wordSha:audit.wordSha,htmlSha:audit.htmlSha,exported,notExported,onlyEvidence:true};
    }
    return {build,highlights,labels,action,title};
})();
