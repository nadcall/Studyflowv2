import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from './lib/LanguageContext'

type Props = {
  open: boolean
  step: number
  onStepChange: (nextStep: number) => void
  onClose: () => void
}

type RectBox = {
  top: number
  left: number
  width: number
  height: number
}

type CoachLayout = {
  top: number
  left: number
  width: number
  arrowSide: 'top' | 'bottom' | 'left' | 'none'
  arrowOffset: number
}

function findVisibleTarget(step: number): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-onboarding-step="${step}"]`)
  )
  return (
    candidates.find((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }) ?? null
  )
}

function TutorialPopup({ open, step, onStepChange, onClose }: Props) {
  const { t } = useLanguage()
  const coachRef = useRef<HTMLElement | null>(null)
  const [targetRect, setTargetRect] = useState<RectBox | null>(null)
  const [coachLayout, setCoachLayout] = useState<CoachLayout | null>(null)

  const steps = t.tutorial.steps
  const isLast = step === steps.length - 1
  const current = steps[step] ?? steps[0]

  useLayoutEffect(() => {
    if (!open) return

    let rafId = 0
    let settleTimers: number[] = []

    const measure = () => {
      const el = findVisibleTarget(step)
      if (!el) return

      const r = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight

      const rect: RectBox = {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      }
      setTargetRect(rect)

      const width = Math.min(294, vw - 24)
      const measuredHeight = coachRef.current?.offsetHeight ?? 154
      const margin = 12
      const gap = 14

      let top = margin
      let left = margin
      let arrowSide: CoachLayout['arrowSide'] = 'none'
      let arrowOffset = width / 2

      // Tall left navigation bar on desktop: place coachmark to the right
      if (
        vw > 720 &&
        r.height > vh * 0.42 &&
        r.right + gap + width <= vw - margin
      ) {
        left = r.right + gap
        top = Math.max(margin, Math.min(vh - measuredHeight - margin, r.top + 40))
        arrowSide = 'left'
        arrowOffset = Math.max(22, Math.min(measuredHeight - 22, r.top + 68 - top))
      } else if (r.bottom + gap + measuredHeight <= vh - margin) {
        top = r.bottom + gap
        left = Math.max(
          margin,
          Math.min(vw - width - margin, r.left + r.width / 2 - width / 2)
        )
        arrowSide = 'top'
        arrowOffset = Math.max(20, Math.min(width - 20, r.left + r.width / 2 - left))
      } else if (r.top - gap - measuredHeight >= margin) {
        top = r.top - gap - measuredHeight
        left = Math.max(
          margin,
          Math.min(vw - width - margin, r.left + r.width / 2 - width / 2)
        )
        arrowSide = 'bottom'
        arrowOffset = Math.max(20, Math.min(width - 20, r.left + r.width / 2 - left))
      } else {
        left = Math.max(
          margin,
          Math.min(vw - width - margin, rect.left + rect.width / 2 - width / 2)
        )
        top = Math.max(margin, Math.min(vh - measuredHeight - margin, vh - measuredHeight - 18))
        arrowSide = 'none'
      }

      setCoachLayout({ top, left, width, arrowSide, arrowOffset })
    }

    const scrollIfNeeded = () => {
      const el = findVisibleTarget(step)
      if (!el) return
      const style = window.getComputedStyle(el)
      if (style.position === 'fixed') return

      const r = el.getBoundingClientRect()
      if (r.top < 76 || r.bottom > window.innerHeight - 130) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }

    const scheduleMeasure = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(measure)
    }

    scrollIfNeeded()
    measure()
    settleTimers = [
      window.setTimeout(measure, 120),
      window.setTimeout(measure, 280),
      window.setTimeout(measure, 460),
    ]

    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)

    return () => {
      window.cancelAnimationFrame(rafId)
      settleTimers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
    }
  }, [open, step])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight') {
        if (step < steps.length - 1) {
          onStepChange(step + 1)
        } else {
          onClose()
        }
      } else if (event.key === 'ArrowLeft' && step > 0) {
        onStepChange(step - 1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, step, steps.length, onStepChange, onClose])

  if (!open || !targetRect || !coachLayout) return null

  function handleNext() {
    if (isLast) {
      onClose()
    } else {
      onStepChange(Math.min(step + 1, steps.length - 1))
    }
  }

  return (
    <>
      <div className="onboarding-click-shield" onClick={onClose} aria-hidden="true" />

      <div
        className="onboarding-spotlight-box"
        style={{
          top: targetRect.top - 5,
          left: targetRect.left - 5,
          width: targetRect.width + 10,
          height: targetRect.height + 10,
          borderRadius:
            targetRect.width < 48 && targetRect.height < 48 ? '999px' : undefined,
        }}
        aria-hidden="true"
      />

      <section
        ref={coachRef}
        key={step}
        className="onboarding-coachmark"
        role="dialog"
        aria-modal="true"
        aria-label={current.title}
        style={{
          top: coachLayout.top,
          left: coachLayout.left,
          width: coachLayout.width,
        }}
      >
        {coachLayout.arrowSide !== 'none' && (
          <span
            className={`onboarding-arrow onboarding-arrow-${coachLayout.arrowSide}`}
            style={
              coachLayout.arrowSide === 'left'
                ? { top: coachLayout.arrowOffset }
                : { left: coachLayout.arrowOffset }
            }
            aria-hidden="true"
          />
        )}

        <div className="tutorial-header">
          <div className="tutorial-header-left">
            <span className="tutorial-eyebrow">{t.tutorial.heading}</span>
            <span className="tutorial-counter">
              {step + 1}/{steps.length}
            </span>
          </div>
          <button
            type="button"
            className="tutorial-close"
            aria-label={t.common.close}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="onboarding-copy">
          <h3>{current.title}</h3>
          <p>{current.desc}</p>
        </div>

        <div className="tutorial-footer">
          <div
            className="tutorial-dots"
            role="tablist"
            aria-label={t.tutorial.heading}
          >
            {steps.map((item, idx) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={idx === step}
                aria-label={`${idx + 1}. ${item.title}`}
                className={`tutorial-dot ${idx === step ? 'active' : ''}`}
                onClick={() => onStepChange(idx)}
              />
            ))}
          </div>

          <div className="tutorial-actions">
            {step > 0 ? (
              <button
                type="button"
                className="tutorial-btn-ghost"
                onClick={() => onStepChange(Math.max(step - 1, 0))}
              >
                {t.tutorial.prevBtn}
              </button>
            ) : (
              <button
                type="button"
                className="tutorial-btn-ghost"
                onClick={onClose}
              >
                {t.tutorial.skipBtn}
              </button>
            )}

            <button
              type="button"
              className="tutorial-btn-primary"
              onClick={handleNext}
            >
              {isLast ? t.tutorial.doneBtn : t.tutorial.nextBtn}
            </button>
          </div>
        </div>
      </section>
    </>
  )
}

export default TutorialPopup
