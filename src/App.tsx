import { Component, useEffect, useState, type ReactNode } from 'react'
import meta from 'virtual:riverwatcher/meta'
import { staleText, updatedText } from './lib/freshness.ts'
import { district } from './lib/postcode.ts'
import { hashOf, parseHash, savedChoice, type Route } from './lib/route.ts'
import { AboutCombination, AboutFigures, Credits } from './components/About.tsx'
import { Chooser } from './components/Chooser.tsx'
import { PostcodeView } from './components/PostcodeView.tsx'
import { AreaView } from './components/AreaView.tsx'
import { ThemeSwitch } from './components/ThemeSwitch.tsx'

// The chooser, the postcode view and the county, region and England views (SPEC §7, §8). Each
// has its own address after "#" (#choose, #postcode/RG4, #county/berkshire), never sent to the server. A returning visitor
// opens on their last choice, kept on their own device (src/lib/route.ts).

function startingRoute(): Route {
  const fromAddress = parseHash(location.hash)
  if (fromAddress) return fromAddress
  const saved = savedChoice()
  if (saved) history.replaceState(null, '', hashOf(saved))
  return saved ?? { kind: 'choose' }
}

/** The safety net (HOUSE-STYLE §5): if a view can't be shown, a message and the way back to
 *  the chooser, rather than an empty page. Keyed by the choice, so a new one starts afresh. */
class SafetyNet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="card not-found" role="alert">
        <p>Sorry, this page couldn't be shown. Choose another place, or try again later.</p>
        <a className="btn btn-secondary" href="#choose">Choose again</a>
      </div>
    )
  }
}

/** Whether a route names something real: a view, not a "there's no such place" message
 *  (fresh look 5.3: those show just the message, without "About these figures"). */
function isReal(r: Route): boolean {
  if (r.kind === 'postcode') return !!district(r.code)
  if (r.kind === 'county') return meta.counties.some((c) => c.slug === r.slug)
  if (r.kind === 'region') return meta.regions.some((c) => c.slug === r.slug)
  if (r.kind === 'combination') return meta.combinations.some((c) => c.slug === r.slug)
  return true
}

export default function App() {
  const [route, setRoute] = useState<Route>(startingRoute)
  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(location.hash) ?? { kind: 'choose' })
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const view = route.kind !== 'choose' && isReal(route)
  // The visitor's clock when the page opened (the figures don't change while it's open).
  const [now] = useState(() => new Date())
  const stale = view ? staleText(meta.made, now) : null
  const combo = route.kind === 'combination' ? meta.combinations.find((x) => x.slug === route.slug) : undefined
  return (
    <>
      <nav className="nav" data-noprint>
        <a className="nav-brand" href="#choose">Riverwatcher</a>
        <div className="nav-right">
          {view && <span className="tag tag-neutral">Updated {updatedText(meta.made, now)}</span>}
          <ThemeSwitch />
        </div>
      </nav>
      <main className="col screen">
        {stale && <div className="card stale" role="status"><p>{stale}</p></div>}
        <SafetyNet key={hashOf(route)}>
          {route.kind === 'postcode' ? <PostcodeView key={route.code} code={route.code} />
            : route.kind === 'county' || route.kind === 'region' || route.kind === 'combination' ? <AreaView kind={route.kind} slug={route.slug} />
            : route.kind === 'england' ? <AreaView kind="england" />
            : <Chooser />}
        </SafetyNet>
        {view && combo && <AboutCombination text={combo.about} />}
        {view && <AboutFigures />}
        {/* The credits are printed (fresh look 5.1); the rest of the footer isn't. */}
        <footer className="footer-notice">
          <Credits />
          <span data-noprint>Riverwatcher is a free-to-use personal project by John Baish. More free tools at{' '}
          <a href="https://www.baish.net/" target="_blank" rel="noopener noreferrer" className="footer-link">www.baish.net</a>.
          {' '}Contact: workshop@baish.net. We don't record anything you do here, apart from anonymous visit statistics (no
          cookies, no personal data) showing us how the site is used. Your device, rather than the website, stores your last
          choices (location, chart period and light or dark mode), so the page opens the same way next time.</span>
        </footer>
      </main>
    </>
  )
}
