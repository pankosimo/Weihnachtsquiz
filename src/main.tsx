import { createRoot } from 'react-dom/client'
import { Gallery } from './ui/Gallery'
import { MissionEntry } from './ui/MissionEntry'
import './ui/styles.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Das App-Element fehlt.')
const root = createRoot(rootElement)

if (import.meta.env.MODE !== 'pages' && window.location.pathname === '/galerie') {
  document.title = 'GiftQuest · Private Fotogalerie'
  root.render(<Gallery />)
} else {
  root.render(<MissionEntry />)
}
