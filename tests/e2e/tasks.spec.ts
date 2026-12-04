import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('E2E-01 | opens task dashboard', async ({page}) => {
  await page.goto('/'); await expect(page).toHaveTitle('QA Task Lab'); await expect(page.getByRole('heading',{name:'QA Task Lab'})).toBeVisible();
});
test('E2E-02 | creates, completes and deletes a task', async ({page,request}) => {
  const title=`E2E ${randomUUID()}`;
  try {
    await page.goto('/'); await page.getByLabel('Task title').fill(title); await page.getByRole('button',{name:'Add task'}).click();
    const row=page.getByRole('listitem').filter({hasText:title}); await expect(row).toBeVisible();
    await row.getByRole('checkbox').check(); await expect(row).toHaveAttribute('data-completed','true');
    await page.reload(); await expect(row.getByRole('checkbox')).toBeChecked();
    await row.getByRole('button',{name:`Delete ${title}`}).click(); await expect(row).toHaveCount(0);
  } finally {
    const res=await request.get('/api/tasks'); if (res.ok()) { for (const task of await res.json()) if (task.title===title) await request.delete(`/api/tasks/${task.id}`); }
  }
});
test('E2E-03 | displays validation for invalid title', async ({page}) => {
  await page.goto('/'); await page.getByLabel('Task title').fill('x'); await page.getByRole('button',{name:'Add task'}).click(); await expect(page.getByRole('alert')).toHaveText('Title must contain 3 to 80 characters');
});
