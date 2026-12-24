import { useCallback, useEffect, useRef, useState } from 'react'

import { customCardMessage } from '../../utils/card-text'

import { AUTO_ADVANCE_DELAY_MS } from './greeting-timing'
import './holiday-greeting.css'

const wishes = [
  {
    title: 'For today',
    text: 'I hope you learn a lot and get to try new things this year. Remember, you’ve worked hard and done your best.',
  },
  {
    title: 'For the hard days',
    text: 'You’ve made it through some hard days. What you learned from them can help you grow and make the next one easier to face.',
  },
  {
    title: 'For this year',
    text: 'I hope you reach your goals this year and become the person you want to be. Wherever you are, whenever you need me, I’ll be here for you.',
  },
]

const defaultLetter = `Dear Dhitaa,

I made this for you because I wanted to say a bit more than just Merry Christmas.

I hope you get to try new things this year and get closer to your goals. On hard days, remember how much you've already handled and give yourself some credit. You've worked hard.

I hope you always have kind people around you. Wherever you are, and whenever you need me, I'm here for you.

Merry Christmas,
Rolis`

const letter = customCardMessage || defaultLetter

const storyScenes = [
  ...wishes.map((_, index) => ({ type: 'wish' as const, index })),
  { type: 'envelope' as const },
  { type: 'letter' as const },
]

function Wishes({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const wish = wishes[selected]
  return (
    <>
      <ol className="greeting-wishes" aria-label="Wishing stars">
        {wishes.map(({ title }, index) => (
          <li key={title}>
            <button
              type="button"
              className="greeting-wish"
              lang="en"
              aria-pressed={selected === index}
              aria-controls="greeting-wish-message"
              onClick={() => onSelect(index)}
            >
              <span className="greeting-star" aria-hidden="true" />
              {title}
            </button>
          </li>
        ))}
      </ol>
      <div className="greeting-wish-message" id="greeting-wish-message" aria-live="polite">
        <p key={wish.title} lang="en">
          {wish.text}
        </p>
      </div>
    </>
  )
}

function Envelope() {
  return (
    <span className="greeting-envelope" aria-hidden="true">
      <span className="greeting-envelope-paper" />
      <span className="greeting-envelope-flap" />
      <span className="greeting-envelope-seal">✦</span>
    </span>
  )
}

type HolidayGreetingProps = {
  started: boolean
  onStart: () => void
  onFinish: () => void
}

export function HolidayGreeting({ started, onStart, onFinish }: HolidayGreetingProps) {
  const [step, setStep] = useState({ index: 0 })
  const [paused, setPaused] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const scrollArea = useRef<HTMLElement>(null)
  const scene = storyScenes[step.index]
  const screen = !started ? 'welcome' : scene.type === 'wish' ? 'wishes' : 'letter'

  const advance = useCallback(() => {
    if (step.index === storyScenes.length - 1) onFinish()
    else setStep({ index: step.index + 1 })
  }, [step.index, onFinish])

  useEffect(() => {
    document.title = 'For Dhitaaa'
  }, [])

  useEffect(() => {
    scrollArea.current?.scrollTo(0, 0)
    if (screen !== 'welcome') title.current?.focus({ preventScroll: true })
  }, [screen])

  useEffect(() => {
    if (!started || paused) return

    const timer = window.setTimeout(advance, AUTO_ADVANCE_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [started, paused, step, advance])

  return (
    <main className="greeting" ref={scrollArea}>
      <div className="greeting-layout">
        <header className="greeting-header">
          {screen === 'welcome' ? <span lang="en">For Dhitaaa</span> : <span>Holiday Wishes</span>}
          {started && (
            <button type="button" className="greeting-back" onClick={() => setPaused(!paused)}>
              {paused ? 'Resume story' : 'Pause story'}
            </button>
          )}
        </header>

        <section
          key={screen}
          className={`greeting-sheet greeting-sheet--${screen}`}
          aria-labelledby="holiday-title"
        >
          {screen === 'welcome' ? (
            <>
              <div className="greeting-intro">
                <h1 id="holiday-title" ref={title} tabIndex={-1} lang="en">
                  Merry Christmas<span>Dhitaa</span>
                </h1>
                <p className="greeting-copy" lang="id">
                  klik dibawah ini yaaa
                </p>
                <button type="button" className="greeting-primary" onClick={onStart} lang="en">
                  Open it <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="greeting-cover-art">
                <Envelope />
              </div>
            </>
          ) : (
            <>
              <h1 id="holiday-title" ref={title} tabIndex={-1}>
                {screen === 'wishes' ? 'Wishing Stars' : 'Christmas Letter'}
              </h1>
              {scene.type === 'wish' && (
                <>
                  <Wishes selected={scene.index} onSelect={index => setStep({ index })} />
                  <button
                    type="button"
                    className="greeting-primary greeting-next"
                    onClick={advance}
                  >
                    {scene.index === wishes.length - 1 ? 'Continue to the letter' : 'Next wish'}{' '}
                    <span aria-hidden="true">→</span>
                  </button>
                </>
              )}
              {scene.type === 'envelope' && (
                <button type="button" className="greeting-letter-open" onClick={advance}>
                  <Envelope />
                  Open the letter
                </button>
              )}
              <div aria-live="polite">
                {scene.type === 'letter' && <p className="greeting-letter">{letter}</p>}
              </div>
              {scene.type === 'letter' && (
                <button type="button" className="greeting-primary greeting-next" onClick={advance}>
                  Continue <span aria-hidden="true">→</span>
                </button>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}
