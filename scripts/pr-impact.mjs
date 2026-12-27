import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const extensions=['.ts','.tsx','.js','.jsx','.mjs','.cjs'];
const resolveImport=(testFile,specifier)=>{
  if(!specifier.startsWith('.'))return [];
  const base=path.resolve(root,path.dirname(testFile),specifier);
  return [base,...extensions.map(ext=>base+ext),...extensions.map(ext=>path.join(base,'index'+ext))];
};
try{
  const args=process.argv.slice(2);
  if(args.length!==2||args[0]!=='--base')throw new Error('Uso: node scripts/pr-impact.mjs --base origin/main');
  const changed=execFileSync('git',['diff','--name-only',`${args[1]}...HEAD`],{cwd:root,encoding:'utf8'}).split(/\r?\n/).filter(Boolean).map(x=>x.split(path.sep).join('/'));
  const tests=[];
  for(const rootName of ['tests','tests-quick',path.join('clients','custom-demo','tests')]){
    const directory=path.join(root,rootName);
    if(!fs.existsSync(directory))continue;
    const visit=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
      const full=path.join(dir,entry.name);
      if(entry.isSymbolicLink())return [];
      if(entry.isDirectory())return visit(full);
      return entry.isFile()&&/\.(?:spec|test)\.[cm]?[jt]sx?$/i.test(entry.name)?[full]:[];
    });
    tests.push(...visit(directory));
  }
  const changedSet=new Set(changed.map(x=>path.resolve(root,x)));
  const impacted=[];
  for(const testFile of tests){
    const absolute=path.resolve(testFile);
    const relative=path.relative(root,absolute).split(path.sep).join('/');
    if(changedSet.has(absolute)){impacted.push(relative);continue;}
    const text=fs.readFileSync(absolute,'utf8');
    const specifiers=[...text.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)].map(match=>match[1]);
    if(specifiers.some(specifier=>resolveImport(absolute,specifier).some(candidate=>changedSet.has(candidate))))impacted.push(relative);
  }
  const result={
    base:args[1],
    generatedAt:new Date().toISOString(),
    changedFiles:changed,
    impactedTests:impacted,
    selection:impacted.length?'advisory-direct-imports':'full-regression-fallback',
    ciRunsFullRegression:true,
    note:'Static imports cannot prove complete runtime impact; CI still runs the complete regression suite.',
  };
  fs.mkdirSync(path.join(root,'reports'),{recursive:true});
  fs.writeFileSync(path.join(root,'reports','pr-impact.json'),JSON.stringify(result,null,2)+'\n');
  console.log(`Changed files: ${changed.length}; direct test candidates: ${impacted.length}; full CI regression retained.`);
}catch(error){console.error(error.message);process.exitCode=1;}
