import { expect, test } from '@playwright/test';
import { pickDate, signIn, sundayIn } from './helpers';

test('a visitor without a session is sent to the sign-in page', async ({ page }) => {
  await page.goto('/people');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText('Ask your HR team for an invite')).toBeVisible();
});

test('an employee requests leave and the manager approves it', async ({ browser }) => {
  const reason = `Family visit ${Date.now()}`;
  const employee = await (await browser.newContext()).newPage();
  await signIn(employee, 'Employee');
  await employee.goto('/leave?new=1');
  await pickDate(employee, 'First day', sundayIn(9));
  await pickDate(employee, 'Last day', sundayIn(9, 6));
  // Sunday to Saturday is 5 working days: Friday and Saturday do not count.
  await expect(employee.getByText(/5 working days/)).toBeVisible();
  await employee.getByLabel('Reason').fill(reason);
  await employee.getByRole('button', { name: 'Send request' }).click();
  const own = employee.getByRole('listitem').filter({ hasText: reason });
  await expect(own).toContainText('Pending');

  const manager = await (await browser.newContext()).newPage();
  await signIn(manager, 'Manager');
  await manager.goto('/leave?tab=team');
  const request = manager.getByRole('listitem').filter({ hasText: reason });
  await request.getByRole('button', { name: /Approve/ }).click();
  await expect(request.getByRole('button', { name: /Approve/ })).toHaveCount(0);

  await employee.reload();
  await expect(own).toContainText('Approved');
});

test('the assistant prepares a request but sends nothing before Confirm', async ({ page }) => {
  await signIn(page, 'Employee');
  await page.goto('/leave');
  const requests = page.getByRole('main').getByRole('listitem');
  await expect(requests.filter({ hasText: 'Annual leave' }).first()).toBeVisible();
  const before = await requests.count();
  await page.getByRole('button', { name: 'Ask assistant' }).click();
  await page
    .getByLabel(/question/i)
    .fill(`Book annual leave ${sundayIn(12)} to ${sundayIn(12, 1)}`);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Confirm' })).toBeVisible();
  await expect(requests).toHaveCount(before);
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText('Sent to your manager.')).toBeVisible();
});

test('only HR sees the pages for managing people', async ({ page }) => {
  await signIn(page, 'Employee');
  await expect(page.getByRole('link', { name: 'Activity' })).toHaveCount(0);
  await page.goto('/people');
  await expect(page.getByRole('link', { name: 'Add employee' })).toHaveCount(0);
  await page.goto('/people/new');
  await expect(page).not.toHaveURL(/\/people\/new/);
});

test('the filter works with the keyboard alone', async ({ page }) => {
  await signIn(page, 'HR admin');
  await page.goto('/people');
  const rows = page.getByRole('row');
  await expect(rows).toHaveCount(11); // a header and ten people
  await page.getByRole('combobox', { name: /Department/ }).focus();
  for (const key of ['Enter', 'ArrowDown', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
  await expect(page.getByRole('combobox', { name: 'Department: Finance' })).toBeFocused();
  await expect(rows).toHaveCount(4);
});

test('no page is wider than a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await signIn(page, 'HR admin');
  for (const path of [
    '/',
    '/people',
    '/people/4',
    '/people/new',
    '/leave?tab=team',
    '/calendar',
    '/documents',
    '/activity',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, path).toBeLessThanOrEqual(0);
  }
});
