import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from './lib/LanguageContext'
import './Pomodoro.css'

type TimerMode = 'focus' | 'break'

const getSavedMinutes = (key: string, fallback: number, max: number) => {
  const saved = Number(localStorage.getItem(key))
  return Number.isInteger(saved) && saved >= 1 && saved <= max
    ? saved
    : fallback
}

function PomodoroPage() {
  const { t } = useLanguage()
  const [focusMinutes, setFocusMinutes] = useState(() =>
    getSavedMinutes('studyflow-pomodoro-focus', 25, 180)
  )

  const [breakMinutes, setBreakMinutes] = useState(() =>
    getSavedMinutes('studyflow-pomodoro-break', 5, 60)
  )

  const [focusDraft, setFocusDraft] = useState(focusMinutes)
  const [breakDraft, setBreakDraft] = useState(breakMinutes)

  const [mode, setMode] = useState<TimerMode>('focus')
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60)
  const [isRunning, setIsRunning] = useState(false)

  const [alarmEnabled, setAlarmEnabled] = useState(
    () => localStorage.getItem('studyflow-pomodoro-alarm') !== 'false'
  )

  const [notificationEnabled, setNotificationEnabled] = useState(
    () => localStorage.getItem('studyflow-pomodoro-notification') === 'true'
  )

  const audioRef = useRef<AudioContext | null>(null)

  const totalSeconds =
    (mode === 'focus' ? focusMinutes : breakMinutes) * 60

  // Simpan pengaturan
  useEffect(() => {
    localStorage.setItem('studyflow-pomodoro-focus', String(focusMinutes))
    localStorage.setItem('studyflow-pomodoro-break', String(breakMinutes))
    localStorage.setItem('studyflow-pomodoro-alarm', String(alarmEnabled))
    localStorage.setItem(
      'studyflow-pomodoro-notification',
      String(notificationEnabled)
    )
  }, [focusMinutes, breakMinutes, alarmEnabled, notificationEnabled])

  // Bunyi alarm
  const playAlarm = useCallback(() => {
    if (!alarmEnabled || !audioRef.current) return

    const audio = audioRef.current
    if (audio.state !== 'running') return

    for (let i = 0; i < 3; i++) {
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      const start = audio.currentTime + i * 0.4

      oscillator.type = 'sine'
      oscillator.frequency.value = 880

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2)

      oscillator.connect(gain)
      gain.connect(audio.destination)

      oscillator.start(start)
      oscillator.stop(start + 0.22)
    }
  }, [alarmEnabled])

  // Timer berjalan
  useEffect(() => {
    if (!isRunning) return

    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => Math.max(previous - 1, 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isRunning])

  // Ketika waktu habis
  useEffect(() => {
    if (!isRunning || secondsLeft !== 0) return

    setIsRunning(false)
    playAlarm()

    if (
      notificationEnabled &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(
        mode === 'focus'
          ? t.pomodoro.focusDoneTitle
          : t.pomodoro.breakDoneTitle,
        {
          body:
            mode === 'focus'
              ? t.pomodoro.focusDoneBody
              : t.pomodoro.breakDoneBody,
        }
      )
    }

    const nextMode: TimerMode = mode === 'focus' ? 'break' : 'focus'

    setMode(nextMode)
    setSecondsLeft(
      (nextMode === 'focus' ? focusMinutes : breakMinutes) * 60
    )
  }, [
    secondsLeft,
    isRunning,
    mode,
    focusMinutes,
    breakMinutes,
    notificationEnabled,
    playAlarm,
    t.pomodoro.focusDoneTitle,
    t.pomodoro.breakDoneTitle,
    t.pomodoro.focusDoneBody,
    t.pomodoro.breakDoneBody,
  ])

  // Mulai timer dan aktifkan audio
  const startTimer = () => {
    if (alarmEnabled && !audioRef.current) {
      audioRef.current = new AudioContext()
    }

    if (audioRef.current?.state === 'suspended') {
      void audioRef.current.resume()
    }

    setIsRunning(true)
  }

  // Ganti mode
  const changeMode = (nextMode: TimerMode) => {
    setIsRunning(false)
    setMode(nextMode)
    setSecondsLeft(
      (nextMode === 'focus' ? focusMinutes : breakMinutes) * 60
    )
  }

  // Reset timer
  const resetTimer = () => {
    setIsRunning(false)
    setSecondsLeft(totalSeconds)
  }

  // Simpan durasi baru
  const saveSettings = () => {
    const newFocus = Math.min(180, Math.max(1, Math.floor(focusDraft)))
    const newBreak = Math.min(60, Math.max(1, Math.floor(breakDraft)))

    setIsRunning(false)
    setFocusMinutes(newFocus)
    setBreakMinutes(newBreak)
    setFocusDraft(newFocus)
    setBreakDraft(newBreak)

    setSecondsLeft(
      (mode === 'focus' ? newFocus : newBreak) * 60
    )
  }

  // Aktifkan notifikasi browser
  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      window.alert(t.pomodoro.notifUnsupported)
      return
    }

    const permission = await Notification.requestPermission()

    if (permission === 'granted') {
      setNotificationEnabled(true)
      window.alert(t.pomodoro.notifGranted)
    } else {
      setNotificationEnabled(false)
      window.alert(t.pomodoro.notifDenied)
    }
  }

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  const progress =
    totalSeconds > 0
      ? ((totalSeconds - secondsLeft) / totalSeconds) * 100
      : 0

  return (
    <div className="pomodoro-page">
      <div className="pomodoro-header">
        <div>
          <h1>{t.pomodoro.title}</h1>
          <p>{t.pomodoro.subtitle}</p>
        </div>
      </div>

      <div className="pomodoro-card">
        <div className="pomodoro-modes">
          <button
            className={mode === 'focus' ? 'active' : ''}
            onClick={() => changeMode('focus')}
          >
            {t.pomodoro.focus}
          </button>

          <button
            className={mode === 'break' ? 'active' : ''}
            onClick={() => changeMode('break')}
          >
            {t.pomodoro.shortBreak}
          </button>
        </div>

        <div className="pomodoro-timer">
          <div
            className="pomodoro-progress"
            style={{ '--progress': `${progress}%` } as React.CSSProperties}
          >
            <div className="pomodoro-time">
              <span>
                {String(minutes).padStart(2, '0')}:
                {String(seconds).padStart(2, '0')}
              </span>

              <small>
                {mode === 'focus'
                  ? t.pomodoro.timeToFocus
                  : t.pomodoro.takeABreak}
              </small>
            </div>
          </div>
        </div>

        <div className="pomodoro-controls">
          <button
            className="pomodoro-start"
            onClick={isRunning ? () => setIsRunning(false) : startTimer}
          >
            {isRunning ? t.pomodoro.pause : t.pomodoro.start}
          </button>

          <button
            className="pomodoro-reset"
            onClick={resetTimer}
          >
            {t.pomodoro.reset}
          </button>
        </div>

        <p className="pomodoro-tip">
          {mode === 'focus' ? t.pomodoro.focusTip : t.pomodoro.breakTip}
        </p>

        <div className="pomodoro-settings">
          <h2>{t.pomodoro.settingsTitle}</h2>

          <label>
            {t.pomodoro.focusDuration}
            <input
              type="number"
              min="1"
              max="180"
              value={focusDraft}
              disabled={isRunning}
              onChange={(event) =>
                setFocusDraft(Number(event.target.value))
              }
            />
          </label>

          <label>
            {t.pomodoro.breakDuration}
            <input
              type="number"
              min="1"
              max="60"
              value={breakDraft}
              disabled={isRunning}
              onChange={(event) =>
                setBreakDraft(Number(event.target.value))
              }
            />
          </label>

          <button
            className="pomodoro-save"
            onClick={saveSettings}
            disabled={isRunning}
          >
            {t.pomodoro.saveSettings}
          </button>

          <div className="pomodoro-options">
            <label>
              <input
                type="checkbox"
                checked={alarmEnabled}
                onChange={(event) => setAlarmEnabled(event.target.checked)}
              />
              {t.pomodoro.alarmSound}
            </label>

            <label>
              <input
                type="checkbox"
                checked={notificationEnabled}
                onChange={(event) => {
                  if (event.target.checked) {
                    void enableNotifications()
                  } else {
                    setNotificationEnabled(false)
                  }
                }}
              />
              {t.pomodoro.browserNotification}
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PomodoroPage
