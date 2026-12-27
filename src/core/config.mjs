import { readFileSync, realpathSync, existsSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root=fileURLToPath(new URL('../../',import.meta.url));
export const suites=['unit','integration','api','e2e','performance'];
const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
export function withinRoot(path){
  assert(typeof path==='string'&&path.trim(),'Path required');
  const full=resolve(root,path), rel=relative(root,full);
  assert(rel!==''&&!rel.startsWith('..')&&!isAbsolute(rel),'Path must be inside project: '+path);
  if(existsSync(full)) {const actual=relative(realpathSync(root),realpathSync(full));assert(!actual.startsWith('..')&&!isAbsolute(actual),'Symlink outside project: '+path);}
  return full;
}
export function loadConfig(file=process.env.QA_CONFIG || 'config/demo.json'){
  const path=resolve(root,file); const c=JSON.parse(readFileSync(path,'utf8'));
  assert(c&&typeof c==='object'&&!Array.isArray(c),'Invalid config');
  assert(typeof c.id==='string'&&/^[a-z0-9][a-z0-9-]{0,49}$/.test(c.id),'Invalid project id');
  assert(['quick','advanced','intelligent'].includes(c.mode),'Invalid mode');
  assert(['demo','quick','custom'].includes(c.target),'Invalid target');
  assert(c.id!=='demo'||c.target==='demo','Project id demo is reserved for the original demo suite');
  assert(Array.isArray(c.suites)&&c.suites.length>0&&c.suites.every(s=>suites.includes(s))&&new Set(c.suites).size===c.suites.length,'Invalid suites');
  if(c.browsers!==undefined)assert(Array.isArray(c.browsers)&&c.browsers.length>0&&c.browsers.every(b=>['chromium','firefox','webkit'].includes(b))&&new Set(c.browsers).size===c.browsers.length,'Invalid browsers');
  if(c.performance!==undefined)assert(c.performance&&Number.isInteger(c.performance.apiIterations)&&c.performance.apiIterations>=1&&c.performance.apiIterations<=100&&Number.isFinite(c.performance.maxApiP95Ms)&&c.performance.maxApiP95Ms>0,'Invalid performance settings');
  assert(c.target!=='quick'||c.suites.every(s=>['api','e2e'].includes(s)),'Quick target supports API/E2E only');
  assert(typeof c.startDemo==='boolean','startDemo must be boolean');
  const u=new URL(c.baseURL); assert(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password,'Invalid baseURL');
  if(c.startDemo) assert(u.href==='http://127.0.0.1:4173/','Demo server uses fixed localhost URL');
  else assert(c.authorized===true,'Set authorized=true only for an application you have permission to test');
  if(c.target==='demo') assert(c.startDemo===true,'Demo suite cannot target external servers');
  const testDir=c.target==='demo'?'tests':c.target==='quick'?'tests-quick':`clients/${c.id}/tests`;
  assert(existsSync(withinRoot(testDir)),'Test directory missing: '+testDir);
  if(c.target==='quick'){
    assert(c.quick&&typeof c.quick==='object','quick config required');
    if(c.suites.includes('api')){
      assert(Array.isArray(c.quick.api)&&c.quick.api.length>0,'Configure at least one API check');
      for(const q of c.quick.api){assert(q&&typeof q.name==='string'&&q.name.trim()&&typeof q.path==='string'&&q.path.startsWith('/')&&!q.path.startsWith('//')&&!q.path.includes('\\')&&Number.isInteger(q.status)&&q.status>=100&&q.status<=599,'Invalid quick API check');}
    }
    if(c.suites.includes('e2e')){
      assert(Array.isArray(c.quick.pages)&&c.quick.pages.length>0,'Configure at least one page check');
      for(const q of c.quick.pages){assert(q&&typeof q.name==='string'&&q.name.trim()&&typeof q.path==='string'&&q.path.startsWith('/')&&!q.path.startsWith('//')&&!q.path.includes('\\')&&typeof q.title==='string'&&q.title.trim(),'Invalid quick page check');}
    }
  }
  assert(c.bdd&&typeof c.bdd.enabled==='boolean','bdd.enabled must be boolean');
  if(c.bdd.enabled){assert(['feature','structured','ollama','openai'].includes(c.bdd.mode),'Invalid BDD mode');assert(c.bdd.source&&typeof c.bdd.source.path==='string','BDD source path required');withinRoot(c.bdd.source.path);assert(!relative(root,withinRoot(c.bdd.source.path)).split(/[\\/]/)[0].match(/^reports$/i),'Keep BDD inputs outside reports (reports are replaced)');assert(typeof c.bdd.requireMapped==='boolean','bdd.requireMapped must be boolean');if(['ollama','openai'].includes(c.bdd.mode)){assert(c.ai?.enabled===true,`${c.bdd.mode} BDD requires explicit AI opt-in`);assert((c.ai.provider??'ollama')===c.bdd.mode,'BDD mode and AI provider must match');}}
  assert(c.ai&&typeof c.ai.enabled==='boolean','ai.enabled must be boolean');
  if(c.ai.provider!==undefined)assert(['ollama','openai'].includes(c.ai.provider),'Invalid AI provider');
  assert(!c.ai.analyzeFailures||c.ai.enabled,'AI analysis requires explicit AI opt-in');
  return {...c,configPath:path,testDir,reportDir:c.id==='demo'?'reports':`reports/clients/${c.id}`};
}
