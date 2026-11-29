
import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import './reminders.css'

export type ReminderCategory =
  | 'Study'
  | 'Exam'
  | 'Presentation'
  | 'Personal'

export type Reminder = {
  id: number
  title: string
  date: string
  time: string
  category: ReminderCategory
  notes: string
}

type ReminderInput = Omit<Reminder, 'id'>

type Props = {
  reminders: Reminder[]
  onAdd: (reminder: ReminderInput) => void
  onUpdate: (id: number, reminder: ReminderInput) => void
  onDelete: (id: number) => void
}

const emptyForm: ReminderInput = {
  title: '',
  date: '',
  time: '',
  category: 'Study',
  notes: '',
}

function RemindersPage({
  reminders,
  onAdd,
  onUpdate,
  onDelete,
}: Props) {
  const [form, setForm] = useState<ReminderInput>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const notifiedReminders = useRef(new Set<number>())

useEffect(() => {
  function checkReminders() {
    if (
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return
    }

    const now = Date.now()

    reminders.forEach((reminder) => {
      const reminderTime = new Date(
        `${reminder.date}T${reminder.time}`
      ).getTime()

      const difference = now - reminderTime

      if (
        difference >= 0 &&
        difference < 60000 &&
        !notifiedReminders.current.has(reminder.id)
      ) {
        notifiedReminders.current.add(reminder.id)

        try {
          new Notification(`StudyFlow: ${reminder.title}`, {
            body: `${reminder.category} · ${reminder.time}${
              reminder.notes ? `\n${reminder.notes}` : ''
            }`,
          })
        } catch (error) {
          console.error('Notification error:', error)
        }
      }
    })
  }

  checkReminders()

  const interval = window.setInterval(checkReminders, 1000)

  return () => window.clearInterval(interval)
}, [reminders])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!form.title.trim() || !form.date || !form.time) return

    const data = {
      ...form,
      title: form.title.trim(),
      notes: form.notes.trim(),
    }

    if (editingId !== null) {
      onUpdate(editingId, data)
    } else {
      onAdd(data)
    }

    setForm(emptyForm)
    setEditingId(null)
  }

  function handleEdit(reminder: Reminder) {
    setForm({
      title: reminder.title,
      date: reminder.date,
      time: reminder.time,
      category: reminder.category,
      notes: reminder.notes,
    })

    setEditingId(reminder.id)
  }

  function cancelEdit() {
    setForm(emptyForm)
    setEditingId(null)
  }
  async function enableNotifications() {
  if (typeof Notification === 'undefined') {
    alert('Browser ini belum mendukung notifikasi.')
    return
  }

  const permission = await Notification.requestPermission()

  if (permission === 'granted') {
    new Notification('StudyFlow', {
      body: 'Notifications are now enabled!',
    })
  } else {
    alert('Izin notifikasi belum diberikan.')
  }
}

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  const sortedReminders = [...reminders].sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  )

  return (
    <div className="reminders-page">
      <div className="welcome">
        <div>
          <span className="eyebrow">STAY ORGANIZED</span>
          <h1>My Reminders</h1>
          <p>Never miss an important moment in your study journey.</p>
        </div>
        <div className="welcome-decoration">
  <button
    className="add-button"
    type="button"
    onClick={enableNotifications}
  >
    Enable Notifications
  </button>
</div>
      </div>

      <div className="reminder-stats">
        <div className="stat-card">
          <span className="stat-label">Total Reminders</span>
          <h2>{reminders.length}</h2>
        </div>
        <div className="stat-card">
          <span className="stat-label">Upcoming</span>
          <h2>
            {reminders.filter(
              (item) =>
                new Date(`${item.date}T${item.time}`).getTime() >= Date.now()
            ).length}
          </h2>
        </div>
      </div>

      <div className="assignment-panel">
        <h2>{editingId !== null ? 'Edit Reminder' : 'Create Reminder'}</h2>
        <p className="panel-description">
          Set a date and time for something important.
        </p>

        <form className="assignment-form" onSubmit={handleSubmit}>
          <label>
            Reminder Title
            <input
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              placeholder="Example: Prepare for final exam"
              required
            />
          </label>

          <label>
            Category
            <select
              value={form.category}
              onChange={(event) =>
                setForm({
                  ...form,
                  category: event.target.value as ReminderCategory,
                })
              }
            >
              <option value="Study">Study</option>
              <option value="Exam">Exam</option>
              <option value="Presentation">Presentation</option>
              <option value="Personal">Personal</option>
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={form.date}
              onChange={(event) =>
                setForm({ ...form, date: event.target.value })
              }
              required
            />
          </label>

          <label>
            Time
            <input
              type="time"
              value={form.time}
              onChange={(event) =>
                setForm({ ...form, time: event.target.value })
              }
              required
            />
          </label>

          <label className="reminder-notes">
            Notes (Optional)
            <textarea
              value={form.notes}
              onChange={(event) =>
                setForm({ ...form, notes: event.target.value })
              }
              placeholder="Add some details..."
              rows={3}
            />
          </label>

          <div className="reminder-form-actions">
            <button className="add-button" type="submit">
              {editingId !== null ? 'Save Changes' : '+ Create Reminder'}
            </button>

            {editingId !== null && (
              <button
                className="view-all-button"
                type="button"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="assignment-panel">
        <h2>Your Reminders ({reminders.length})</h2>

        {sortedReminders.length === 0 ? (
          <div className="empty-state">
            <span>◷</span>
            <h3>No reminders yet</h3>
            <p>Your scheduled reminders will appear here.</p>
          </div>
        ) : (
          <div className="reminder-list">
            {sortedReminders.map((item) => (
              <article className="reminder-item" key={item.id}>
                <div className="reminder-item-info">
                  <span className="reminder-category">
                    {item.category}
                  </span>
                  <h3>{item.title}</h3>
                  <p>
                    {formatDate(item.date)} · {item.time}
                  </p>
                  {item.notes && <small>{item.notes}</small>}
                </div>

                <div className="reminder-actions">
                  <button
                    className="view-all-button"
                    type="button"
                    onClick={() => handleEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this reminder?')) {
                        onDelete(item.id)
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default RemindersPage
