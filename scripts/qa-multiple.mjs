import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
try{
  const args=process.argv.slice(2);
  if(args.length!==2||args[0]!=='--configs')throw new Error('Uso: npm run qa:all -- --configs config/demo.json,config/cliente-a.json');
  const configs=args[1].split(',').map(x=>x.trim()).filter(Boolean);
  if(!configs.length||new Set(configs).size!==configs.length)throw new Error('Informe uma lista única de configurações.');
  let failed=false;
  for(const config of configs){
    console.log(`\n=== QA project: ${config} ===`);
    const result=spawnSync(process.execPath,['scripts/qa-agent.mjs','--config',config],{cwd:root,stdio:'inherit',env:process.env});
    if(result.error)throw result.error;
    if(result.status!==0)failed=true;
  }
  process.exitCode=failed?1:0;
}catch(error){console.error(error.message);process.exitCode=1;}
