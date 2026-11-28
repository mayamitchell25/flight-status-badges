import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installVirtualClock } from './demo/kit'

// ?record=1 puts the page on Stageshow's virtual clock, so a recorder can
// step it one exact 1/60s frame at a time (no dropped or doubled frames).
if (new URLSearchParams(window.location.search).get('record') === '1') {
  installVirtualClock({ fps: 60 })
}

// ?stage=board opens the Stageshow prototype (a departures board where the
// badges enter and leave with their flights) instead of the demo page.
const FlightBoard = lazy(() => import('./demo/flight-board/index.tsx'))
const stage = new URLSearchParams(window.location.search).get('stage')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {stage === 'board' ? (
      <Suspense>
        <main className="stage-page">
          <div className="stage-slot">
            <FlightBoard />
          </div>
        </main>
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
