import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { BoundGame, GameTransition, JsonValue } from '../core/game-module'
import { gameRegistry } from '../games/registry'
import { maxPhotoCount, maxPromptLength } from '../games/fotoaufgabe'
import { photoTaskDemo } from '../games/fotoaufgabe/demo'
import { maxAnswerLength } from '../games/freitext-quiz'
import { freeTextDemo } from '../games/freitext-quiz/demo'
import missionDemo from '../missions/winter-werkstatt.json'

const demos = {
  'freitext-quiz': { title: 'Quiz', category: 'Freitext', icon: 'Aa' },
  memory: { title: 'Memory', category: 'Zehn Paare', icon: '✦' },
  fotoaufgabe: { title: 'Fotoaufgabe', category: 'Vor Ort · 1–5 Min.', icon: '▣' },
}
type ModuleId = keyof typeof demos
const memoryDemo = missionDemo.levels.find(({ moduleId }) => moduleId === 'memory')?.config

function bindDemo(id: ModuleId, config: unknown): BoundGame {
  const game = gameRegistry.find((game) => game.id === id)
  if (!game) throw new Error(`Das Spielmodul „${id}“ fehlt in der Registry.`)
  return game.bind(config)
}

const demoAnswerDrafts = freeTextDemo.questions.map((question) => question.answers.join('\n'))

function newRun(bound: BoundGame) {
  const result: GameTransition<JsonValue> = { state: bound.initialize(), status: 'progress' }
  return { bound, result, revision: 0 }
}

