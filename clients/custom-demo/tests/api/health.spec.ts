import { test, expect } from '@playwright/test';
test('CUSTOM-API-01 | service health', async ({request}) => {
  const response=await request.get('/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({status:'ok'});
});
