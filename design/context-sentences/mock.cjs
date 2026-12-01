// Mock-up only: puts the new comparison rows (rows.json, real figures) into the built page's gauge details.
const { chromium } = require('playwright')
const rows = require('../ctx/rows.json')
const OUT = '/tmp/claude-0/-home-user/41a827cf-f91b-5993-911d-a508ca1f52eb/scratchpad/ctx/'
const cases = [
  ['loddiswell', '#postcode/TQ7', 'Loddiswell'],
  ['reading', '#postcode/RG4', 'Reading'],
  ['alverstone', '#combination/central-southern-england', 'Alverstone'],
  ['caton', '#postcode/LA2', 'Caton'],
]
const sizes = [['1200', { viewport: { width: 1200, height: 1400 } }], ['390', { viewport: { width: 390, height: 1700 }, isMobile: true, hasTouch: true }]]

;(async () => {
  const b = await chromium.launch()
  for (const scheme of ['light', 'dark']) {
    for (const [sn, o] of sizes) {
      const ctx = await b.newContext({ ...o, colorScheme: scheme })
      const p = await ctx.newPage()
      const errs = []
      p.on('pageerror', (e) => errs.push(e.message))
      for (const [key, hash, name] of cases) {
        await p.goto('http://localhost:4630/' + hash)
        await p.waitForTimeout(1800)
        const ref = Object.keys(rows).find((k) => rows[k].name === name)
        const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const target = sn === '1200' && hash.startsWith('#postcode')
          ? p.locator('tr', { has: p.locator('b', { hasText: new RegExp('^' + esc + '$') }) }).first()
          : p.locator('.gname, .end-item .gname', { hasText: new RegExp('^' + esc) }).first()
        const chosen = await p.evaluate((n) => [...document.querySelectorAll('.gname-chosen')].some((e) => e.textContent.startsWith(n)), name)
        if (!(await target.count())) { console.log('not found', key, sn); continue }
        if (!chosen) { if (sn === '390') await target.tap(); else await target.click() }
        await p.waitForTimeout(800)
        const res = await p.evaluate(({ add }) => {
          const ul = document.querySelector('#detail ul.cmp'); if (!ul) return 'no list'
          const lis = [...ul.querySelectorAll('li')]
          const key = (li) => li.querySelector('.k').textContent
          const after = lis.find((li) => key(li) === 'Since') || lis.find((li) => key(li) === 'This time of year')
          let at = after ? after.nextSibling : ul.firstChild
          for (const [k, v] of add) {
            if (k === 'Record gap') {
              const rec = lis.find((li) => key(li) === 'Highest on record')
              if (rec) { const t = rec.lastChild; t.textContent = t.textContent.replace(/\.$/, ', ' + v) }
              continue
            }
            const li = document.createElement('li')
            li.innerHTML = '<span class="k"></span>'; li.querySelector('.k').textContent = k; li.append(v)
            ul.insertBefore(li, at)
          }
          document.querySelector('#detail').scrollIntoView({ block: 'start' })
          return [...ul.querySelectorAll('li')].map((li) => key(li)).join(' | ')
        }, { add: rows[ref].rows })
        await p.waitForTimeout(300)
        const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
        console.log(scheme, sn, key, res, 'sideways', sw, errs.splice(0).join('|'))
        const box = await p.locator('#detail').boundingBox()
        const y = Math.max(0, (await p.evaluate(() => scrollY)) - 0)
        await p.screenshot({ path: `${OUT}mock-${key}-${sn}-${scheme}.png`, fullPage: false })
      }
      await ctx.close()
    }
  }
  await b.close()
})()
