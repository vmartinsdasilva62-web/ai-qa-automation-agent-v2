// Dependency-free validation of the orchestration helpers. Playwright remains the only project test framework.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadConfig} from '../src/core/config.mjs';
import {normalizeExport,loadRequirements} from '../src/connectors/json-source.mjs';
import {buildPlan,traceability,parseFeature,renderStructured} from '../src/bdd/plan.mjs';
import {summarize} from '../src/core/summary.mjs';
import {aiProvider,generateText} from '../src/core/ai.mjs';
import {summarizeV8Coverage} from '../src/core/coverage.mjs';
const demo=loadConfig('config/demo.json'),quick=loadConfig('config/quick-demo.json'),intel=loadConfig('config/intelligent-demo.json');
assert.equal(demo.suites.length,4);assert.equal(quick.suites.length,2);assert.equal(quick.testDir,'tests-quick');assert.throws(()=>loadConfig('config/quick-client.example.json'),/authorized/);
assert.equal((await buildPlan(demo)).enabled,false);
const plan=await buildPlan(intel);assert.equal(plan.scenarios.length,2);assert.equal(plan.issues.length,0);
const approved=plan.scenarios.map(s=>({title:s.testIds[0]+' | actual test',status:'expected',lastResult:'passed',expectedStatus:'passed'}));
assert.equal(traceability(plan,approved).gate,'PASSED');assert.equal(traceability(plan,[]).gate,'INCOMPLETE');assert.equal(traceability(plan,[...approved,approved[0]]).rows[0].status,'AMBIGUOUS');
assert.equal(traceability(plan,[{...approved[0],status:'unexpected',lastResult:'failed'},approved[1]]).gate,'FAILED');
assert.equal(traceability(plan,[{...approved[0],expectedStatus:'failed'},approved[1]]).rows[0].status,'FAILED');
const imported=await buildPlan(loadConfig('config/import-bdd-demo.json'));assert.equal(imported.scenarios[0].testIds[0],'E2E-01');
const azure=loadConfig('config/azure-export.example.json');assert.equal(loadRequirements(azure.bdd.source)[0].title,'Validar página inicial');const ap=await buildPlan(azure);assert.equal(ap.requiresReview.length,1);assert.equal(ap.scenarios.length,0);
const invalid=parseFeature('Funcionalidade: A\nCenário: Test\nEntão erro','a.feature');assert.ok(invalid.scenarios[0].issue);
assert.ok(parseFeature('Feature: A\nScenario Outline: B\nExamples:','b.feature').issues.length);
assert.equal(renderStructured({title:'Login',scenarios:[]}),null);
assert.throws(()=>normalizeExport([{id:'1',title:'One'},{id:'1',title:'Two'}]),/Duplicate/);
const sample=(status='expected',last='passed',expected='passed')=>({suites:[{specs:[{title:'API-01 | test',tests:[{projectName:'api',status,expectedStatus:expected,results:[{status:last}]}]}]}],errors:[]});
assert.equal(summarize(sample(),['api'],0).gate,'PASSED');assert.equal(summarize(sample(),['api','e2e'],0).gate,'INCOMPLETE');assert.equal(summarize(sample('unexpected','failed'),['api'],1).gate,'FAILED');assert.equal(summarize(sample('skipped','skipped'),['api'],0).gate,'INCOMPLETE');assert.equal(summarize(sample('expected','failed','failed'),['api'],0).gate,'FAILED');assert.equal(summarize(sample('flaky','passed'),['api'],0).gate,'FAILED');
const browserReport={suites:['chromium','firefox'].map(browser=>({specs:[{title:'E2E-01 | browser check',tests:[{projectName:`e2e-${browser}`,status:'expected',expectedStatus:'passed',results:[{status:'passed',duration:1}]}]}]})),errors:[]};
const browserSummary=summarize(browserReport,['e2e'],0);assert.equal(browserSummary.gate,'PASSED');assert.equal(browserSummary.projects.e2e.total,2);
assert.equal(aiProvider({enabled:true}),'ollama');assert.equal(aiProvider({provider:'openai'}),'openai');assert.throws(()=>aiProvider({provider:'other'}),/Unsupported/);
const oldKey=process.env.OPENAI_API_KEY;delete process.env.OPENAI_API_KEY;
await assert.rejects(generateText({provider:'openai'},'test'),/OPENAI_API_KEY/);
const originalFetch=globalThis.fetch;
try{
  process.env.OPENAI_API_KEY='test-key';
  let request;
  globalThis.fetch=async(url,options)=>{request={url,options};return new Response(JSON.stringify({choices:[{message:{content:'{"ok":true}'}}]}),{status:200});};
  assert.equal(await generateText({provider:'openai',model:'test-model'},'test',{json:true}),'{"ok":true}');
  assert.equal(request.url,'https://api.openai.com/v1/chat/completions');assert.equal(request.options.headers.Authorization,'Bearer test-key');assert.equal(JSON.parse(request.options.body).response_format.type,'json_object');
  globalThis.fetch=async(url)=>{assert.equal(url,'http://127.0.0.1:11434/api/generate');return new Response(JSON.stringify({response:'local response'}),{status:200});};
  assert.equal(await generateText({provider:'ollama',model:'test-local'},'test'),'local response');
}finally{
  globalThis.fetch=originalFetch;
  if(oldKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldKey;
}
const coverageRoot=fs.mkdtempSync(path.join(os.tmpdir(),'qa-coverage-fixture-'));
try{
  const source=path.join(coverageRoot,'src','demo','service.mjs');fs.mkdirSync(path.dirname(source),{recursive:true});fs.writeFileSync(source,'export function used() {} export function unused() {}');
  const frameworkSource=path.join(coverageRoot,'src','core','framework.mjs');fs.mkdirSync(path.dirname(frameworkSource),{recursive:true});fs.writeFileSync(frameworkSource,'export function frameworkOnly() {}');
  const dir=path.join(coverageRoot,'reports','coverage');fs.mkdirSync(dir,{recursive:true});
  const url=pathToFileURL(source).href;
  const functions=[{functionName:'used',ranges:[{startOffset:0,endOffset:10,count:1}]},{functionName:'unused',ranges:[{startOffset:11,endOffset:25,count:0}]}];
  fs.writeFileSync(path.join(dir,'coverage.json'),JSON.stringify({result:[{url,functions},{url:pathToFileURL(frameworkSource).href,functions:[{functionName:'frameworkOnly',ranges:[{startOffset:0,endOffset:20,count:1}]}]}]}));
  const coverage=summarizeV8Coverage(dir,coverageRoot,'fixture','demo');assert.equal(coverage.status,'AVAILABLE');assert.equal(coverage.functionPercent,50);assert.equal(coverage.instrumentedFiles,1);
}finally{fs.rmSync(coverageRoot,{recursive:true,force:true});}
console.log('Core checks passed: config, BDD disabled, normalization, generation, import, mapping, gate and invalid inputs.');
