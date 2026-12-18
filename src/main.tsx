import { createRoot } from 'react-dom/client'
import { loadMission } from './core/mission'
import { browserProgressStore } from './core/storage'
import { gameRegistry } from './games/registry'
import demoMission from './missions/winter-werkstatt.json'
import { App } from './ui/App'
import { Gallery } from './ui/Gallery'
import './ui/styles.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Das App-Element fehlt.')
const root = createRoot(rootElement)

try {
  if (window.location.pathname === '/galerie') {
    document.title = 'GiftQuest · Private Fotogalerie'
    root.render(<Gallery />)
  } else {
    const mission = loadMission(demoMission, gameRegistry)
    document.title = `GiftQuest · ${mission.title}`
    root.render(<App mission={mission} store={browserProgressStore} />)
  }
} catch (error) {
  console.error(error)
  root.render(
    <main className="shell">
      <h1>Die Mission konnte nicht geladen werden</h1>
      <p>Die Missionskonfiguration enthält einen Fehler.</p>
    </main>,
  )
}