function Lab() {
  const [id, setId] = useState<ModuleId>('freitext-quiz')
  const [answerDrafts, setAnswerDrafts] = useState(demoAnswerDrafts)
  const [photoPrompt, setPhotoPrompt] = useState(photoTaskDemo.prompt)
  const [requiredPhotos, setRequiredPhotos] = useState(photoTaskDemo.requiredPhotos)
  const [phone, setPhone] = useState(false)
  const [notice, setNotice] = useState('')
  const [run, setRun] = useState(() => newRun(bindDemo('freitext-quiz', freeTextDemo)))
  const { bound, result, revision } = run
  const complete = result.status === 'complete'
  const { View } = bound

  function start(nextId: ModuleId) {
    let config: unknown = memoryDemo
    if (nextId === 'freitext-quiz') {
      const drafts = id === nextId ? answerDrafts : demoAnswerDrafts
      const answerLists = drafts.map((draft) => draft.split('\n').map((answer) => answer.trim()).filter(Boolean))
      const invalid = answerLists.findIndex((answers) =>
        answers.length === 0 || answers.some((answer) => answer.length > maxAnswerLength),
      )
      if (invalid >= 0) {
        setNotice(`Frage ${invalid + 1} braucht mindestens eine Antwort mit höchstens ${maxAnswerLength} Zeichen pro Zeile.`)
        return
      }
      config = { questions: freeTextDemo.questions.map((question, index) => ({
        ...question, answers: answerLists[index] ?? question.answers,
      })) }
      setAnswerDrafts(drafts)
    } else if (nextId === 'fotoaufgabe') {
      if (nextId !== id) {
        config = photoTaskDemo
        setPhotoPrompt(photoTaskDemo.prompt)
        setRequiredPhotos(photoTaskDemo.requiredPhotos)
      } else {
        if (!photoPrompt.trim()) {
          setNotice('Gib einen Fotoauftrag ein.')
          return
        }
        config = { prompt: photoPrompt, requiredPhotos }
      }
    }
    const next = newRun(bindDemo(nextId, config))
    setId(nextId)
    setRun((current) => ({ ...next, revision: current.revision + 1 }))
    setNotice('Neues Spiel gestartet.')
  }

  function dispatch(action: unknown) {
    setRun((current) => {
      if (current.result.status === 'complete') return current
      return { ...current, result: current.bound.update(current.result.state, action) }
    })
  }

  return (
    <div className="page">
      <header className="masthead">
        <a className="brand" href="#lab-root" aria-label="GiftQuest Game Lab, Startseite">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          GiftQuest
        </a>
        <span className="product">Game Lab</span>
      </header>
      <main>
        <div className="intro">
          <h1>Game Lab<span>.</span></h1>
          <p>Spielmodule ausprobieren und für eine Geschenkmission einstellen.</p>
        </div>
        <div className="workspace">
          <aside className="settings" aria-label="Einstellungen">
            <section aria-labelledby="modules-title">
              <h2 id="modules-title">Spielmodule</h2>
              {(Object.keys(demos) as ModuleId[]).map((moduleId) => (
                <button className="module" key={moduleId} type="button" aria-pressed={id === moduleId} onClick={() => {
                  if (id === moduleId) return
                  start(moduleId)
                }}>
                  <span className="module-icon" aria-hidden="true">{demos[moduleId].icon}</span>
                  <span><strong>{demos[moduleId].title}</strong><small>{demos[moduleId].category}</small></span>
                </button>
              ))}
            </section>
            <form aria-labelledby="setup-title"
              onChange={() => setNotice('Änderungen werden beim Spielstart übernommen.')}
              onSubmit={(event) => { event.preventDefault(); start(id) }}
            >
              <h2 id="setup-title">Konfiguration</h2>
              {id === 'freitext-quiz' ? (
                <fieldset>
                  <legend>Akzeptierte Antworten</legend>
                  <p className="fixed-demo" id="answer-drafts-help">Eine Variante pro Zeile.</p>
                  {answerDrafts.map((draft, index) => (
                    <div className="answer-draft" key={index}>
                      <label className="reward" htmlFor={`answer-draft-${index}`}>Antworten für Frage {index + 1}</label>
                      <textarea id={`answer-draft-${index}`} aria-describedby="answer-drafts-help" rows={2}
                        value={draft} onChange={(event) => {
                          const text = event.target.value
                          setAnswerDrafts((current) => current.map((value, i) => i === index ? text : value))
                        }} />
                    </div>
                  ))}
                </fieldset>
              ) : id === 'fotoaufgabe' ? (
                <fieldset>
                  <label className="reward" htmlFor="photo-prompt">Fotoauftrag</label>
                  <textarea id="photo-prompt" rows={3} value={photoPrompt} maxLength={maxPromptLength}
                    onChange={(event) => setPhotoPrompt(event.target.value)} />
                  <label className="reward" htmlFor="required-photos">Benötigte Fotos</label>
                  <select id="required-photos" value={requiredPhotos}
                    onChange={(event) => setRequiredPhotos(Number(event.target.value))}>
                    {Array.from({ length: maxPhotoCount }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>{count}</option>
                    ))}
                  </select>
                </fieldset>
              ) : <p className="fixed-demo">Zehn Motive, jeweils als Kartenpaar.</p>}
              <div className="actions">
                <button type="submit" className="start">Spiel starten</button>
                <button type="button" className="reset" onClick={() => {
                  setRun((current) => ({ ...newRun(current.bound), revision: current.revision + 1 }))
                  setNotice('Aktives Spiel zurückgesetzt.')
                }}>Zurücksetzen</button>
              </div>
              <p id="settings-status" role="status">{notice}</p>
            </form>
          </aside>
          <section className="preview" aria-labelledby="preview-title">
            <div className="preview-bar">
              <h2 id="preview-title">Vorschau</h2>
              <div className="view-actions" role="group" aria-label="Vorschaugröße">
                <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Breit</button>
                <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Mobil</button>
              </div>
            </div>
            <div className={phone ? 'viewport phone' : 'viewport'}>
              <article id="game" className={complete ? 'completed' : undefined}>
                <div className="game-top">
                  <h2>{demos[id].title}</h2>
                  <span className="game-status"><span aria-hidden="true" />{complete ? 'Gelöst' : 'Im Spiel'}</span>
                </div>
                <div className="quiz-demo">
                  {!complete && <View key={revision} state={result.state} dispatch={dispatch} />}
                </div>
                <div className="game-footer">
                  <p className="game-message" role="status">
                    {complete ? ['Gelöst!', result.message].filter(Boolean).join(' ') : result.message}
                  </p>
                </div>
              </article>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

const root = document.querySelector('#lab-root')
if (!root) throw new Error('Das Game Lab benötigt einen Wurzelknoten.')
createRoot(root).render(<Lab />)
