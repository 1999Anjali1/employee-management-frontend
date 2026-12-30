import { expect, Page } from '@playwright/test';

export type Role = 'HR admin' | 'Manager' | 'Employee';

export async function signIn(page: Page, role: Role) {
  await page.goto('/login');
  await page.getByRole('button', { name: role }).click();
  await expect(page.getByRole('heading', { name: /^Hello/ })).toBeVisible();
}

/** Opens a calendar field, moves forward to the right month and chooses the day. */
export async function pickDate(page: Page, field: string, day: string) {
  await page.getByRole('button', { name: field }).click();
  const shown = (await page.locator('[data-day]').first().getAttribute('data-day'))!;
  const month = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
  for (let left = month(day) - month(shown); left > 0; left--) {
    await page.getByRole('button', { name: 'Next month', exact: true }).last().click();
  }
  await page.locator(`[data-day="${day}"]`).click();
}

/** The Sunday of a week this many weeks from now, as YYYY-MM-DD, moved by some days. */
export function sundayIn(weeks: number, days = 0) {
  const date = new Date();
  date.setDate(date.getDate() - date.getDay() + weeks * 7 + days);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
}
