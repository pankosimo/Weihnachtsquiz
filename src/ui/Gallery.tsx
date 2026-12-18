import { useEffect, useState, type FormEvent } from 'react'
import { fetchGallery, galleryLogin, galleryLogout, LoginError, type GallerySubmission } from './photo-api'

const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' })

export function Gallery() {
  const [submissions, setSubmissions] = useState<GallerySubmission[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchGallery(controller.signal).then(setSubmissions, (failure) => {
      if (!controller.signal.aborted && !(failure instanceof LoginError)) {
        setError('Die Galerie ist gerade nicht erreichbar.')
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    function reloadRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pageshow', reloadRestoredPage)
    return () => {
      controller.abort()
      window.removeEventListener('pageshow', reloadRestoredPage)
    }
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await galleryLogin(code.trim())
      setCode('')
      setSubmissions(await fetchGallery())
    } catch (failure) {
      setError(failure instanceof LoginError ? failure.message : 'Die Galerie konnte nicht geladen werden.')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await galleryLogout()
      setSubmissions(null)
    } catch {
      setError('Die Abmeldung ist fehlgeschlagen. Versuch es erneut.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <header className="site-header">
        <nav className="shell nav" aria-label="Hauptnavigation">
          <a className="brand" href="/"><span className="brand-mark" aria-hidden="true">✦</span> GiftQuest</a>
          {submissions && (
            <button type="button" className="button secondary" disabled={busy} onClick={() => { void signOut() }}>
              Abmelden
            </button>
          )}
        </nav>
      </header>
      <main className="shell main">
        <div className="section-heading"><h1>Private Fotogalerie</h1></div>
        {error && <p className="notice" role="alert">{error}</p>}
        {loading && <p role="status">Die Galerie wird geladen.</p>}
        {!loading && !submissions && (
          <form className="card gallery-login" onSubmit={(event) => { void signIn(event) }}>
            <label>
              Galerie-Code
              <input type="password" autoComplete="current-password" maxLength={128} required value={code}
                onChange={(event) => setCode(event.currentTarget.value)} />
            </label>
            <button className="button primary" disabled={busy}>Anmelden</button>
          </form>
        )}
        {submissions?.length === 0 && <p>Es wurden noch keine Fotos eingereicht.</p>}
        {submissions?.map(({ id, mission, task, createdAt, photos }) => (
          <article key={id} className="card gallery-submission">
            <h2>{task}</h2>
            <p>{mission} · <time dateTime={createdAt}>{dateFormat.format(new Date(createdAt))}</time></p>
            <ul className="gallery-photos">
              {photos.map(({ id: photoId, url }, index) => (
                <li key={photoId}>
                  <a href={url} aria-label={`Foto ${index + 1} groß anzeigen: ${task}`}>
                    <img src={url} alt={`Foto ${index + 1} zur Aufgabe „${task}“`} loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </main>
    </>
  )
}
