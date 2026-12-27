import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { takeCoverage } from 'node:v8';
import { MemoryTaskRepository, TaskService } from './tasks.mjs';

const service = new TaskService(new MemoryTaskRepository(), randomUUID);
const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const js = await readFile(new URL('./client.js', import.meta.url), 'utf8');
const json = (res, status, data) => {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(data));
};
async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10000) throw new Error('Request too large');
  }
  try { return JSON.parse(raw); } catch { throw new Error('Invalid JSON'); }
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname;
  try {
    if (req.method === 'GET' && path === '/health') return json(res, 200, {status:'ok'});
    if (req.method === 'GET' && path === '/') { res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}); return res.end(html); }
    if (req.method === 'GET' && path === '/client.js') { res.writeHead(200, {'Content-Type':'text/javascript; charset=utf-8'}); return res.end(js); }
    if (path === '/api/tasks' && req.method === 'GET') return json(res, 200, service.list());
    if (path === '/api/tasks' && req.method === 'POST') {
      const data = await body(req); return json(res, 201, service.create(data?.title));
    }
    const match = /^\/api\/tasks\/([^/]+)$/.exec(path);
    if (match && req.method === 'PATCH') {
      const data = await body(req); const task = service.update(match[1], data?.completed);
      return task ? json(res, 200, task) : json(res, 404, {error:'Task not found'});
    }
    if (match && req.method === 'DELETE') {
      if (!service.remove(match[1])) return json(res, 404, {error:'Task not found'});
      res.writeHead(204); return res.end();
    }
    return json(res, 404, {error:'Not found'});
  } catch (err) { return json(res, 400, {error: err.message}); }
});
server.listen(4173, '127.0.0.1', () => console.log(`Demo ready: http://127.0.0.1:4173${process.env.NODE_V8_COVERAGE ? ' (V8 coverage enabled)' : ''}`));
const shutdown=()=>server.close(()=>{takeCoverage();if(process.connected)process.disconnect();});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, shutdown);
if(process.send)process.on('message',message=>{if(message?.type==='shutdown')shutdown();});
