import { test, expect } from '@playwright/test';

async function openDay(page, index) {
  await page.goto('/');
  await page.locator('.dates button').nth(index).click();
  await expect(page.locator('.dates button').nth(index)).toHaveAttribute('aria-pressed', 'true');
}

const rover = page => page.getByRole('button', { name: /ESP32 rover kit, 11:00 .*Available/ });

async function prepare(page, name) {
  await rover(page).click();
  await page.getByLabel('Team name').fill(name);
}

test('reserve, reload, cancel and rebook an hour without losing history', async ({ page }) => {
  await openDay(page, 2);
  await prepare(page, '   ');
  await expect(page.getByText('Confirm booking')).toBeDisabled();
  await page.getByLabel('Team name').fill('Team Orbit');
  await page.getByText('Confirm booking').click();
  await expect(page.getByRole('status')).toContainText('Booking confirmed');
  await openDay(page, 2);
  await page.getByRole('button', { name: /Cancel Team Orbit/ }).click();
  await page.getByText('Keep booking').click();
  await page.getByRole('button', { name: /Cancel Team Orbit/ }).click();
  await page.getByText('Yes, cancel').click();
  await expect(page.getByRole('status')).toContainText('Booking cancelled');
  await page.getByRole('button', { name: 'Cancelled', exact: true }).click();
  await expect(page.getByRole('listitem')).toContainText('Team Orbit');
  await page.getByRole('button', { name: 'Bookings', exact: true }).click();
  await prepare(page, 'Team Nova');
  await page.getByText('Confirm booking').click();
  await expect(page.getByRole('listitem')).toContainText('Team Nova');
});

test('a stale form preserves the team name and offers a different hour', async ({ page, context }) => {
  const other = await context.newPage();
  await openDay(page, 3);
  await openDay(other, 3);
  await prepare(page, 'Rover lab');
  await prepare(other, 'Sensors');
  await page.getByText('Confirm booking').click();
  await expect(page.getByRole('status')).toContainText('Booking confirmed');
  await other.getByText('Confirm booking').click();
  await expect(other.getByRole('alert')).toContainText('Another team');
  await expect(other.getByLabel('Team name')).toHaveValue('Sensors');
  await expect(other.getByRole('combobox', { name: 'Time' })).toHaveValue('');
  await other.getByRole('combobox', { name: 'Time' }).selectOption('12');
  await other.getByText('Confirm booking').click();
  await expect(other.getByRole('listitem')).toHaveCount(2);
});

test('phone layout supports switching equipment, keyboard dismissal and retry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDay(page, 4);
  await page.locator('.device-select select').selectOption({ index: 1 });
  await page.getByRole('button', { name: /Oscilloscope, 09:00 .*Available/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(390);
  await page.route('**/api/schedule*', route => route.abort(), { times: 1 });
  await page.getByLabel('Refresh schedule').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByText('Retry').click();
  await expect(page.getByRole('heading', { name: /Reservations/ })).toBeVisible();
});
