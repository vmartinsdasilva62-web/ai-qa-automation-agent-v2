import {readFileSync} from 'node:fs';
import {withinRoot} from '../core/config.mjs';
// Source adapters normalize a local export. Field paths are explicit arrays so dotted field names work.
const text=v=>Array.isArray(v)?v.map(text).filter(Boolean).join('\n'):typeof v==='string'||typeof v==='number'?String(v).trim():'';
const meaningful=v=>{const t=text(v);return t.length>=3&&!/^(x+|[-–—.]+|n\/?a)$/i.test(t);};
const get=(o,path)=>{if(!Array.isArray(path)||path.some(k=>typeof k!=='string'||['__proto__','constructor','prototype'].includes(k)))throw new Error('Invalid field path');return path.reduce((a,k)=>a!=null&&Object.hasOwn(a,k)?a[k]:undefined,o);};
export function normalizeExport(raw,source={}){
  const items=source.itemsPath?get(raw,source.itemsPath):raw;
  if(!Array.isArray(items))throw new Error('Export must contain an array of requirements');
  const fields=['id','title','description','steps','expected','actual','comments','devScenarios','environment'];
  const out=items.map((item,i)=>{
    if(!item||typeof item!=='object'||Array.isArray(item))throw new Error(`Invalid item ${i+1}`);
    const ctx=Object.fromEntries(fields.map(k=>[k,text(get(item,source.mapping?.[k]??[k]))]));
    if(!meaningful(ctx.title))throw new Error(`Requirement ${i+1}: title missing`);
    ctx.id=ctx.id||`REQ-${i+1}`;
    ctx.scenarios=get(item,source.mapping?.scenarios??['scenarios'])??[];
    if(!Array.isArray(ctx.scenarios))throw new Error('scenarios must be an array');
    return ctx;
  });
  if(new Set(out.map(x=>x.id)).size!==out.length)throw new Error('Duplicate requirement IDs');
  return out;
}
export function loadRequirements(source){if(source.type!=='json')throw new Error('Only local JSON exports supported here');return normalizeExport(JSON.parse(readFileSync(withinRoot(source.path),'utf8')),source);}
export function narrative(ctx){return [['Título',ctx.title],['Descrição',ctx.description],['Passos',ctx.steps],['Resultado esperado',ctx.expected],['Resultado obtido (não usar como esperado)',ctx.actual],['Comentários',ctx.comments],['Cenários Dev',ctx.devScenarios],['Ambiente',ctx.environment]].filter(([,v])=>meaningful(v)).map(([k,v])=>`${k}: ${v}`).join('\n\n');}
