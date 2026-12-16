import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/600.css'
import '@fontsource/noto-sans-arabic/400.css'
import '@fontsource/noto-sans-arabic/600.css'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import App from './App'
import { PhoneFrame, useShowPhoneFrame } from './components/PhoneFrame'

/** On a computer, the app is shown inside a phone; on phones and tablets, directly. */
function Root() {
  return useShowPhoneFrame() ? <PhoneFrame /> : <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
