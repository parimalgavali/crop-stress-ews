import { expect, test, type Page } from '@playwright/test';
const key = 'cropews.saved-fields.v1';
async function name(page: Page, value?: string) {
    return page.evaluate(({ key, value }) => {
        const snapshot = localStorage.getItem('cropews.local-data.v1');
        const wrapped = snapshot ? JSON.parse(snapshot) as Record<string, string> : null;
        if (value !== undefined) {
            const fields = JSON.stringify([{ field_id: 'learning-field', name: value, district: 'Soest' }]);
            if (wrapped)
                localStorage.setItem('cropews.local-data.v1', JSON.stringify({ ...wrapped, [key]: fields }));
            else
                localStorage.setItem(key, fields);
        }
        return JSON.parse(wrapped?.[key] ?? localStorage.getItem(key) ?? '[]')[0]?.name as string | undefined;
    }, { key, value });
}
test('real local server syncs two clients and preserves both sides of an offline conflict', async ({ browser }) => {
    const first = await browser.newContext(), second = await browser.newContext();
    for (const context of [first, second]) {
        await context.addInitScript(() => localStorage.setItem('cropews-intro-seen', '1'));
        await context.route('https://tile.openstreetmap.org/**', (r) => r.abort());
    }
    const a = await first.newPage(), b = await second.newPage();
    const username = `learn_${crypto.randomUUID().slice(0, 8)}`, password = crypto.randomUUID();
    const open = async (page: Page, create: boolean) => {
        await page.goto('/');
        await page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller)
            await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })); });
        await page.getByRole('button', { name: 'EN', exact: true }).click();
        const sync = page.getByRole('region', { name: 'Local learning workspace', exact: true });
        await sync.getByLabel('Account name', { exact: true }).fill(username);
        await sync.getByLabel('Password (at least 12 characters)').fill(password);
        await sync.getByRole('button', { name: create ? 'Create local account' : 'Sign in', exact: true }).click();
        await expect(sync).toContainText(`Signed in as: ${username}`);
        return sync;
    };
    const sa = await open(a, true);
    await name(a, 'North A');
    await sa.getByRole('checkbox', { name: /^Enable sync/ }).check();
    await sa.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(sa.getByRole('status')).toContainText('Last sync succeeded');
    const sb = await open(b, false);
    await sb.getByRole('checkbox', { name: /^Enable sync/ }).check();
    await sb.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(sb.getByRole('alert')).toContainText('Two versions');
    await sb.getByRole('checkbox', { name: /^I understand the server version/ }).check();
    await sb.getByRole('button', { name: 'Use server version' }).click();
    await expect(sb.getByRole('status')).toContainText('Last sync succeeded');
    expect(await name(b)).toBe('North A');
    await first.setOffline(true);
    await name(a, 'North A offline');
    await sa.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(sa.getByRole('status')).toContainText('Waiting for the local server');
    await name(b, 'North B');
    await sb.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(sb.getByRole('status')).toContainText('Last sync succeeded');
    await first.setOffline(false);
    await expect(sa.getByRole('alert')).toContainText('Two versions');
    expect(await name(a)).toBe('North A offline');
    expect(await name(b)).toBe('North B');
    await sa.getByRole('button', { name: 'Keep this browser version' }).click();
    await expect(sa.getByRole('status')).toContainText('Last sync succeeded');
    await sa.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(sa.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
    expect(await name(a)).toBe('North A offline');
    const cacheKeys = await a.evaluate(async () => (await Promise.all((await caches.keys()).map(async (key) => (await (await caches.open(key)).keys()).map((r) => r.url)))).flat());
    expect(cacheKeys.filter((url) => url.includes('/workspace/'))).toEqual([]);
    await first.close();
    await second.close();
});
