import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const history=path.join(root,'reports','history.jsonl');
const html=fs.readFileSync(new URL('../src/dashboard/index.html',import.meta.url),'utf8');
const server=createServer((req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method==='GET'&&pathname==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    return res.end(html);
  }
  if(req.method==='GET'&&pathname==='/api/runs'){
    try{
      const lines=fs.existsSync(history)?fs.readFileSync(history,'utf8').split(/\r?\n/).filter(Boolean).slice(-1000):[];
      const runs=lines.map(line=>JSON.parse(line)).reverse();
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      return res.end(JSON.stringify(runs));
    }catch(error){
      res.writeHead(500,{'Content-Type':'application/json; charset=utf-8'});
      return res.end(JSON.stringify({error:`Unable to read run history: ${error.message}`}));
    }
  }
  res.writeHead(404,{'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify({error:'Not found'}));
});
server.listen(4174,'127.0.0.1',()=>console.log('Quality dashboard ready: http://127.0.0.1:4174'));
