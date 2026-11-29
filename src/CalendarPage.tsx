
import { useState } from 'react'
import type { Reminder } from './RemindersPage'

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

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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

  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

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
              aria-label="Previous month"
            >
              ‹
            </button>

            <button
              className="view-all-button"
              type="button"
              onClick={goToday}
            >
              Today
            </button>

            <button
              className="view-all-button"
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              ›
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {DAY_NAMES.map((name) => (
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
          <span style={{ color: '#8B5CF6' }}>●</span> Assignment
          {'  '}
          <span style={{ color: '#F59E0B' }}>●</span> Reminder
        </div>
      </div>

      {/* ASSIGNMENT DEADLINES */}
      <div className="assignment-panel">
        <h2>Deadlines on {selected}</h2>

        {selectedItems.length === 0 ? (
          <p className="panel-description">
            No deadlines on this day.
          </p>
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
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* REMINDERS */}
      <div className="assignment-panel">
        <h2>Reminders on {selected}</h2>

        {selectedReminders.length === 0 ? (
          <p className="panel-description">
            No reminders on this day.
          </p>
        ) : (
          <div className="recent-list">
            {selectedReminders.map((item) => (
              <div className="recent-item" key={item.id}>
                <div className="recent-item-info">
                  <strong>{item.title}</strong>

                  <small>
                    {item.category} · {item.time}
                  </small>

                  {item.notes && (
                    <small>{item.notes}</small>
                  )}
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
