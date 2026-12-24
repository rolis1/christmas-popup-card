import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'

import { HolidayGreeting } from './components/greeting/HolidayGreeting'
import { DirectionPhase, useDirection, useEditor } from './stores'

const CardExperience = lazy(() => import('./components/Experience'))
const musicFile = import.meta.env.VITE_BACKGROUND_MUSIC?.trim() || 'background-music.mp3'
const musicSource = `${import.meta.env.BASE_URL}${musicFile}`

export default function App() {
  const [screen, setScreen] = useState<'welcome' | 'story' | 'card'>('welcome')
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [musicUnavailable, setMusicUnavailable] = useState(false)
  const cardBackButton = useRef<HTMLButtonElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const musicStarted = useRef(false)

  useEffect(() => {
    if (screen === 'card') cardBackButton.current?.focus({ preventScroll: true })
  }, [screen])

  const openCard = useCallback(() => {
    useDirection.setState({ phase: DirectionPhase.LOADING, open: false })
    useEditor.getState().setEnabled(false)
    setScreen('card')
  }, [])

  function startGreeting() {
    if (!musicStarted.current && !musicUnavailable) {
      // Retry directly in the click handler when the browser blocks autoplay.
      void audio.current?.play().catch(() => {})
    }
    setScreen('story')
  }

  return (
    <>
      <audio
        ref={element => {
          audio.current = element
          if (element) element.volume = 0.3
        }}
        src={musicSource}
        autoPlay
        loop
        onPlay={() => {
          musicStarted.current = true
          setMusicPlaying(true)
        }}
        onPause={() => setMusicPlaying(false)}
        onError={() => setMusicUnavailable(true)}
      />
      {!musicUnavailable && (
        <button
          type="button"
          className={`greeting-back greeting-music${screen === 'card' ? ' greeting-music--card' : ''}`}
          onClick={() => {
            const player = audio.current
            if (!player) return
            if (player.paused) void player.play().catch(() => {})
            else player.pause()
          }}
        >
          {musicPlaying ? 'Pause music' : 'Play music'}
        </button>
      )}
      {screen === 'card' ? (
        <>
          <Suspense
            fallback={
              <p className="greeting-card-loading" role="status">
                Loading the 3D card…
              </p>
            }
          >
            <CardExperience />
          </Suspense>
          <button
            ref={cardBackButton}
            type="button"
            className="greeting-back greeting-back--card"
            onClick={() => setScreen('welcome')}
          >
            <span aria-hidden="true">↻</span> Start over
          </button>
        </>
      ) : (
        <HolidayGreeting started={screen === 'story'} onStart={startGreeting} onFinish={openCard} />
      )}
    </>
  )
}
