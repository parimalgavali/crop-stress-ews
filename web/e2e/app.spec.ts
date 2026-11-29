import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const DATES = ['2024-05-05', '2024-05-10']

test.beforeEach(async ({ page }, testInfo) => {
  if (!testInfo.title.includes('intro'))
    await page.addInitScript(() => localStorage.setItem('cropews-intro-seen', '1'))
})
const square = (x: number) => ({
  type: 'Polygon',
  coordinates: [[[x, 51.5], [x + 0.01, 51.5], [x + 0.01, 51.51], [x, 51.51], [x, 51.5]]],
})
const fields = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', id: 'f1', geometry: square(8.0), properties: { field_id: 'f1', district: 'Soest', area_ha: 3.2, level: 'green' } },
    { type: 'Feature', id: 'f2', geometry: square(8.1), properties: { field_id: 'f2', district: 'Soest', area_ha: 5.0, level: 'red' } },
  ],
}
const reasons = [{ code: 'behind_neighbours', text_en: 'Crop is behind neighbouring fields', text_de: 'Bestand liegt hinter den Nachbarfeldern' }]
const risk = (date: string) => ({
  field_id: 'f2',
  year: 2024,
  date,
  district: 'Soest',
  horizons: [
    { days: 7, risk: 0.03, level: 'green', reasons },
    { days: 14, risk: 0.07, level: 'amber', reasons },
    { days: 21, risk: date === DATES[1] ? 0.3 : 0.05, level: date === DATES[1] ? 'red' : 'green', reasons },
  ],
})

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort())
  await page.route('**/api/dates?*', (r) => r.fulfill({ json: DATES }))
  await page.route('**/api/fields?*', (r) => r.fulfill({ json: fields }))
  await page.route('**/api/fields/*/risk?*', (r) => {
    const date = new URL(r.request().url()).searchParams.get('date') ?? DATES[0]
    return r.fulfill({ json: risk(date) })
  })
  await page.addInitScript(() => {
    ;(window as unknown as { spoken: string[] }).spoken = []
    window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      ;(window as unknown as { spoken: string[] }).spoken.push(`${u.lang}|${u.text}`)
      // utterances are chained via onend; fire it so the whole queue is captured
      queueMicrotask(() => u.onend?.(new Event('end') as never))
    }
  })
})

test('choose a field, see three traffic lights, hear it, step the season', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await expect(page.locator('.map canvas')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Local learning workspace', exact: true })).toHaveCount(0)

  const select = page.getByLabel('Field', { exact: true })
  await expect(select.locator('option')).toHaveCount(3)
  await expect(select.locator('option').nth(1)).toContainText('Field f1') // stable replay order
  await select.selectOption('f2')

  await expect(page.getByTestId('horizon-7')).toContainText('Low risk')
  await expect(page.getByTestId('horizon-14')).toContainText('Crop is behind neighbouring fields')
  await expect(page.getByTestId('horizon-21')).toContainText('Low risk')

  await page.getByRole('button', { name: /Listen/ }).click()
  const spoken = await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)
  expect(spoken[0]).toMatch(/^en-GB\|Field f2, Soest\./)
  expect(spoken.join(' ')).toContain('Next 7 days: Low risk')

  await page.getByRole('slider').fill('1')
  await expect(page.getByTestId('current-date')).toHaveText('10 May')
  await expect(page.getByTestId('horizon-21')).toContainText('High risk')

  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'DE' }).click()
  await expect(page.getByTestId('horizon-21')).toContainText('Hohes Risiko')
})

test('keyboard only: tab to the field list and the read-aloud button', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  const select = page.getByLabel('Field', { exact: true })
  await expect(select.locator('option')).toHaveCount(3)
  await select.focus()
  // Native type-ahead selects the first Field option without an OS popup.
  await page.keyboard.press('f')
  await expect(page.getByTestId('horizon-7')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /Listen/ })).toBeFocused()
})

