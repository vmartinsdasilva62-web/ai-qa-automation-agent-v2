import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,appendFileSync,rmSync,existsSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {loadConfig,root} from '../src/core/config.mjs';
import {summarize} from '../src/core/summary.mjs';
import {buildPlan,traceability,writeTraceability} from '../src/bdd/plan.mjs';
import {summarizeV8Coverage} from '../src/core/coverage.mjs';
process.chdir(root);
async function startDemo(coverageDir){
 const child=spawn(process.execPath,['src/demo/server.mjs'],{cwd:root,stdio:['ignore','inherit','inherit','ipc'],env:{...process.env,NODE_V8_COVERAGE:coverageDir}});
 await delay(250);
 let lastError='server did not become healthy';
 for(let attempt=0;attempt<100;attempt++){
   if(child.exitCode!==null||child.signalCode!==null)throw new Error(`Demo server exited before readiness (code ${child.exitCode??child.signalCode})`);
   try{
     const response=await fetch('http://127.0.0.1:4173/health',{signal:AbortSignal.timeout(500)});
     if(response.status===200)return child;
     lastError=`HTTP ${response.status}`;
   }catch(error){lastError=error.message;}
   await delay(200);
 }
 const exited=new Promise(resolveExit=>child.once('exit',resolveExit));
 child.kill();
 await exited;
 throw new Error(`Demo server readiness timed out: ${lastError}`);
}
async function stopDemo(child){
 if(child.exitCode!==null||child.signalCode!==null)return;
 const exited=new Promise((resolveExit,reject)=>{child.once('exit',resolveExit);child.once('error',reject);});
 if(child.connected)child.send({type:'shutdown'},error=>{if(error)child.kill();});
 else child.kill();
 await exited;
}
let demoServer;
try{
 const args=process.argv.slice(2);if(args.length!==0&&(args.length!==2||args[0]!=='--config'))throw new Error('Use npm test or npm run qa -- --config config/quick-demo.json. For filtered runs use the direct Playwright commands; they do not produce a consolidated gate.');
 const cfg=loadConfig(args[1]); const cli=resolve('node_modules/@playwright/test/cli.js');if(!existsSync(cli))throw new Error('Dependencies missing. Run npm install first.');
 const dir=join(root,cfg.reportDir);mkdirSync(dir,{recursive:true});
 for(const name of ['results.json','summary.json','summary.md','html','evidence','ai-analysis.md','bdd','coverage'])rmSync(join(dir,name),{recursive:true,force:true});
 const coverageDir=join(dir,'coverage');mkdirSync(coverageDir,{recursive:true});
 const startedAt=new Date().toISOString();
 let plan;let bddError;
 try{plan=await buildPlan(cfg);}catch(e){bddError=e.message;console.error('BDD preparation failed: '+bddError);plan={enabled:true,scenarios:[],issues:[bddError],requiresReview:[]};}
 if(cfg.startDemo)demoServer=await startDemo(coverageDir);
 const run=spawnSync(process.execPath,[cli,'test'],{stdio:'inherit',env:{...process.env,QA_CONFIG:cfg.configPath,NODE_V8_COVERAGE:coverageDir,QA_MANAGED_SERVER:cfg.startDemo?'1':''}});
 if(demoServer){await stopDemo(demoServer);demoServer=undefined;}
 let report;try{report=JSON.parse(readFileSync(join(dir,'results.json'),'utf8'));}catch{report={suites:[],errors:[{message:'No valid Playwright JSON report'}]};}
 const summary={startedAt,finishedAt:new Date().toISOString(),project:cfg.id,mode:cfg.mode,selectedSuites:cfg.suites,...summarize(report,cfg.suites,run.status)};
 summary.coverage=summarizeV8Coverage(coverageDir,root,cfg.id,cfg.target);
 const durations=summary.cases.map(c=>c.durationMs).sort((a,b)=>a-b);
 summary.performance={caseMedianMs:durations.length?durations[Math.floor((durations.length-1)/2)]:null,caseP95Ms:durations.length?durations[Math.ceil(durations.length*.95)-1]:null};
 const trace=traceability(plan,summary.cases);if(cfg.bdd.enabled)writeTraceability(cfg,trace);
 summary.testGate=summary.gate;summary.bddGate=trace.gate;summary.bddRequired=cfg.bdd.enabled&&cfg.bdd.requireMapped;
 if(summary.gate==='PASSED'&&summary.bddRequired&&trace.gate!=='PASSED')summary.gate=trace.gate==='FAILED'?'FAILED':'INCOMPLETE';
 summary.aiStatus=cfg.ai.enabled&&cfg.ai.analyzeFailures?'PENDING':'DISABLED';
 const save=()=>writeFileSync(join(dir,'summary.json'),JSON.stringify(summary,null,2)+'\n');save();
 if(summary.aiStatus==='PENDING'){
   const ai=spawnSync(process.execPath,['scripts/ai-analysis.mjs','--config',cfg.configPath],{stdio:'inherit'});summary.aiStatus=ai.status===0?'COMPLETED':'UNAVAILABLE';save();
 }
 const {totals}=summary;const lines=['# QA Automation Report','',`- Project: ${cfg.id}`,`- Mode: ${cfg.mode}`,`- Quality gate: **${summary.gate}**`,`- Test gate: ${summary.testGate}`,`- BDD gate: ${summary.bddGate} (required: ${summary.bddRequired})`,`- AI analysis: ${summary.aiStatus}`,`- Total: ${totals.total} | Passed: ${totals.passed} | Failed: ${totals.failed} | Flaky: ${totals.flaky} | Skipped: ${totals.skipped}`,`- Global errors: ${summary.globalErrors}`,`- Missing suites: ${summary.missingProjects.join(', ')||'none'}`,'','| Suite | Total | Passed | Failed | Flaky | Skipped | Unknown |','|---|---:|---:|---:|---:|---:|---:|'];
 for(const [name,p] of Object.entries(summary.projects))lines.push(`| ${name} | ${p.total} | ${p.passed} | ${p.failed} | ${p.flaky} | ${p.skipped} | ${p.unknown} |`);
 lines.push('',`- V8 function coverage: ${summary.coverage.functionPercent===null?'unavailable':`${summary.coverage.functionPercent}% (${summary.coverage.coveredFunctions}/${summary.coverage.functions})`}`,`- Case duration median / p95: ${summary.performance.caseMedianMs??'n/a'} / ${summary.performance.caseP95Ms??'n/a'} ms`,'','## Cases requiring review','',...summary.cases.filter(c=>c.status!=='expected'||c.lastResult!=='passed'||c.expectedStatus!=='passed').map(c=>`- ${c.project}: ${c.title} (${c.status}, ${c.lastResult})`),'','HTML: html/index.html','Evidence: evidence/',...(cfg.bdd.enabled?['BDD: bdd/traceability.md']:[]),'');writeFileSync(join(dir,'summary.md'),lines.join('\n'));
 const historyPath=join(root,'reports','history.jsonl');
 if(existsSync(historyPath)&&lstatSync(historyPath).isSymbolicLink())throw new Error('Run history path cannot be a symbolic link');
 appendFileSync(historyPath,JSON.stringify({startedAt,finishedAt:summary.finishedAt,project:cfg.id,gate:summary.gate,totals:summary.totals,coverage:summary.coverage})+'\n');
 console.log(`\nQuality gate: ${summary.gate}. Summary: ${cfg.reportDir}/summary.md`);process.exitCode=summary.gate==='PASSED'?0:1;
}catch(e){console.error(e.message);process.exitCode=1;}
finally{if(demoServer){try{await stopDemo(demoServer);}catch(error){console.error(`Failed to stop demo server: ${error.message}`);process.exitCode=1;}}}
