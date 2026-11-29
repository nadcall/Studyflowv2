import { useState } from 'react'
import type { Reminder } from './RemindersPage'
import { useLanguage } from './lib/LanguageContext'

type Item = {
  id: number
  title: string
  course: string
  deadline: string
  status: string
}

type CourseColor = {
  name: string
  color: string
}

function toKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function CalendarPage({
  assignments,
  courses,
  reminders,
}: {
  assignments: Item[]
  courses: CourseColor[]
  reminders: Reminder[]
}) {
  const { t } = useLanguage()
  const now = new Date()
  const todayKey = toKey(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  )

  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selected, setSelected] = useState(todayKey)

  const colorOf = (name: string) =>
    courses.find((item) => item.name === name)?.color ?? '#8B5CF6'

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const monthLabel = new Date(year, month, 1).toLocaleDateString(
    t.calendar.locale,
    {
      month: 'long',
      year: 'numeric',
    }
  )

  function shiftMonth(delta: number) {
    const target = new Date(year, month + delta, 1)
    setYear(target.getFullYear())
    setMonth(target.getMonth())
  }

  function goToday() {
    setYear(now.getFullYear())
    setMonth(now.getMonth())
    setSelected(todayKey)
  }

  const selectedItems = assignments.filter(
    (item) => item.deadline === selected
  )

  const selectedReminders = reminders
    .filter((item) => item.date === selected)
    .sort((a, b) => a.time.localeCompare(b.time))

  return (
    <>
      {/* CALENDAR */}
      <div className="assignment-panel">
        <div className="calendar-header">
          <h2>{monthLabel}</h2>

          <div className="calendar-nav">
            <button
              className="view-all-button"
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={t.calendar.prevMonth}
            >
              ‹
            </button>

            <button
              className="view-all-button"
              type="button"
              onClick={goToday}
            >
              {t.calendar.today}
            </button>

            <button
              className="view-all-button"
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={t.calendar.nextMonth}
            >
              ›
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {t.calendar.dayNames.map((name) => (
            <div className="calendar-dayname" key={name}>
              {name}
            </div>
          ))}

          {cells.map((day, index) => {
            if (day === null) {
              return (
                <div
                  className="calendar-cell empty"
                  key={`empty-${index}`}
                />
              )
            }

            const key = toKey(year, month, day)

            const dayItems = assignments.filter(
              (item) => item.deadline === key
            )

            const dayReminders = reminders.filter(
              (item) => item.date === key
            )

            return (
              <button
                key={key}
                type="button"
                className={`calendar-cell ${
                  key === todayKey ? 'today' : ''
                } ${key === selected ? 'selected' : ''}`}
                onClick={() => setSelected(key)}
              >
                <span>{day}</span>

                <span className="calendar-dots">
                  {dayItems.slice(0, 3).map((item) => (
                    <span
                      className="calendar-dot"
                      key={`assignment-${item.id}`}
                      style={{ background: colorOf(item.course) }}
                    />
                  ))}

                  {dayReminders.slice(0, 3).map((item) => (
                    <span
                      className="calendar-dot"
                      key={`reminder-${item.id}`}
                      style={{ background: '#F59E0B' }}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>

        <div className="panel-description">
          <span style={{ color: '#8B5CF6' }}>●</span> {t.calendar.assignmentLegend}
          {'  '}
          <span style={{ color: '#F59E0B' }}>●</span> {t.calendar.reminderLegend}
        </div>
      </div>

      {/* ASSIGNMENT DEADLINES */}
      <div className="assignment-panel">
        <h2>{t.calendar.deadlinesOn(selected)}</h2>

        {selectedItems.length === 0 ? (
          <p className="panel-description">{t.calendar.noDeadlines}</p>
        ) : (
          <div className="recent-list">
            {selectedItems.map((item) => (
              <div className="recent-item" key={item.id}>
                <div className="recent-item-info">
                  <strong>{item.title}</strong>
                  <small>{item.course}</small>
                </div>

                <span
                  className={`status-pill ${
                    item.status === 'Completed'
                      ? 'status-completed'
                      : item.status === 'In Progress'
                        ? 'status-progress'
                        : 'status-pending'
                  }`}
                >
                  {t.status[item.status as keyof typeof t.status] ?? item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* REMINDERS */}
      <div className="assignment-panel">
        <h2>{t.calendar.remindersOn(selected)}</h2>

        {selectedReminders.length === 0 ? (
          <p className="panel-description">{t.calendar.noReminders}</p>
        ) : (
          <div className="recent-list">
            {selectedReminders.map((item) => (
              <div className="recent-item" key={item.id}>
                <div className="recent-item-info">
                  <strong>{item.title}</strong>

                  <small>
                    {t.reminders.categories[item.category]} · {item.time}
                  </small>

                  {item.notes && <small>{item.notes}</small>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

export default CalendarPage
