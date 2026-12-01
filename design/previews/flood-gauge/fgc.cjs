const { chromium } = require('playwright')
const OUT = '/home/user/riverwatcher/design/previews/flood-gauge/'
;(async () => {
  const b = await chromium.launch()
  for (const scheme of ['light', 'dark']) for (const [sn, o] of [['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['1200', { viewport: { width: 1200, height: 900 } }]]) {
    const ctx = await b.newContext({ ...o, colorScheme: scheme }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
    for (const [key, hash] of [['cumbria', '#county/cumbria'], ['ca12', '#postcode/CA12']]) {
      await p.goto('http://localhost:4641/' + hash); await p.waitForTimeout(1500)
      await p.evaluate(() => document.querySelectorAll('.warnings details').forEach((d) => (d.open = true)))
      const cards = p.locator('.warnings .alert')
      const a = await cards.nth(0).boundingBox(), z = await cards.nth(Math.min(1, (await cards.count()) - 1)).boundingBox()
      await p.screenshot({ path: `${OUT}c-${key}-${sn}-${scheme}.png`, clip: { x: 0, y: a.y - 8, width: o.viewport.width, height: z.y + z.height - a.y + 16 }, fullPage: true })
      if (key === 'cumbria' && sn === '390') { // a severe warning's colours, made up by changing the first card's class
        await p.evaluate(() => { const c = document.querySelector('.warnings .alert'); c.classList.remove('sev-2'); c.classList.add('sev-1') })
        await p.screenshot({ path: `${OUT}c-severe-${scheme}.png`, clip: { x: 0, y: a.y - 8, width: 390, height: a.height + 16 }, fullPage: true })
      }
      const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
      const btn = p.locator('.flood-gauge .link-button').first()
      let ok = 'no button'
      if (await btn.count()) { if (sn === '390') await btn.tap(); else await btn.click(); await p.waitForTimeout(900); ok = await p.evaluate(() => !!document.querySelector('[data-chosen]')) }
      console.log(scheme, sn, key, 'sideways', sw, 'tap', ok, errs.splice(0).join('|'))
    }
    await ctx.close()
  }
  await b.close()
})()
