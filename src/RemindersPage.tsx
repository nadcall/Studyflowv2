import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { useLanguage } from './lib/LanguageContext'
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
  const { t } = useLanguage()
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
              body: `${t.reminders.categories[reminder.category]} · ${reminder.time}${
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
  }, [reminders, t.reminders.categories])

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
      window.alert(t.reminders.notifUnsupported)
      return
    }

    const permission = await Notification.requestPermission()

    if (permission === 'granted') {
      new Notification('StudyFlow', {
        body: t.reminders.notifEnabledBody,
      })
    } else {
      window.alert(t.reminders.notifDenied)
    }
  }

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(t.reminders.locale, {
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
          <span className="eyebrow">{t.reminders.eyebrow}</span>
          <h1>{t.reminders.title}</h1>
          <p>{t.reminders.subtitle}</p>
        </div>
        <div className="welcome-decoration">
          <button
            className="add-button"
            type="button"
            onClick={enableNotifications}
          >
            {t.reminders.enableNotif}
          </button>
        </div>
      </div>

      <div className="reminder-stats">
        <div className="stat-card">
          <span className="stat-label">{t.reminders.total}</span>
          <h2>{reminders.length}</h2>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t.reminders.upcoming}</span>
          <h2>
            {reminders.filter(
              (item) =>
                new Date(`${item.date}T${item.time}`).getTime() >= Date.now()
            ).length}
          </h2>
        </div>
      </div>

      <div className="assignment-panel">
        <h2>
          {editingId !== null
            ? t.reminders.editTitle
            : t.reminders.createTitle}
        </h2>
        <p className="panel-description">{t.reminders.formDesc}</p>

        <form className="assignment-form" onSubmit={handleSubmit}>
          <label>
            {t.reminders.fieldTitle}
            <input
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              placeholder={t.reminders.placeholderTitle}
              required
            />
          </label>

          <label>
            {t.reminders.fieldCategory}
            <select
              value={form.category}
              onChange={(event) =>
                setForm({
                  ...form,
                  category: event.target.value as ReminderCategory,
                })
              }
            >
              <option value="Study">{t.reminders.categories.Study}</option>
              <option value="Exam">{t.reminders.categories.Exam}</option>
              <option value="Presentation">
                {t.reminders.categories.Presentation}
              </option>
              <option value="Personal">
                {t.reminders.categories.Personal}
              </option>
            </select>
          </label>

          <label>
            {t.reminders.fieldDate}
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
            {t.reminders.fieldTime}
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
            {t.reminders.fieldNotes}
            <textarea
              value={form.notes}
              onChange={(event) =>
                setForm({ ...form, notes: event.target.value })
              }
              placeholder={t.reminders.placeholderNotes}
              rows={3}
            />
          </label>

          <div className="reminder-form-actions">
            <button className="add-button" type="submit">
              {editingId !== null
                ? t.common.saveChanges
                : t.reminders.createButton}
            </button>

            {editingId !== null && (
              <button
                className="view-all-button"
                type="button"
                onClick={cancelEdit}
              >
                {t.common.cancel}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="assignment-panel">
        <h2>{t.reminders.listTitle(reminders.length)}</h2>

        {sortedReminders.length === 0 ? (
          <div className="empty-state">
            <span>◷</span>
            <h3>{t.reminders.emptyTitle}</h3>
            <p>{t.reminders.emptyDesc}</p>
          </div>
        ) : (
          <div className="reminder-list">
            {sortedReminders.map((item) => (
              <article className="reminder-item" key={item.id}>
                <div className="reminder-item-info">
                  <span className="reminder-category">
                    {t.reminders.categories[item.category]}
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
                    {t.common.edit}
                  </button>
                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.reminders.confirmDelete)) {
                        onDelete(item.id)
                      }
                    }}
                  >
                    {t.common.delete}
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
