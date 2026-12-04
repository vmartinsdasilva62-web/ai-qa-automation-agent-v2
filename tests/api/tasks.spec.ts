import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('API-01 | health check returns 200', async ({request}) => {
  const response=await request.get('/health'); expect(response.status()).toBe(200); expect(await response.json()).toEqual({status:'ok'});
});
test('API-02 | create and list a task', async ({request}) => {
  const title=`API ${randomUUID()}`; const response=await request.post('/api/tasks',{data:{title}});
  expect(response.status()).toBe(201); const task=await response.json();
  try { expect(task).toEqual({id:expect.any(String),title,completed:false}); const list=await request.get('/api/tasks'); expect(list.status()).toBe(200); expect(await list.json()).toContainEqual(task); }
  finally { await request.delete(`/api/tasks/${task.id}`); }
});
test('API-03 | reject short title with 400', async ({request}) => {
  const response=await request.post('/api/tasks',{data:{title:'a'}}); expect(response.status()).toBe(400); expect(await response.json()).toEqual({error:expect.stringContaining('3 to 80')});
});
test('API-04 | reject malformed JSON', async ({request}) => {
  const response=await request.post('/api/tasks',{headers:{'Content-Type':'application/json'},data:Buffer.from('{','utf8')}); expect(response.status()).toBe(400); expect(await response.json()).toEqual({error:'Invalid JSON'});
});
test('API-05 | update completion state', async ({request}) => {
  const create=await request.post('/api/tasks',{data:{title:`API ${randomUUID()}`}}); expect(create.status()).toBe(201); const task=await create.json();
  try { const result=await request.patch(`/api/tasks/${task.id}`,{data:{completed:true}}); expect(result.status()).toBe(200); expect(await result.json()).toMatchObject({id:task.id,completed:true}); }
  finally { await request.delete(`/api/tasks/${task.id}`); }
});
test('API-06 | delete returns 204 and subsequent delete returns 404', async ({request}) => {
  const create=await request.post('/api/tasks',{data:{title:`API ${randomUUID()}`}}); expect(create.status()).toBe(201); const task=await create.json();
  try { expect((await request.delete(`/api/tasks/${task.id}`)).status()).toBe(204); expect((await request.delete(`/api/tasks/${task.id}`)).status()).toBe(404); }
  finally { await request.delete(`/api/tasks/${task.id}`); }
});
test('API-07 | unknown task returns 404', async ({request}) => { expect((await request.patch(`/api/tasks/${randomUUID()}`,{data:{completed:true}})).status()).toBe(404); });
test('API-08 | rejects non-boolean completion', async ({request}) => {
  const create=await request.post('/api/tasks',{data:{title:`API ${randomUUID()}`}}); expect(create.status()).toBe(201); const task=await create.json();
  try { expect((await request.patch(`/api/tasks/${task.id}`,{data:{completed:'true'}})).status()).toBe(400); }
  finally { await request.delete(`/api/tasks/${task.id}`); }
});
