import { useEffect, useRef, useState } from 'react'
import { useLanguage } from './lib/LanguageContext'
import './spin.css'

// Roda digambar dengan SVG (viewBox 400x400); sudut dihitung searah jarum jam dari atas
const WHEEL_SIZE = 400
const CENTER = WHEEL_SIZE / 2
const RADIUS = WHEEL_SIZE / 2
const SLICE_COLORS = ['#070108', '#005091', '#050005']

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: CENTER + r * Math.sin(rad), y: CENTER - r * Math.cos(rad) }
}

function slicePath(startDeg: number, endDeg: number) {
  const start = polar(startDeg, RADIUS)
  const end = polar(endDeg, RADIUS)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0

  return `M ${CENTER} ${CENTER} L ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y} Z`
}

// Samakan warna irisan; irisan terakhir diberi warna ketiga kalau jumlahnya ganjil
function sliceColor(index: number, count: number) {
  if (count % 2 === 1 && index === count - 1) return SLICE_COLORS[2]
  return SLICE_COLORS[index % 2]
}

// Atur ukuran font dan potong nama panjang supaya muat di dalam irisan
function fitLabel(name: string, count: number) {
  const fontSize = Math.max(
    6,
    Math.min(22, ((2 * Math.PI * RADIUS * 0.65) / count) * 0.5)
  )
  const available = 135
  const maxChars = Math.max(3, Math.floor(available / (fontSize * 0.58)))
  const text =
    name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name

  return { fontSize, text }
}

