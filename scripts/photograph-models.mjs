/**
 * Photographs the model websites for the home and Work pages (public/sites).
 * Run it after changing one of them, so its picture still matches the page it
 * opens into:
 *
 *   npm i --no-save playwright && npx playwright install chromium
 *   npm run build && npm start                          (leave it running)
 *   node scripts/photograph-models.mjs                  all twelve, about ten minutes
 *   node scripts/photograph-models.mjs barber tattoo    only these
 *
 * SITE=http://localhost:3000 says where the site is running. CHROME=/path/to/chrome
 * uses a browser you already have.
 *
 * Every picture is taken at 10.40 on a Thursday, so opening hours and dates do
 * not change from one run to the next.
 */
import fs from 'node:fs'
import { chromium, devices } from 'playwright'
import sharp from 'sharp'

const SITE = process.env.SITE ?? 'http://localhost:3000'
const OUT = 'public/sites'
const NOW = new Date('2026-11-12T10:40:00Z')
/** The strip along the top of a model website. It is cropped off; the page puts it back when the picture opens. */
const STRIP = 40
const PHONE = { viewport: { width: 390, height: 820 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent }
const WIDE = { viewport: { width: 1440, height: 940 }, deviceScaleFactor: 2 }

const ALL = ['heating', 'bakery', 'lashes', 'grooming', 'barber', 'florist', 'electrician', 'windows', 'personal-trainer', 'tattoo', 'garage', 'photographer']

/** The working parts shown on the home page: which site, what to press first, and where to stand. `at` is an element, `down` how far below its top. */
const PARTS = [
  {
    name: 'bookings', slug: 'grooming', at: '#book', down: 14,
    async press(p) {
      await p.locator('#book input[value="2026-11-13|Jess|10.30"]').check({ force: true })
      await p.locator('#book input:not([type=radio])').first().fill('Biscuit')
    },
  },
  {
    name: 'orders', slug: 'bakery', at: '#cakes', down: 738,
    async press(p) {
      await p.getByText('8 inch, serves').first().click({ force: true })
      await p.locator('#cakes input[placeholder*="Amy"]').first().fill('Happy birthday Amy')
      await p.locator('#cakes input[type=date]').first().fill('2026-11-20')
    },
  },
  { name: 'price', slug: 'windows', at: '#price', down: 12, press: (p) => p.locator('#price input[type=radio]').nth(2).check({ force: true }) },
  { name: 'busy', slug: 'barber', at: 'main', down: 260 },
  { name: 'class', slug: 'personal-trainer', at: '#week', down: 12 },
  { name: 'work', slug: 'tattoo', at: '#work', down: 10 },
  { name: 'answer', slug: 'heating', at: 'text=What’s happening', down: -22, press: (p) => p.getByText('No heating', { exact: true }).first().click() },
]

const asked = process.argv.slice(2)
const wrong = asked.filter((x) => !ALL.includes(x))
if (wrong.length) throw new Error(`No model website called ${wrong.join(', ')}. They are: ${ALL.join(', ')}`)
const slugs = asked.length ? asked : ALL

async function open(browser, slug, size) {
  const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' })
  const page = await context.newPage()
  await page.clock.install({ time: NOW })
  // Straight past the site's opening and the model's own way in.
  await page.addInitScript((s) => ['nb-intro-seen', `demo-in-${s}`, 'hb-in', 'hb-seen'].forEach((k) => sessionStorage.setItem(k, '1')), slug)
  await page.goto(`${SITE}/demos/${slug}`, { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: '.demo-pitch { display: none !important } .demo-bar { visibility: hidden !important } * { caret-color: transparent !important; scrollbar-width: none !important } html { scroll-behavior: auto !important }' })
  await page.clock.runFor(5000)
  await page.waitForTimeout(500)
  await page.evaluate(() => document.fonts.ready)
  return { page, close: () => context.close() }
}

async function save(shot, name, sizes) {
  for (const [width, avif, webp] of sizes) {
    const small = sharp(shot).resize({ width, kernel: 'lanczos3' })
    await small.clone().avif({ quality: avif, effort: 7 }).toFile(`${OUT}/${name}-${width}.avif`)
    await small.clone().webp({ quality: webp, effort: 6 }).toFile(`${OUT}/${name}-${width}.webp`)
  }
  console.log('saved', name)
}

fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined })

for (const slug of slugs) {
  for (const [kind, size, sizes] of [
    ['phone', PHONE, [[720, 50, 74], [1170, 46, 70]]],
    ['wide', WIDE, [[1200, 50, 74], [2200, 46, 70]]],
  ]) {
    const { page, close } = await open(browser, slug, size)
    const { width, height } = size.viewport
    await save(await page.screenshot({ clip: { x: 0, y: STRIP, width, height: height - STRIP } }), `${slug}-${kind}`, sizes)
    await close()
  }
}

for (const part of PARTS.filter((x) => slugs.includes(x.slug))) {
  const { page, close } = await open(browser, part.slug, { ...PHONE, deviceScaleFactor: 2 })
  await part.press?.(page)
  await page.clock.runFor(2500)
  await page.waitForTimeout(300)
  // Nothing stuck to the top, no blinking cursor, and dates written the British way round.
  await page.evaluate(() => {
    document.activeElement?.blur()
    for (const el of document.querySelectorAll('main *')) if (getComputedStyle(el).position === 'sticky') el.style.setProperty('position', 'relative', 'important')
    for (const el of document.querySelectorAll('input[type=date]')) {
      if (!el.value) continue
      const [y, m, d] = el.value.split('-')
      el.type = 'text'
      el.value = `${d}/${m}/${y}`
    }
  })
  await page.mouse.move(1, 1)
  const top = (await page.locator(part.at).first().evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY))) + part.down
  await page.evaluate((y) => scrollTo(0, y), top - STRIP)
  await page.waitForTimeout(250)
  const y = top - (await page.evaluate(() => scrollY))
  await save(await page.screenshot({ clip: { x: 0, y, width: 390, height: 660 } }), `part-${part.name}`, [[720, 50, 74]])
  await close()
}

await browser.close()
