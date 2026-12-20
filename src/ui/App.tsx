import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Level, Mission } from '../core/mission'
import {
  dispatchGameAction, levelStatus, rewardUnlocked, startLevel, type Attempt, type Progress,
} from '../core/progress'
import { loadProgress, saveProgress, type ProgressStore } from '../core/storage'
import { uploadLevelPhotos } from './photo-api'
import type { GameViewServices } from '../core/game-module'

type Screen = { kind: 'home' } | { kind: 'map' } | { kind: 'level'; level: Level }

const statusLabels = {
  locked: 'Gesperrt',
  available: 'Verfügbar',
  'in-progress': 'Begonnen',
  complete: 'Abgeschlossen',
}

class GameBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return <p role="alert">Das Spiel konnte nicht angezeigt werden.</p>
    return this.props.children
  }
}

function GamePanel({ level, attempt, dispatch, services }: {
  level: Level
  attempt: Attempt
  dispatch: (action: unknown) => void
  services?: GameViewServices
}) {
  const { View } = level.game
  const hints = [...level.hints, ...level.game.getHints(attempt.state)]
  return (
    <>
      <View state={attempt.state} dispatch={dispatch} services={services} />
      {attempt.progress !== undefined && (
        <progress aria-label="Levelfortschritt" value={attempt.progress} max={1} />
      )}
      <div role="status">{attempt.message}</div>
      {hints.length > 0 && (
        <details className="hints">
          <summary>Hinweise</summary>
          <ul>{hints.map((hint, index) => <li key={index}>{hint}</li>)}</ul>
        </details>
      )}
    </>
  )
}

export function App({ mission, store, signedIn = false, showGallery = true }: {
  mission: Mission
  store: ProgressStore
  signedIn?: boolean
  showGallery?: boolean
}) {
  const [loaded] = useState(() => loadProgress(mission, store))
  const [progress, setProgress] = useState(loaded.progress)
  const currentProgress = useRef(progress)
  const [screen, setScreen] = useState<Screen>({ kind: 'home' })
  const [storageNotice, setStorageNotice] = useState(loaded.notice)
  const [gameError, setGameError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { heading.current?.focus() }, [screen])

  function applyProgress(next: Progress) {
    if (next === currentProgress.current) return
    currentProgress.current = next
    setProgress(next)
    try {
      saveProgress(next, store)
      setStorageNotice('')
    } catch {
      setStorageNotice('Der Fortschritt konnte nicht gespeichert werden. Er bleibt in dieser Sitzung erhalten.')
    }
  }

  function navigate(next: Screen) {
    setGameError('')
    setScreen(next)
  }

  function openLevel(level: Level) {
    if (levelStatus(level, currentProgress.current) === 'locked') return
    try {
      applyProgress(startLevel(level, currentProgress.current))
      navigate({ kind: 'level', level })
    } catch {
      setGameError('Der Level konnte nicht gestartet werden.')
    }
  }

  function dispatch(level: Level, action: unknown) {
    try {
      applyProgress(dispatchGameAction(level, currentProgress.current, action))
      setGameError('')
    } catch {
      setGameError('Die Aktion konnte nicht verarbeitet werden. Versuch es noch einmal.')
    }
  }

  const completed = mission.levels.filter((level) => levelStatus(level, progress) === 'complete').length
  const total = mission.levels.length
  const hasReward = rewardUnlocked(mission, progress)
  const activeLevel = screen.kind === 'level' ? screen.level : undefined
  const activeAttempt = activeLevel ? progress.attempts.get(activeLevel.id) : undefined

  return (
    <>
      <header className="site-header">
        <nav className="shell nav" aria-label="Hauptnavigation">
          <button type="button" className="brand" onClick={() => navigate({ kind: 'home' })}>
            <span className="brand-mark" aria-hidden="true">✦</span> GiftQuest
          </button>
          {screen.kind !== 'home' && <span className="nav-title">{mission.title}</span>}
          {screen.kind === 'home' && showGallery && <a className="nav-title" href="/galerie">Fotogalerie</a>}
        </nav>
      </header>
      <main className="shell main">
        {storageNotice && <p className="notice" role="status">{storageNotice}</p>}
        {screen.kind === 'home' && (
          <section className="hero">
            <div className="hero-copy">
              <h1 ref={heading} tabIndex={-1}>{mission.title}</h1>
              <p>{mission.introduction}</p>
              <button className="button primary" onClick={() => navigate({ kind: 'map' })}>
                {hasReward ? 'Mission ansehen' : progress.attempts.size > 0 ? 'Mission fortsetzen' : 'Mission starten'}
              </button>
            </div>
            <div className="hero-art" aria-hidden="true">
              <span className="sparkle sparkle-top">✧</span>
              <div className="gift">
                <span className="gift-bow" />
                <span className="gift-lid" />
              </div>
              <span className="sparkle sparkle-bottom">✦</span>
            </div>
          </section>
        )}
        {screen.kind === 'map' && (
          <section>
            <div className="section-heading">
              <h1 ref={heading} tabIndex={-1}>Missionsübersicht</h1>
              <p>{completed} von {total} Leveln abgeschlossen</p>
              <progress aria-label="Missionsfortschritt" value={completed} max={total} />
            </div>
            {gameError && <p className="notice" role="alert">{gameError}</p>}
            <ul className="level-grid">
              {mission.levels.map((level) => {
                const status = levelStatus(level, progress)
                const waitingFor = mission.levels.filter((item) =>
                  level.requires.includes(item.id) && levelStatus(item, progress) !== 'complete',
                )
                return (
                  <li key={level.id} className="card">
                    <p className={`status status-${status}`}>{statusLabels[status]}</p>
                    <h2>{level.title}</h2>
                    <p>{level.description}</p>
                    {status === 'locked' ? (
                      <p className="prerequisites">Voraussetzung: {waitingFor.map((item) => item.title).join(', ')}</p>
                    ) : (
                      <button className="button secondary" onClick={() => openLevel(level)}>
                        {level.title} {status === 'in-progress' ? 'fortsetzen' : 'öffnen'}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            {hasReward && (
              <section className="reward" aria-labelledby="reward-title">
                <h2 id="reward-title">{mission.reward.title}</h2>
                <p>{mission.reward.description}</p>
                <code>{mission.reward.code}</code>
              </section>
            )}
          </section>
        )}
        {activeLevel && (
          <section className="level-screen">
            <button className="button back" onClick={() => navigate({ kind: 'map' })}>← Zur Übersicht</button>
            <div className="section-heading">
              <h1 ref={heading} tabIndex={-1}>{activeLevel.title}</h1>
              <p>{activeLevel.description}</p>
            </div>
            <div className="card play-card">
              {gameError && <p className="notice" role="alert">{gameError}</p>}
              {activeAttempt?.status === 'complete' && (
                <div role="status">
                  <h2>Level abgeschlossen</h2>
                  {activeAttempt.message && <p>{activeAttempt.message}</p>}
                  {hasReward && <p>Der Gutschein ist in der Missionsübersicht verfügbar.</p>}
                </div>
              )}
              {activeAttempt && activeAttempt.status !== 'complete' && (
                <GameBoundary key={activeLevel.id}>
                  <GamePanel
                    level={activeLevel}
                    attempt={activeAttempt}
                    dispatch={(action) => dispatch(activeLevel, action)}
                    services={activeLevel.moduleId === 'fotoaufgabe' ? {
                      uploadPhotos: (files, code) => uploadLevelPhotos(mission, activeLevel, files, code),
                      uploadRequiresCode: !signedIn,
                    } : undefined}
                  />
                </GameBoundary>
              )}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
