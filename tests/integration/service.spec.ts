import { test, expect } from '@playwright/test';
import { MemoryTaskRepository, TaskService } from '../../src/demo/tasks.mjs';
function setup() { const repo = new MemoryTaskRepository(); let id=0; return {repo, service: new TaskService(repo, () => String(++id))}; }

test('INT-01 | service persists normalized task in repository', () => {
  const {repo,service}=setup(); const task=service.create('  Review build  ');
  expect(repo.get(task.id)).toEqual({id:'1',title:'Review build',completed:false});
});
test('INT-02 | invalid input does not persist', () => {
  const {repo,service}=setup(); expect(() => service.create('x')).toThrow(); expect(repo.all()).toEqual([]);
});
test('INT-03 | update persists completion state', () => {
  const {repo,service}=setup(); const task=service.create('Review build');
  expect(service.update(task.id,true)?.completed).toBe(true); expect(repo.get(task.id)?.completed).toBe(true);
});
test('INT-04 | delete removes persisted task', () => {
  const {repo,service}=setup(); const task=service.create('Review build'); expect(service.remove(task.id)).toBe(true); expect(repo.get(task.id)).toBeUndefined();
});
test('INT-05 | unknown IDs do not create records', () => {
  const {repo,service}=setup(); expect(service.update('missing',true)).toBeUndefined(); expect(service.remove('missing')).toBe(false); expect(repo.all()).toEqual([]);
});