test('live mode shows current conditions in plain words', async ({ page }) => {
  // Pin today near as_of so the stale-data notice (older than 7 days) doesn't appear.
  await page.clock.setFixedTime(new Date('2026-11-02T10:00:00'))
  await page.route('**/live/latest.json', (r) =>
    r.fulfill({
      json: {
        as_of: '2026-11-01',
        attribution: 'test',
        fields: {
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', id: 'LWK-1', geometry: square(8.0), properties: { field_id: 'LWK-1', district: 'Soest', area_ha: 4, declared_crop: 'Mais', level: null } },
          ],
        },
        conditions: {
          'LWK-1': { s2_date: '2026-10-28', s2_days_ago: 4, ndvi: 0.7, ndvi_change: 0.2, s1_days_ago: 1, vv_change_db: 0.1, rain_30d_mm: 55, tmean_7d_c: 6, tmin_7d_c: 1 },
        },
        season: {
          fields: { 'LWK-1': [['2026-10-08', 0.5], ['2026-10-28', 0.7]] },
          peers: { Soest: [['2026-10-08', 0.45], ['2026-10-28', 0.5]] },
          peer_kind: 'all',
        },
      },
    }),
  )
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Live' }).click()
  await expect(page.getByTestId('live-date')).toHaveText('1 November')
  await page.getByLabel('Field', { exact: true }).selectOption('LWK-1')
  const lines = page.getByTestId('live-lines')
  await expect(lines).toContainText('Last clear satellite image: 4 days ago')
  await expect(lines).toContainText('Green crop cover, getting greener')
  await expect(lines).toContainText('Rain in the last 30 days: 55 mm')
  await expect(page.getByRole('img', { name: /Comparison unavailable: contributing-field count is unknown/ })).toBeVisible()
  await page.route('https://planetarycomputer.microsoft.com/api/stac/v1/search', (r) =>
    r.fulfill({ json: { type: 'FeatureCollection', features: [] } }),
  )
  await page.getByRole('button', { name: /Show satellite photo/ }).click()
  await expect(page.getByRole('alert')).toHaveText('No satellite photo found for this date.')
  await page.getByRole('button', { name: /Looks fine/ }).click()
  await expect(page.getByRole('status').filter({ hasText: 'You checked it on' })).toContainText('You checked it on')
  await page.reload()
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Live' }).click()
  await page.getByLabel('Field', { exact: true }).selectOption('LWK-1')
  await expect(page.getByRole('status').filter({ hasText: 'You checked it on' })).toContainText('looks fine')
  await page.getByRole('button', { name: /Listen/ }).click()
  const spoken = await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)
  const spokenText = spoken.map((x) => x.replace(/^[^|]+\|/, '')).join(' ')
  expect(spokenText).toMatch(/^Field LWK-1, Soest\./)
  expect(spokenText).toContain('Last clear satellite image')
  expect(spokenText).toContain('No forecast is available')
  expect(spokenText).toMatch(/You checked it on .*: looks fine\./)
  expect(spokenText).toContain('Greenness since 1 October: from 0.50 to 0.70')
  await page.getByRole('button', { name: 'Start a field visit' }).click()
  await expect(page.getByRole('heading', { name: 'Your field visit' })).toBeVisible()
  await expect(page.getByText('No forecast is available. This does not mean low risk.', { exact: true })).toBeVisible()
  await expect(page.getByTestId('live-lines')).not.toBeVisible()
  await page.getByRole('button', { name: 'Record what you saw' }).click()
  await page.getByLabel('What did you see?').selectOption('standing_water')
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 4; return c.toDataURL('image/png').split(',')[1] })
  const photo = { name: 'water.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
  await page.getByLabel('Photo (optional)', { exact: true }).setInputFiles(photo)
  await expect(page.getByRole('img', { name: 'Visit photo preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Remove photo', exact: true }).click()
  await expect(page.getByRole('img', { name: 'Visit photo preview' })).toHaveCount(0)
  await page.getByLabel('Photo (optional)', { exact: true }).setInputFiles(photo)
  await expect(page.getByRole('img', { name: 'Visit photo preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByRole('img', { name: 'Photo saved with this visit' })).toHaveAttribute('src', /^data:image\/jpeg;base64,/)

  await expect(page.getByRole('status').filter({ hasText: 'Saved: visit on' })).toBeVisible()
  const downloadedCsv = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export all visits (CSV)' }).click()
  const csvDownload = await downloadedCsv
  const csv = await readFile((await csvDownload.path())!, 'utf8')
  expect(csvDownload.suggestedFilename()).toMatch(/field-visits-.*\.csv$/)
  expect(csv).toContain('"LWK-1","Not named"')
  expect(csv).toContain('"standing water","not sure","not sure","Not reviewed"')
  await expect(page.getByText('CSV is for reading in a spreadsheet', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export all records (JSON)' })).toBeVisible()

  await page.getByRole('button', { name: /Listen/ }).click()
  await expect.poll(async () => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.join(' '))).toContain('These are inspection prompts')
  await page.getByRole('button', { name: 'Return to full Live view' }).click()
  await expect(page.getByTestId('live-lines')).toBeVisible()

})

test('check my field: draw corners, then read satellite data for that polygon', async ({ page }) => {
  await page.route('**/live/latest.json', (r) =>
    r.fulfill({ json: { as_of: '2026-11-01', attribution: 'test', fields: { type: 'FeatureCollection', features: [] }, conditions: {} } }),
  )
  let searched: unknown = null
  await page.route('https://planetarycomputer.microsoft.com/api/stac/v1/search', (r) => {
    searched = r.request().postDataJSON()
    return r.fulfill({ json: { type: 'FeatureCollection', features: [] } })
  })
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Live' }).click()
  await page.getByRole('button', { name: /Check my field/ }).click()
  const map = page.locator('.map')
  const box = (await map.boundingBox())!
  const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2]
  for (const [dx, dy] of [[0, 0], [60, 0], [0, 60]]) await page.mouse.click(cx + dx, cy + dy)
  await expect(page.getByTestId('corners')).toHaveText('Corners: 3')
  await page.getByRole('button', { name: /Done/ }).click()
  await expect(page.getByRole('alert')).toHaveText('No satellite images found for this field in the last 60 days.')
  expect((searched as { intersects: { type: string } }).intersects.type).toBe('Polygon')
})

test('a shared ?field= link opens the Live card and the address bar follows', async ({ page }) => {
  await page.route('**/live/latest.json', (r) =>
    r.fulfill({
      json: {
        as_of: '2026-11-01',
        attribution: 'test',
        fields: {
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', id: 'LWK-1', geometry: square(8.0), properties: { field_id: 'LWK-1', district: 'Soest', area_ha: 4, declared_crop: 'Mais', level: null } },
          ],
        },
        conditions: {
          'LWK-1': { s2_date: '2026-10-28', s2_days_ago: 4, ndvi: 0.7, ndvi_change: 0.2, s1_days_ago: 1, vv_change_db: 0.1, rain_30d_mm: 55, tmean_7d_c: 6, tmin_7d_c: 1 },
        },
      },
    }),
  )
  await page.goto('/?field=LWK-1')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await expect(page.getByLabel('Field', { exact: true })).toHaveValue('LWK-1')
  await expect(page.getByTestId('live-lines')).toContainText('Last clear satellite image')
  await page.locator('details.more > summary').click()
  await expect(page.getByRole('button', { name: '🔗 Link to this field' })).toBeVisible()

  // Switching off Live clears the link target again
  await page.getByRole('button', { name: '2024' }).click()
  await expect(page).not.toHaveURL(/field=/)

  // Unknown field id: no crash, shows the "no data" hint
  await page.goto('/?field=DOES-NOT-EXIST')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await expect(page.getByLabel('Field', { exact: true })).toHaveValue('')
  await expect(page.getByText('This field is not monitored.')).toBeVisible()
})

test('live mode: next/previous buttons walk the monitored fields', async ({ page }) => {
  const cond = { s2_date: '2026-10-28', s2_days_ago: 4, ndvi: 0.7, ndvi_change: 0.2, s1_days_ago: 1, vv_change_db: 0.1, rain_30d_mm: 55, tmean_7d_c: 6, tmin_7d_c: 1 }
  await page.route('**/live/latest.json', (r) =>
    r.fulfill({
      json: {
        as_of: '2026-11-01',
        attribution: 'test',
        fields: {
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', id: 'LWK-1', geometry: square(8.0), properties: { field_id: 'LWK-1', district: 'Soest', area_ha: 4, declared_crop: 'Mais', level: null } },
            { type: 'Feature', id: 'LWK-2', geometry: square(8.2), properties: { field_id: 'LWK-2', district: 'Soest', area_ha: 3, declared_crop: 'Mais', level: null } },
          ],
        },
        conditions: { 'LWK-1': cond, 'LWK-2': cond },
      },
    }),
  )
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Live' }).click()
  const select = page.getByLabel('Field', { exact: true })
  const next = page.getByRole('button', { name: /Next field/ })
  const prev = page.getByRole('button', { name: /Previous field/ })
  await expect(prev).toBeDisabled()
  await next.click()
  await expect(select).toHaveValue('LWK-1')
  await next.click()
  await expect(select).toHaveValue('LWK-2')
  await expect(next).toBeDisabled()
  await prev.click()
  await expect(select).toHaveValue('LWK-1')
})

test('live mode: print stylesheet shows a one-page field report', async ({ page }) => {
  await page.route('**/live/latest.json', (r) =>
    r.fulfill({
      json: {
        as_of: '2026-11-01',
        attribution: 'test',
        fields: {
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', id: 'LWK-1', geometry: square(8.0), properties: { field_id: 'LWK-1', district: 'Soest', area_ha: 4, declared_crop: 'Mais', level: null } },
          ],
        },
        conditions: {
          'LWK-1': { s2_date: '2026-10-28', s2_days_ago: 4, ndvi: 0.7, ndvi_change: 0.2, s1_days_ago: 1, vv_change_db: 0.1, rain_30d_mm: 55, tmean_7d_c: 6, tmin_7d_c: 1 },
        },
      },
    }),
  )
  await page.goto('/')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Live' }).click()
  await page.getByLabel('Field', { exact: true }).selectOption('LWK-1')
  await page.locator('details.more > summary').click()
  await expect(page.getByRole('button', { name: /Print this card/ })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByTestId('print-report')).toBeVisible()
  await expect(page.getByTestId('print-report')).toContainText('?field=LWK-1')
  await expect(page.getByRole('button', { name: /Print this card/ })).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
})

