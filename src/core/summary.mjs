export function summarize(report, required, runnerExitCode){
 const cases=[];
 function visit(suite){for(const spec of suite.specs??[])for(const t of spec.tests??[]){const result=t.results?.at(-1);cases.push({title:spec.title,project:t.projectName,status:t.status??'unknown',expectedStatus:t.expectedStatus,lastResult:result?.status??'not-run',durationMs:(t.results??[]).reduce((sum,r)=>sum+(r.duration??0),0)});}for(const child of suite.suites??[])visit(child);}
 for(const suite of report.suites??[])visit(suite);
 const blank=()=>({total:0,passed:0,failed:0,flaky:0,skipped:0,unknown:0});const projects=Object.create(null);
 for(const c of cases){const project=c.project.replace(/-(?:chromium|firefox|webkit)$/,'');c.project=project;const p=projects[project]??=blank();p.total++;const key=c.status==='expected'&&c.lastResult==='passed'&&c.expectedStatus==='passed'?'passed':c.status==='unexpected'||c.status==='expected'?'failed':c.status==='flaky'?'flaky':c.status==='skipped'?'skipped':'unknown';p[key]++;}
 const totals=Object.values(projects).reduce((a,p)=>{for(const k of Object.keys(a))a[k]+=p[k];return a;},blank());
 const globalErrors=report.errors?.length??0;const missingProjects=required.filter(p=>!projects[p]?.total);const unexpectedProjects=Object.keys(projects).filter(p=>!required.includes(p));
 const gate=runnerExitCode!==0||globalErrors||totals.failed||totals.flaky||totals.unknown||unexpectedProjects.length?'FAILED':missingProjects.length||totals.skipped||!totals.total?'INCOMPLETE':'PASSED';
 return {gate,runnerExitCode,globalErrors,missingProjects,unexpectedProjects,totals,projects,cases};
}
