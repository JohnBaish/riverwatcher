const { chromium } = require('playwright')
const OUT = '/home/user/riverwatcher/design/previews/flood-gauge-styles/'
const css = `
.optA .flood-gauge { border-left: 6px solid var(--stripe); padding: 2px 0 2px 10px; }
.optB .jchip { margin-left: 4px; vertical-align: 1px; }
.optC .fg-panel { margin: 12px -4px 10px; padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--stripe) 22%, transparent); border-left: 6px solid var(--stripe); }
.optC .fg-kicker { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--color-neutral-700); margin-bottom: 4px; }
.optC .fg-name { font-weight: 700; color: var(--color-text); }
`
;(async () => {
  const b = await chromium.launch()
  for (const scheme of ['light', 'dark']) for (const opt of ['A', 'B', 'C']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: scheme })
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
    await p.goto('http://localhost:4641/#county/cumbria'); await p.waitForTimeout(1500)
    await p.addStyleTag({ content: css })
    await p.evaluate((opt) => {
      document.querySelectorAll('.warnings details').forEach((d) => (d.open = true))
      document.body.classList.add('opt' + opt)
      for (const el of document.querySelectorAll('.flood-gauge')) {
        const btn = el.querySelector('.link-button'); const name = btn ? btn.textContent : ''
        const label = el.textContent.match(/\((.*)\)$/)[1]
        const kind = label.startsWith('very high') ? 'very-high' : 'high'
        el.style.setProperty('--stripe', `var(--j-${kind === 'very-high' ? 'vhigh' : 'high'})`)
        const nameHtml = btn ? btn.outerHTML : name
        const chip = `<span class="jchip ${kind}">${label.charAt(0).toUpperCase() + label.slice(1)}</span>`
        if (opt === 'B') el.innerHTML = `A gauge in this area: ${nameHtml} ${chip}`
        if (opt === 'C') { el.classList.remove('area-about'); el.innerHTML = `<div class="fg-panel" style="--stripe:var(--j-${kind === 'very-high' ? 'vhigh' : 'high'})"><div class="fg-kicker">A gauge in this area</div><span class="fg-name">${nameHtml}</span> · ${label.charAt(0).toUpperCase() + label.slice(1)}</div>` }
      }
    }, opt)
    await p.waitForTimeout(300)
    const cards = p.locator('.warnings .alert')
    const box1 = await cards.nth(0).boundingBox(), box2 = await cards.nth(1).boundingBox()
    await p.screenshot({ path: `${OUT}opt${opt}-${scheme}.png`, clip: { x: 0, y: box1.y - 8, width: 390, height: box2.y + box2.height - box1.y + 16 }, fullPage: true })
    const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    console.log(opt, scheme, 'sideways', sw, errs.join('|'))
    await ctx.close()
  }
  await b.close()
})()