test('intro: shown once, reopened with ?', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: 'How it works' })).toBeVisible()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'How it works' }).click()
  await expect(page.getByRole('dialog', { name: 'How it works' })).toBeVisible()
})

test('no basemap toggle is shown (ADR 0048 removal)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.basemap-toggle')).toHaveCount(0)
})

test('saved Live fields keep their names after reload and reopen the original field', async ({ page }) => {
  await page.route('**/live/latest.json', (r) => r.fulfill({ json: {
    as_of: '2026-11-26', attribution: 'test',
    fields: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, declared_crop: 'wheat' } })) },
    conditions: { f1: {}, f2: {} },
  } }))
  await page.goto('/?field=f2')
  await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: 'EN' }).click()
  const mine = page.getByRole('region', { name: 'My fields', exact: true })
  await mine.getByLabel('Name for this field').fill('Behind the barn')
  await mine.getByRole('button', { name: 'Save field name' }).click()
  await expect(mine.getByRole('status')).toContainText('Saved on this device')
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my backup' }).click()
  const file = await downloaded
  expect(file.suggestedFilename()).toMatch(/^crop-ews-backup-.*\.json$/)
  const { readFile } = await import('node:fs/promises')
  const backup = JSON.parse(await readFile((await file.path())!, 'utf8'))
  expect(backup.schema_version).toBe(1)
  expect(backup.saved_fields[0]).toMatchObject({ field_id: 'f2', name: 'Behind the barn' })
  await page.reload()
  await expect(mine.getByRole('button', { name: 'Behind the barn', exact: true })).toBeVisible()
  await page.getByLabel('Field', { exact: true }).selectOption('f1')
  await mine.getByRole('button', { name: 'Behind the barn', exact: true }).click()
  await expect(page.getByLabel('Field', { exact: true })).toHaveValue('f2')
  await expect(mine).toContainText('No forecast available')
  await mine.getByRole('button', { name: 'Remove: Behind the barn' }).click()
  await expect(mine).toContainText('No saved fields yet')
  await page.getByLabel('Choose a backup file').setInputFiles((await file.path())!)
  await expect(page.getByRole('button', { name: 'Restore this backup' })).toBeVisible()
  await page.getByLabel('Replace existing work', { exact: true }).check()
  await expect(page.getByRole('button', { name: 'Restore this backup' })).toBeDisabled()
  await page.getByLabel('I understand this replaces my saved fields, groups, checks and visit records.').check()
  await page.getByRole('button', { name: 'Restore this backup' }).click()
  await expect(mine.getByRole('button', { name: 'Behind the barn', exact: true })).toBeVisible()
  await page.reload()
  await expect(mine.getByRole('button', { name: 'Behind the barn', exact: true })).toBeVisible()
})


