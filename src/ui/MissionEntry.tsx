import { useEffect, useState, type FormEvent } from 'react'
import { loadMission, type Mission } from '../core/mission'
import { browserProgressStore } from '../core/storage'
import { gameRegistry } from '../games/registry'
import demoMission from '../missions/winter-werkstatt.json'
import { pagesMission } from '../missions/pages'
import { App } from './App'

type Screen = 'loading' | 'login' | 'error' | { mission: Mission; signedIn: boolean }

async function openMission(signal?: AbortSignal): Promise<Screen> {
  const response = await fetch('/api/mission', { signal, cache: 'no-store' })
  if (response.status === 401) return 'login'
  if (response.status === 404 || response.headers.get('Content-Type')?.startsWith('text/html')) {
    return { mission: loadMission(demoMission, gameRegistry), signedIn: false }
  }
  if (!response.ok) return 'error'
  return { mission: loadMission(await response.json(), gameRegistry), signedIn: true }
}

export function MissionEntry() {
  const pages = import.meta.env.MODE === 'pages'
  const [screen, setScreen] = useState<Screen>(() => pages
    ? { mission: loadMission(pagesMission, gameRegistry), signedIn: false }
    : 'loading')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (pages) return
    const request = new AbortController()
    openMission(request.signal).then(setScreen, () => {
      if (!request.signal.aborted) setScreen('error')
    })
    return () => request.abort()
  }, [pages])

  useEffect(() => {
    if (typeof screen === 'object') document.title = `GiftQuest · ${screen.mission.title}`
  }, [screen])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/mission/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })
      if (response.status === 401) {
        setError('Der Missionscode ist ungültig.')
        return
      }
      if (!response.ok) throw new Error()
      const mission = await openMission()
      if (typeof mission !== 'object' || !mission.signedIn) throw new Error()
      setCode('')
      setScreen(mission)
    } catch {
      setError('Die Mission konnte nicht geöffnet werden. Versuch es erneut.')
    } finally {
      setBusy(false)
    }
  }

  if (typeof screen === 'object') {
    return <App mission={screen.mission} store={browserProgressStore} signedIn={screen.signedIn} showGallery={!pages} />
  }
  return (
    <main className="shell main">
      {screen === 'loading' && <p role="status">Die Mission wird geladen.</p>}
      {screen === 'error' && <h1>Die Mission konnte nicht geladen werden</h1>}
      {screen === 'login' && (
        <>
          <div className="section-heading"><h1>Private Geschenkmission</h1></div>
          {error && <p className="notice" role="alert">{error}</p>}
          <form className="card gallery-login" onSubmit={(event) => { void signIn(event) }}>
            <label>
              Missionscode
              <input type="password" autoComplete="current-password" maxLength={128} required value={code}
                onChange={(event) => setCode(event.currentTarget.value)} />
            </label>
            <button className="button primary" disabled={busy}>Mission öffnen</button>
          </form>
        </>
      )}
    </main>
  )
}