export default function SpinPage() {
  const { t } = useLanguage()
  const [options, setOptions] = useState<string[]>([])
  const [newOption, setNewOption] = useState('')
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const [shuffling, setShuffling] = useState(false)

  const spinTimerRef = useRef<number | null>(null)
  const shuffleTimerRef = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  const slice = options.length > 0 ? 360 / options.length : 0

  // Bersihkan semua timer saat halaman ditutup
  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current)
      }
      if (shuffleTimerRef.current !== null) {
        window.clearTimeout(shuffleTimerRef.current)
      }
    }
  }, [])

  function addOption() {
    const value = newOption.trim()

    if (spinning || !value) return

    if (options.some((item) => item.toLowerCase() === value.toLowerCase())) {
      return
    }

    setOptions((previous) => [...previous, value])
    setNewOption('')
    setWinner(null)

    // Gulir daftar ke nama yang baru ditambahkan
    window.requestAnimationFrame(() => {
      const list = listRef.current
      if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
    })
  }

  function removeOption(index: number) {
    if (spinning) return

    setOptions((previous) => previous.filter((_, i) => i !== index))
    setWinner(null)
  }

  function shuffleOptions() {
    if (spinning || shuffling || options.length < 2 || winner) return

    setShuffling(true)

    const shuffled = [...options]

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }

    setOptions(shuffled)

    shuffleTimerRef.current = window.setTimeout(() => {
      setShuffling(false)
      shuffleTimerRef.current = null
    }, 500)
  }

  function spin() {
    if (spinning || winner || options.length < 2) return

    const index = Math.floor(Math.random() * options.length)
    const selectedName = options[index]

    // Roda harus berhenti dengan titik tengah irisan terpilih tepat di bawah pointer
    const centerAngle = index * slice + slice / 2
    const targetAngle = (360 - centerAngle) % 360

    const currentAngle = ((rotation % 360) + 360) % 360
    const extraRotation = (targetAngle - currentAngle + 360) % 360

    setSpinning(true)
    setRotation((previous) => previous + 1800 + extraRotation)

    spinTimerRef.current = window.setTimeout(() => {
      setWinner(selectedName)
      setSpinning(false)
      spinTimerRef.current = null
    }, 4500)
  }

  function removeWinner() {
    if (!winner) return

    setOptions((previous) => previous.filter((name) => name !== winner))
    setWinner(null)
  }

  function continueSpin() {
    setWinner(null)
  }

  function resetAll() {
    if (spinning) return

    setOptions([])
    setWinner(null)
    setNewOption('')
    setRotation(0)
  }

  return (
    <div className="spin-page">
      <div className="spin-header">
        <div>
          <span className="spin-eyebrow">{t.spin.eyebrow}</span>
          <h1>{t.spin.title}</h1>
          <p>{t.spin.subtitle}</p>
        </div>
      </div>

      <div className="spin-layout">
        <div className="spin-wheel-panel">
          <div className="spin-wheel-wrapper">
            <div className="spin-pointer" />

            <div
              className={`spin-wheel ${options.length === 0 ? 'empty' : ''}`}
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <svg
                className="spin-svg"
                viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
                aria-hidden="true"
              >
                {options.length < 2 && (
                  <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={RADIUS}
                    fill={SLICE_COLORS[0]}
                  />
                )}

                {options.length >= 2 &&
                  options.map((option, index) => (
                    <path
                      key={`slice-${option}-${index}`}
                      d={slicePath(index * slice, (index + 1) * slice)}
                      fill={sliceColor(index, options.length)}
                      stroke="rgba(255, 255, 255, 0.18)"
                      strokeWidth={1.5}
                    />
                  ))}

                {options.map((option, index) => {
                  const angle = index * slice + slice / 2
                  const { fontSize, text } = fitLabel(option, options.length)

                  return (
                    <text
                      key={`label-${option}-${index}`}
                      transform={`rotate(${angle - 90} ${CENTER} ${CENTER})`}
                      x={CENTER + RADIUS - 16}
                      y={CENTER}
                      textAnchor="end"
                      dominantBaseline="central"
                      fontSize={fontSize}
                      fontWeight={800}
                      fill="#fff"
                    >
                      {text}
                    </text>
                  )
                })}
              </svg>
            </div>

            {/* Di luar roda supaya teks tidak ikut berputar */}
            {options.length === 0 && (
              <div className="spin-wheel-empty">{t.spin.emptyWheel}</div>
            )}

            <div className="spin-center">
              <span>SF</span>
            </div>
          </div>

          <button
            className="spin-button"
            type="button"
            onClick={spin}
            disabled={spinning || options.length < 2 || !!winner}
          >
            {spinning ? t.spin.spinning : t.spin.spinNow}
          </button>

          <div className="spin-result" role="status" aria-live="polite">
            {spinning ? (
              <span className="spin-placeholder">{t.spin.wheelSpinning}</span>
            ) : winner ? (
              <div className="spin-winner">
                <span className="spin-result-label">
                  {t.spin.winnerLabel}
                </span>
                <h2>{winner}</h2>
                <p>{t.spin.winnerCongrats}</p>

                <div className="spin-winner-actions">
                  <button
                    className="spin-delete-winner"
                    type="button"
                    onClick={removeWinner}
                  >
                    {t.spin.removeWinner}
                  </button>

                  <button
                    className="spin-continue"
                    type="button"
                    onClick={continueSpin}
                  >
                    {t.spin.continueSpin}
                  </button>
                </div>
              </div>
            ) : (
              <span className="spin-placeholder">
                {options.length < 2
                  ? t.spin.needTwo
                  : t.spin.resultPlaceholder}
              </span>
            )}
          </div>
        </div>

        <div className="spin-options-panel">
          <div className="spin-options-heading">
            <div>
              <h2>{t.spin.optionsTitle}</h2>
              <p>{t.spin.namesAvailable(options.length)}</p>
            </div>

            <button
              className="spin-reset"
              type="button"
              onClick={resetAll}
              disabled={spinning || options.length === 0}
            >
              {t.spin.clearAll}
            </button>
          </div>

          <div className="spin-input-row">
            <input
              value={newOption}
              onChange={(event) => setNewOption(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') addOption()
              }}
              placeholder={t.spin.inputPlaceholder}
              disabled={spinning}
            />

            <button
              type="button"
              onClick={addOption}
              disabled={spinning || !newOption.trim()}
              aria-label={t.spin.addNameAria}
            >
              +
            </button>
          </div>

          <button
            className="spin-shuffle"
            type="button"
            onClick={shuffleOptions}
            disabled={spinning || shuffling || options.length < 2 || !!winner}
          >
            <span>⤨</span>{' '}
            {shuffling ? t.spin.shuffling : t.spin.shuffleNames}
          </button>

          <div className="spin-option-list" ref={listRef}>
            {options.length === 0 ? (
              <div className="spin-empty">{t.spin.emptyList}</div>
            ) : (
              options.map((option, index) => (
                <div className="spin-option-item" key={`${option}-${index}`}>
                  <div className="spin-option-dot" />
                  <span>{option}</span>

                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    disabled={spinning || !!winner}
                    title={t.spin.removeNameTitle}
                    aria-label={`${t.spin.removeNameTitle} ${option}`}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="spin-tip">{t.spin.tip}</div>
        </div>
      </div>
    </div>
  )
}