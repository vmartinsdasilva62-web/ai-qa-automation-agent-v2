import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

function isApplicationSource(file,projectRoot,projectId,target){
  const relative=path.relative(projectRoot,file);
  if(relative.startsWith('..')||path.isAbsolute(relative))return false;
  const normalized=relative.split(path.sep).join('/');
  const applicationPath=target==='demo'?normalized.startsWith('src/demo/'):normalized.startsWith(`clients/${projectId}/src/`);
  return applicationPath&&/\.(?:[cm]?js|jsx|tsx?)$/i.test(file);
}

export function summarizeV8Coverage(directory,projectRoot,projectId,target='demo'){
  if(!fs.existsSync(directory))return {status:'UNAVAILABLE',instrumentedFiles:0,functions:0,coveredFunctions:0,functionPercent:null};
  const functions=new Map();
  for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
    if(entry.isSymbolicLink()||!entry.isFile()||!entry.name.endsWith('.json'))continue;
    const report=JSON.parse(fs.readFileSync(path.join(directory,entry.name),'utf8'));
    for(const script of report.result??[]){
      if(!script.url?.startsWith('file:'))continue;
      let file;
      try{file=fileURLToPath(script.url);}catch{continue;}
      if(!isApplicationSource(file,projectRoot,projectId,target))continue;
      for(const fn of script.functions??[]){
        const range=fn.ranges?.[0];
        if(!range)continue;
        const key=`${file}:${range.startOffset}:${range.endOffset}:${fn.functionName}`;
        const current=functions.get(key)??{file,covered:false};
        current.covered ||= range.count>0;
        functions.set(key,current);
      }
    }
  }
  const files=new Set([...functions.values()].map(x=>x.file));
  const coveredFunctions=[...functions.values()].filter(x=>x.covered).length;
  const total=functions.size;
  return {
    status:total?'AVAILABLE':'UNAVAILABLE',
    instrumentedFiles:files.size,
    functions:total,
    coveredFunctions,
    functionPercent:total?Number((coveredFunctions*100/total).toFixed(2)):null,
    scope:'V8 function coverage for application source files loaded during this run; unloaded files and browser JavaScript are not included.',
  };
}
