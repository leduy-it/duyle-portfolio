import { expect, test } from 'playwright/test'

test.use({ channel: 'chrome' })

test('life timeline is separate from research and links to original posts', async ({ page }) => {
  await page.goto('/life')

  await expect(page.getByRole('heading', { name: /life, in frames/i })).toBeVisible()
  await expect(page.locator('header nav a[href="/life"]')).toBeVisible()
  await expect(page.locator('header nav a[href="/blog"]')).toBeVisible()

  const entries = page.locator('[data-life-entry]')
  await expect(entries).toHaveCount(11)
  await expect(page.getByText('03 OCT 2026')).toBeVisible()
  await expect(page.getByText('03 JUL 2022')).toBeVisible()
  await expect(page.getByText('22 MAR 2021')).toBeVisible()
  await expect(page.getByText('03 FEB 2021')).toBeVisible()
  await expect(page.locator('a[href*="facebook.com/stories/"]')).toHaveCount(0)
  await expect(page.locator('a[href*="instagram.com/leduy.py/p/"]')).toHaveCount(3)
  await expect(page.locator('#laptop-side-2023 video')).toHaveAttribute('src','/videos/life/archive/instagram-2023-12-21-laptop-side.mp4')
  await expect(page.locator('#highlights #laptop-side-2023')).toHaveCount(0)
  await expect(page.locator('#hello-hust img')).toHaveCount(4)
  await expect(page.locator('[data-fb-collection]')).toHaveCount(3)
  await expect(page.locator('#fb-laptop-2023 img')).toHaveAttribute('alt','At the laptop, 2023')
  expect(await page.locator('#timeline').evaluate(el=>el.compareDocumentPosition(document.querySelector('#highlights')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy()
  await expect(page.locator('[data-fb-highlight]')).toHaveCount(14)
  await expect(page.locator('#profile-archive img[src*="telegram"]')).toHaveCount(1)
  await expect(page.locator('#soict-hackathon img')).toHaveCount(5)
  await expect(page.locator('#camera-on video[src="/videos/life/facebook-camera-2026.mp4"]')).toHaveCount(1)
  await expect(page.locator('section[aria-labelledby="highlights-title"] [data-highlight]')).toHaveCount(12)
  await expect(page.locator('section[aria-labelledby="highlights-title"] [data-highlight] video')).toHaveCount(10)
  await expect(page.locator('[data-fb-highlight] video')).toHaveCount(10)
  await expect(page.locator('#fb-myday-2 video')).toHaveAttribute('src','/videos/life/archive/facebook-myday-mirror.mp4')
  await expect(page.locator('#fb-bao-2 img')).toHaveAttribute('alt','A dog in the pine grove')

  await page.locator('#desk-evening').scrollIntoViewIfNeeded()
  await expect.poll(() => page.locator('#desk-evening img[alt*="Duy"]').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
})

test('life timeline remains readable on a narrow screen with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/life')

  await expect(page.getByRole('heading', { name: /life, in frames/i })).toBeVisible()
  await expect(page.locator('[data-life-entry]')).toHaveCount(11)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await expect(page.locator('img[alt="Black-and-white portrait of Duy holding a leaf"]')).toBeVisible()
})

test('playing a local story emits a media event without counting another pageview', async ({ page }) => {
  const actions: { kind?: string; targetId?: string }[] = []
  await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' }))
  await page.route('**/api/track', async route => {
    const body = route.request().postDataJSON()
    if (body.kind) actions.push({ kind: body.kind, targetId: body.targetId })
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
  })
  await page.goto('/life')
  const video = page.locator('#camera-on video')
  await page.locator('#camera-on').getByRole('button',{name:/Play story/}).click()
  await expect.poll(()=>video.evaluate((el:HTMLVideoElement)=>!el.paused && el.currentTime>0)).toBe(true)
  await expect.poll(() => actions.some(action => action.kind === 'life_video_play' && action.targetId === 'camera-on')).toBe(true)
})


test('archived side-profile story plays locally in the timeline', async ({ page }) => {
  await page.goto('/life')
  const entry = page.locator('#timeline #laptop-side-2023')
  await entry.getByRole('button', { name: /Play story/ }).click()
  await expect.poll(() => entry.locator('video').evaluate((el: HTMLVideoElement) => !el.paused && el.currentTime > 0 && el.videoWidth === 720 && el.duration >= 14)).toBe(true)
})
