import { useEffect, useId, useRef, useState } from 'react'

export type Slide = { src: string; alt: string }

const slideDuration = 3500

export function Slideshow({ slides, finishLabel, onFinish }: {
  slides: readonly Slide[]
  finishLabel: string
  onFinish: () => void
}) {
  const titleId = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [imageStatus, setImageStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const slide = slides[index]
  const isLast = index >= slides.length - 1

  useEffect(() => { title.current?.focus() }, [])

  useEffect(() => {
    if (!playing || isLast || imageStatus === 'loading') return
    const timer = window.setTimeout(() => {
      setImageStatus('loading')
      setIndex(index + 1)
    }, slideDuration)
    return () => window.clearTimeout(timer)
  }, [index, isLast, imageStatus, playing])

  function move(next: number) {
    setImageStatus('loading')
    setIndex(next)
  }

  return (
    <section className="quiz-slideshow" aria-labelledby={titleId}>
      <h3 id={titleId} ref={title} tabIndex={-1}>Diashow</h3>
      {slide && (
        <>
          <div className="quiz-slide-frame">
            {imageStatus === 'failed' ? <p>Bild konnte nicht geladen werden: {slide.alt}</p> : (
              <img key={index} src={slide.src} alt={slide.alt}
                onLoad={() => setImageStatus('ready')} onError={() => setImageStatus('failed')} />
            )}
          </div>
          <p className="question-count" aria-live={playing ? 'off' : 'polite'}>
            Bild {index + 1} von {slides.length}
          </p>
        </>
      )}
      <div className="quiz-slide-controls">
        {slides.length > 1 && (
          <>
            <button type="button" className="button" disabled={index === 0} onClick={() => move(index - 1)}>
              Voriges Bild
            </button>
            <button type="button" className="button" onClick={() => setPlaying(!playing)}>
              {playing ? 'Pause' : 'Abspielen'}
            </button>
            <button type="button" className="button" disabled={isLast} onClick={() => move(index + 1)}>
              Nächstes Bild
            </button>
          </>
        )}
        {isLast && <button type="button" className="button primary"
          disabled={!!slide && imageStatus === 'loading'} onClick={onFinish}>{finishLabel}</button>}
      </div>
    </section>
  )
}