test('intro keyboard focus stays inside help and returns to its opener', async ({ page }) => {
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  const close = dialog.getByRole('button')
  await expect(close).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).not.toBeVisible()
  const help = page.getByRole('button', { name: /How it works|So funktioniert es/, exact: true })
  await help.focus(); await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(help).toBeFocused()
})

test('keyboard visits can read a Live card, open details and save a visit', async ({ page }) => {
  await page.route('**/live/latest.json', (r) => r.fulfill({ json: {
    as_of: '2026-11-26', attribution: 'test', fields: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, declared_crop: 'wheat' } })) },
    conditions: { f1: {}, f2: {} },
  } }))
  await page.goto('/?field=f2')
  await page.getByRole('button', { name: /Listen/ }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.length)).toBeGreaterThan(0)
  await page.locator('details.more > summary').focus(); await page.keyboard.press('Enter')
  await page.getByText('📝 Field visit record', { exact: true }).focus(); await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Record what you saw' }).focus(); await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Save record', exact: true }).focus(); await page.keyboard.press('Enter')
  await expect(page.getByText(/Saved: visit on/)).toBeVisible()
})

for (const lang of ['EN', 'DE']) {
  test(`${lang}: small phone and enlarged text keep controls reachable without horizontal scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.route('**/live/latest.json', (r) => r.fulfill({ json: {
      as_of: '2026-11-26', attribution: 'test',
      fields: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, declared_crop: 'wheat' } })) },
      conditions: { f1: {}, f2: {} },
      forecast: { Soest: { fc_to: '2026-12-01', fc_rain_5d_mm: 20, fc_tmin_5d_c: -10, fc_frost_days: 2,
        fc_days: Array.from({ length: 5 }, (_, i) => ({ date: `2026-11-${26 + i}`, pr: 12, tmin: -10, tmax: 12 })) } },
    } }))
    await page.goto('/')
    await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: lang }).click()
    await page.addStyleTag({ content: ':root { font-size: 36px; }' })
    const select = page.locator('#field-select')
    await expect(select.locator('option')).toHaveCount(3)
    await select.selectOption('f2')
    const next = page.getByRole('button', { name: lang === 'EN' ? 'Next date' : 'Nächstes Datum', exact: true })
    await next.scrollIntoViewIfNeeded()
    await next.click()
    await expect(page.getByTestId('current-date')).toHaveText(lang === 'EN' ? '10 May' : '10. Mai')
    const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 }).map((el) => `${el.tagName}.${el.className}`))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), overflow.join(', ')).toBe(true)
    const listen = page.getByRole('button', { name: lang === 'EN' ? /Listen/ : /Vorlesen/ })
    await listen.scrollIntoViewIfNeeded()
    const box = await listen.boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(48)
    await listen.click()
    await page.getByRole('button', { name: lang === 'EN' ? 'How it works' : 'So funktioniert es', exact: true }).click()
    const close = page.getByRole('dialog').getByRole('button')
    await close.scrollIntoViewIfNeeded(); await close.click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await page.getByRole('button', { name: lang === 'EN' ? 'Live' : 'Aktuell', exact: true }).click()
    await expect(select.locator('option')).toHaveCount(3)
    await select.selectOption('f2')
    const save = page.getByRole('button', { name: lang === 'EN' ? 'Save field name' : 'Feldname speichern' })
    await save.scrollIntoViewIfNeeded(); await save.click()
    const backup = page.getByRole('button', { name: lang === 'EN' ? 'Download my backup' : 'Meine Sicherung herunterladen' })
    await backup.scrollIntoViewIfNeeded()
    expect((await backup.boundingBox())!.height).toBeGreaterThanOrEqual(48)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  })
}

for (const lang of ['EN', 'DE']) {
  test(`${lang}: satellite explanations and one upper speaker stay consistent`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.route('**/live/latest.json', (r) => r.fulfill({ json: {
      as_of: '2026-11-26', attribution: 'test',
      fields: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, declared_crop: 'wheat' } })) },
      conditions: { f2: { s2_date: '2026-11-24', s2_days_ago: 2, ndvi: 0.33 } },
      season: { fields: { f2: [['2026-10-05', 0.23], ['2026-11-24', 0.33]] }, peers: { Soest: [['2026-10-05', 0.4], ['2026-11-24', 0.5]] }, peer_kind: 'all',
        peer_support: { Soest: { '2026-11-24': { count: 5, previous_count: 6, retained_from_previous: 4 } } } },
      subfield: { f2: { date: '2026-11-24', assessment: { status: 'insufficient', usable_pixels: 2, clear_fraction: 0.1 }, zones: [],
        quality: { clear: 0.1, cloud_shadow: 0.9, unstable: true, interior_px: 20 },
        grid: { h: 1, w: 2, ndvi: [[0.33, null]], zone_cells: [] } } },
    } }))
    await page.goto('/?field=f2')
    await page.getByRole('group', { name: /Language|Sprache/ }).getByRole('button', { name: lang }).click()
    const chart = page.getByTestId('season-chart')
    await expect(chart).toContainText(lang === 'EN' ? 'Mixed monitored crops · Soest' : 'Gemischte beobachtete Kulturen · Soest')
    await expect(chart).toContainText(lang === 'EN' ? '5 contributing fields' : '5 beitragende Felder')
    await expect(chart).toContainText(lang === 'EN' ? 'Contributing fields changed' : 'tragen andere Felder bei')
    const patch = page.getByRole('img', { name: lang === 'EN' ? /Not enough clear detail/ : /Nicht genug klare Bilddetails/ })
    await expect(patch).toBeVisible()
    await page.context().grantPermissions(['geolocation'])
    await page.context().setGeolocation({ latitude: 51, longitude: 8, accuracy: 80 })
    await page.getByRole('button', { name: lang === 'EN' ? 'Show my position once' : 'Meine Position einmal anzeigen' }).click()
    await expect(page.getByRole('status').filter({ hasText: '80 m' })).toContainText('51.000000, 8.000000')
    await expect(page.getByRole('status').filter({ hasText: '80 m' })).toContainText(lang === 'EN' ? 'cannot be placed' : 'nicht angezeigt')
    await page.getByRole('button', { name: lang === 'EN' ? 'Clear my position' : 'Meine Position löschen' }).click()
    await expect(page.getByRole('status').filter({ hasText: '80 m' })).toHaveCount(0)

    await expect(page.locator('.upper-read-button')).toHaveCount(1)
    await expect(page.locator('.card .speak')).toHaveCount(0)
    await patch.scrollIntoViewIfNeeded()
    expect((await page.locator('.upper-read-button').boundingBox())!.y).toBeLessThan(20)
    await page.locator('.upper-read-button').click()
    await expect.poll(async () => (await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).join(' ')).toContain(lang === 'EN' ? 'Not enough clear detail' : 'Nicht genug klare Bilddetails')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  })
}

test('replay date changes keep field identity and order when risk rankings reverse', async ({ page }) => {
  await page.route('**/api/fields?*', (route) => {
    const later = new URL(route.request().url()).searchParams.get('date') === DATES[1];
    return route.fulfill({ json: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, level: (f.properties.field_id === 'f1') === later ? 'red' : 'green' } })) } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByRole('button', { name: '2024', exact: true }).click();
  const select = page.getByLabel('Field', { exact: true });
  await expect(select.locator('option')).toHaveCount(3);
  await select.selectOption('f2');
  const ids = await select.locator('option').evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
  await expect(select.locator('option:checked')).toContainText('Field f2');
  await page.getByRole('button', { name: 'Next date', exact: true }).click();
  await expect(page.getByTestId('current-date')).toHaveText('10 May');
  await expect(select.locator('option[value="f1"]')).toContainText('High risk');
  await expect(select).toHaveValue('f2');
  await expect(select.locator('option:checked')).toContainText('Field f2');
  expect(await select.locator('option').evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value))).toEqual(ids);
  await expect(page.getByTestId('horizon-21')).toContainText('High risk');
  await page.getByRole('button', { name: 'Previous date', exact: true }).click();
  await expect(page.getByTestId('horizon-21')).toContainText('Low risk');
  await expect(select).toHaveValue('f2');
});

test('adviser report previews selected visits and only downloads opted-in private details', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cropews.observations.v1', JSON.stringify([{ schema_version: 1, field_id: 'f2', observed_at: '2026-11-29', observer_type: 'farmer', symptom: 'standing_water', severity: null, suspected_cause: 'unknown', review_status: 'unreviewed', note: 'PRIVATE GATE CODE', location: { latitude: 51.123456, longitude: 8.987654, accuracy_m: 4, recorded_at: '2026-11-29T01:00:00Z' } }])));
  await page.route('**/live/latest.json', (route) => route.fulfill({ json: { as_of: '2026-11-28', attribution: 'test', fields: { ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, declared_crop: 'wheat' } })) }, conditions: { f2: {} } } }));
  await page.goto('/?field=f2');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByText('More things you can do', { exact: true }).click();
  await page.getByRole('button', { name: 'Prepare adviser report' }).click();
  const report = page.getByRole('region', { name: 'Field visit report', exact: true });
  await report.getByRole('checkbox', { name: /2026-11-29/ }).check();
  const preview = page.frameLocator('iframe[title="Report preview"]');
  await expect(preview.locator('body')).toContainText('standing water');
  await expect(preview.locator('body')).not.toContainText('PRIVATE GATE CODE');
  await report.getByRole('checkbox', { name: 'Include private notes' }).check();
  await expect(preview.locator('body')).toContainText('PRIVATE GATE CODE');
  await report.getByRole('checkbox', { name: 'Include private notes' }).uncheck();
  const downloaded = page.waitForEvent('download');
  await report.getByRole('button', { name: 'Download report (HTML)' }).click();
  const file = await downloaded; const html = await readFile((await file.path())!, 'utf8');
  expect(html).toContain('standing water'); expect(html).toContain('2026-11-28');
  expect(html).not.toContain('PRIVATE GATE CODE'); expect(html).not.toContain('51.123456');
});

test('boundary file preview requires approval and imported fields never become monitored forecasts', async ({ page }) => {
  await page.route('**/live/latest.json', (route) => route.fulfill({ json: { as_of: '2026-11-29', attribution: 'test', fields: { type: 'FeatureCollection', features: [] }, conditions: {} } }));
  await page.goto('/?field=unknown'); await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByText('Import field boundaries', { exact: true }).click();
  const file = { type: 'FeatureCollection', contract: 'cropews-fields', contract_version: 1, crs: { properties: { name: 'EPSG:4326' } }, features: [{ type: 'Feature', properties: { field_id: 'north', name: 'North farm' }, geometry: square(8) }] };
  await page.getByLabel('Choose GeoJSON field file').setInputFiles({ name: 'fields.geojson', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByRole('img', { name: 'Boundary preview: North farm' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('cropews.saved-fields.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Add previewed fields' }).click();
  const mine = page.getByRole('region', { name: 'My fields', exact: true });
  await expect(mine.getByRole('button', { name: 'North farm', exact: true })).toBeDisabled();
  await expect(mine).toContainText('not a monitored field');
  await page.reload(); await page.getByRole('button', { name: 'EN', exact: true }).click();
  await mine.getByRole('button', { name: 'Remove: North farm', exact: true }).click();
  await expect(mine.getByRole('button', { name: 'North farm', exact: true })).toHaveCount(0);
});

test('local groups create, rename, filter and remove without deleting saved fields', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cropews.saved-fields.v1', JSON.stringify([{ field_id: 'a', name: 'North plot', district: 'Soest' }, { field_id: 'b', name: 'South plot', district: 'Soest' }])));
  await page.route('**/live/latest.json', (r) => r.fulfill({ json: { as_of: '2026-11-29', attribution: 'test', fields: { type: 'FeatureCollection', features: [] }, conditions: {} } }));
  await page.goto('/?field=unknown'); await page.getByRole('button', { name: 'EN', exact: true }).click();
  const groups = page.getByRole('region', { name: 'Field groups', exact: true });
  await groups.locator('summary').filter({ hasText: /^Field groups$/ }).click();
  await groups.getByLabel('New group name').fill('North farm'); await groups.getByRole('button', { name: 'Create group', exact: true }).click();
  await groups.locator('summary').filter({ hasText: /^North farm$/ }).click();
  await groups.getByRole('checkbox', { name: 'North plot', exact: true }).check();
  await groups.getByLabel('Filter My fields by group').selectOption({ label: 'North farm' });
  const mine = page.getByRole('region', { name: 'My fields', exact: true });
  await expect(mine.getByRole('button', { name: 'North plot', exact: true })).toBeVisible();
  await expect(mine.getByRole('button', { name: 'South plot', exact: true })).toHaveCount(0);
  await groups.getByLabel('Rename group: North farm').fill('Home farm');
  await groups.getByRole('button', { name: 'Rename group', exact: true }).click();
  await expect(groups.getByLabel('Filter My fields by group').locator('option:checked')).toHaveText('Home farm');
  await groups.getByRole('button', { name: 'Remove group: Home farm', exact: true }).click();
  await expect(mine.getByRole('button', { name: 'South plot', exact: true })).toBeVisible();
});

for (const lang of ['EN','DE'] as const) {
  test(`${lang}: season playback needs a field and stops when the selection changes`, async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: lang, exact: true }).click();
    const play = page.getByRole('button', { name: lang === 'EN' ? 'Play season' : 'Saison abspielen', exact: true });
    const field = page.getByLabel(lang === 'EN' ? 'Field' : 'Feld', { exact: true });
    await expect(field.locator('option')).toHaveCount(3);
    await expect(play).toBeDisabled();
    await expect(page.getByText(lang === 'EN' ? 'Choose a field to play the season.' : 'Wählen Sie ein Feld, um die Saison abzuspielen.', { exact: true })).toBeVisible();
    const date = await page.getByTestId('current-date').textContent();
    await page.clock.fastForward(2400);
    await expect(page.getByTestId('current-date')).toHaveText(date!);
    await field.selectOption('f2'); await expect(play).toBeEnabled();
    await play.click();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await page.clock.fastForward(1200);
    await expect(page.getByTestId('current-date')).toHaveText(lang === 'EN' ? '10 May' : '10. Mai');
    await expect(field).toHaveValue('f2');
    await page.getByRole('slider').fill('0');
    await play.click();
    await field.selectOption('f1');
    await expect(play).toBeVisible();
    await page.clock.fastForward(2400);
    await expect(page.getByTestId('current-date')).toHaveText(date!);
    await field.selectOption(''); await expect(play).toBeDisabled();
    await page.clock.fastForward(2400);
    await expect(page.getByTestId('current-date')).toHaveText(date!);
  });
}

test('late dates from an old season cannot overwrite the selected year', async ({ page }) => {
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/dates?*', async (route) => {
    const year = new URL(route.request().url()).searchParams.get('year');
    if (year === '2024') { await pending; await route.fulfill({ json: ['2024-05-05'] }); }
    else await route.fulfill({ json: ['2025-06-01'] });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByRole('button', { name: '2025', exact: true }).click();
  await expect(page.getByTestId('current-date')).toHaveText('1 June');
  const oldResponse = page.waitForResponse((r) => r.url().includes('/api/dates?') && r.url().includes('2024'));
  release!(); await oldResponse;
  await expect(page.getByTestId('current-date')).toHaveText('1 June');
});
