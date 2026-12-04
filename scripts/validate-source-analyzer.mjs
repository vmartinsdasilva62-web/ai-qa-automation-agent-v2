import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {scanProject,renderReport} from '../src/source-analysis/analyzer.mjs';
const base=fs.mkdtempSync(path.join(os.tmpdir(),'qa-source-fixture-'));
try{
  fs.mkdirSync(path.join(base,'src'));fs.mkdirSync(path.join(base,'tests'));fs.mkdirSync(path.join(base,'src','node_modules'));
  const src=`export function validate(input){if(!input)throw new Error('invalid');return input;}\nexport function missing(){}\napp.get('/items/:id',handler);\napp.post('/items',handler);\n// app.delete('/fake', handler);\nif(req.method==='GET' && path==='/health'){}\n`;
  fs.writeFileSync(path.join(base,'src','app.ts'),src);fs.writeFileSync(path.join(base,'src','secret.js'),"function forbidden(){}");fs.writeFileSync(path.join(base,'src','node_modules','ignored.js'),"function ignored(){}");fs.writeFileSync(path.join(base,'src','util.py'),'def foo(): pass');fs.writeFileSync(path.join(base,'tests','app.spec.ts'),"test('reads item',async({request})=>{validate('ok');await request.get(`/items/${id}`);});");fs.writeFileSync(path.join(base,'package.json'),JSON.stringify({dependencies:{express:'1'},devDependencies:{'@playwright/test':'1'}}));
  const cfg={id:'fixture',authorized:true,projectRoot:base,sourceRoots:['src'],testRoots:['tests']};const r=scanProject(cfg,base);
  assert.equal(r.inventory.length,3);assert.equal(r.languageCounts.Python,1);assert.equal(r.symbols.length,2);assert.equal(r.endpoints.length,3);assert.equal(r.testFiles[0].tests.length,1);assert.ok(r.endpoints.find(x=>x.path==='/items/:id').references.length);assert.equal(r.endpoints.find(x=>x.method==='POST').references.length,0);assert.ok(r.suggestions.some(s=>s.target==='POST /items'));assert.ok(r.suggestions.some(s=>s.target==='missing'));assert.ok(!r.suggestions.some(s=>s.target==='validate'));assert.ok(r.frameworks.includes('express'));assert.ok(renderReport(r).includes('não comprovam cobertura'));assert.equal(fs.readFileSync(path.join(base,'src','app.ts'),'utf8'),src);assert.throws(()=>scanProject({...cfg,authorized:false},base));assert.throws(()=>scanProject({...cfg,sourceRoots:['..']},base));
  console.log('Validação de inventário, AST, referências, exclusões, autorização e relatório: OK');
  const root=fileURLToPath(new URL('../',import.meta.url));const demo=scanProject(JSON.parse(fs.readFileSync(path.join(root,'config/source-demo.json'),'utf8')),root);assert.equal(demo.testFiles.reduce((n,f)=>n+f.tests.length,0),23);assert.ok(demo.endpoints.some(x=>x.method==='GET'&&x.path==='/health'&&x.references.length));assert.ok(demo.symbols.some(x=>x.name==='normalizeTitle'&&x.references.length));console.log('Regressão do inventário QA Task Lab: 23 declarações de teste reconhecidas. OK');
}finally{fs.rmSync(base,{recursive:true,force:true});}
