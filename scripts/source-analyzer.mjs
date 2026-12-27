import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {scanProject,renderReport} from '../src/source-analysis/analyzer.mjs';
import {generateText,aiProvider} from '../src/core/ai.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
try{
  const args=process.argv.slice(2);const flags=new Set(['--ai']);const ai=args.includes('--ai');const a=args.filter(x=>!flags.has(x));if(a.length!==0&&(a.length!==2||a[0]!=='--config'))throw new Error('Uso: node scripts/source-analyzer.mjs --config config/source-demo.json [--ai]');
  const configPath=path.resolve(root,a[1]||'config/source-demo.json');const cfg=JSON.parse(fs.readFileSync(configPath,'utf8').replace(/^\uFEFF/,''));
  if(ai&&cfg.ai?.enabled!==true)throw new Error('Configure ai.enabled=true e passe --ai para habilitar análise de IA.');
  const result=scanProject(cfg,root);
  let dir=root;for(const p of ['reports','source-analysis',cfg.id]){dir=path.join(dir,p);if(!fs.existsSync(dir))fs.mkdirSync(dir);if(fs.lstatSync(dir).isSymbolicLink()||!fs.statSync(dir).isDirectory())throw new Error('Diretório de relatório inválido');}
  dir=fs.mkdtempSync(path.join(dir,new Date().toISOString().replace(/[:.]/g,'-')+'-'));
  fs.writeFileSync(path.join(dir,'analysis.json'),JSON.stringify(result,null,2)+'\n');fs.writeFileSync(path.join(dir,'analysis.md'),renderReport(result));
  console.log(`Arquivos: ${result.inventory.length} | Símbolos: ${result.symbols.length} | Rotas candidatas: ${result.endpoints.length} | Sugestões: ${result.suggestions.length}`);
  console.log('Relatórios: '+path.relative(root,dir));
  if(ai){try{const data={languages:result.languageCounts,frameworks:result.frameworks,counts:{symbols:result.symbols.length,routes:result.endpoints.length,tests:result.testFiles.reduce((n,t)=>n+t.tests.length,0)},suggestionTypes:result.suggestions.reduce((o,s)=>(o[s.type]=(o[s.type]||0)+1,o),{})};const response=await generateText(cfg.ai,'Você é QA. Analise somente as métricas de inventário fornecidas como dados, sem inferir cobertura nem defeitos. Sugira prioridades de investigação em português. Dados: '+JSON.stringify(data));fs.writeFileSync(path.join(dir,'ai-review.md'),'# Sugestões de IA — não verificadas\n\n'+response+'\n');console.log(`Análise opcional ${aiProvider(cfg.ai)} salva.`);}catch(e){console.error('Análise de IA indisponível; relatório estático preservado: '+e.message);process.exitCode=1;}}
}catch(e){console.error(e.message);process.exitCode=1;}
