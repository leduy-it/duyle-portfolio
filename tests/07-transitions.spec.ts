import {expect,test} from 'playwright/test'
test.use({channel:'chrome'})
test('shared route transitions preserve navigation across the public platform',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/api/track',route=>route.fulfill({json:{ok:true}}))
  await page.goto('/')
  for(const path of ['/experience','/blog','/movie','/life','/pets','/arcade','/']) {
    await page.locator(`${path === '/' ? 'nav a' : 'header nav a'}[href="${path}"]`).first().click()
    await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : path+'$'}`))
    await expect(page.locator('main h1').first()).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth))
  }
  expect(errors).toEqual([])
})
