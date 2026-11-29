import { useEffect, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { useLanguage } from './lib/LanguageContext'

type Note = {
  id: number
  title: string
  description?: string
  content: string
  course: string
  updatedAt: string
}

function loadNotes(): Note[] {
  try {
    const data = JSON.parse(localStorage.getItem('studyflow-notes') || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function formatDate(date: string, locale: string, fallback: string) {
  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return fallback
  }

  return parsedDate.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function NotesPage({
  courses,
}: {
  courses: { id: number; name: string }[]
}) {
  const { t } = useLanguage()
  const [notes, setNotes] = useState<Note[]>(loadNotes)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [course, setCourse] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    localStorage.setItem('studyflow-notes', JSON.stringify(notes))
  }, [notes])

  const activeNote = notes.find((item) => item.id === activeNoteId)

  const sortedNotes = [...notes].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  )

  function clearForm() {
    setEditingId(null)
    setTitle('')
    setDescription('')
    setContent('')
    setCourse('')
  }

  function closeForm() {
    clearForm()
    setShowForm(false)
  }

  function openNewNote() {
    setActiveNoteId(null)
    clearForm()
    setShowForm(true)
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!title.trim() || !content.trim()) return

    const updatedAt = new Date().toISOString()

    if (editingId !== null) {
      setNotes((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: title.trim(),
                description: description.trim(),
                content: content.trim(),
                course,
                updatedAt,
              }
            : item
        )
      )
      setActiveNoteId(editingId)
    } else {
      const newNote: Note = {
        id: Date.now(),
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        course,
        updatedAt,
      }

      setNotes((previous) => [...previous, newNote])
      setActiveNoteId(newNote.id)
    }

    // Setelah disimpan, catatan langsung terbuka di tampilan detail
    closeForm()
  }

  function startEdit(item: Note) {
    setEditingId(item.id)
    setActiveNoteId(item.id)
    setTitle(item.title)
    setDescription(item.description || '')
    setContent(item.content)
    setCourse(item.course || '')
    setShowForm(true)
  }

  function deleteNote(id: number) {
    if (!window.confirm(t.notes.confirmDelete)) return

    setNotes((previous) => previous.filter((item) => item.id !== id))
    setActiveNoteId(null)
    closeForm()
  }

  // Kartu catatan bisa dibuka dengan Enter atau Spasi (aksesibilitas keyboard)
  function handleCardKeyDown(event: KeyboardEvent<HTMLDivElement>, id: number) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setActiveNoteId(id)
    }
  }

  return (
    <>
      {/* CREATE / EDIT FORM */}
      {showForm && (
        <div className="assignment-panel notes-editor">
          <div className="notes-editor-header">
            <button
              className="notes-back-button"
              type="button"
              onClick={closeForm}
            >
              {t.notes.back}
            </button>

            <span className="notes-editor-label">
              {editingId !== null ? t.notes.editTag : t.notes.newTag}
            </span>
          </div>

          <h2>
            {editingId !== null ? t.notes.editTitle : t.notes.createTitle}
          </h2>

          <p className="panel-description">{t.notes.formDesc}</p>

          <form className="assignment-form" onSubmit={saveNote}>
            <label>
              {t.notes.fieldTitle}
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t.notes.placeholderTitle}
                required
              />
            </label>

            <label>
              {t.notes.fieldDescription}
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={t.notes.placeholderDescription}
              />
            </label>

            <label>
              {t.notes.fieldCourse}
              <select
                value={course}
                onChange={(event) => setCourse(event.target.value)}
              >
                <option value="">{t.common.general}</option>

                {courses.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {t.notes.fieldContent}
              <textarea
                className="notes-content-input"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t.notes.placeholderContent}
                required
              />
            </label>

            <div className="notes-form-actions">
              <button className="add-button" type="submit">
                {editingId !== null
                  ? t.common.saveChanges
                  : t.notes.createButton}
              </button>

              <button
                className="view-all-button"
                type="button"
                onClick={closeForm}
              >
                {t.common.cancel}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* NOTE DETAIL */}
      {!showForm && activeNote && (
        <div className="assignment-panel notes-detail">
          <button
            className="notes-back-button"
            type="button"
            onClick={() => setActiveNoteId(null)}
          >
            {t.notes.allNotes}
          </button>

          <div className="notes-detail-heading">
            <div className="notes-folder-icon large">▰</div>

            <div className="notes-detail-title">
              <span className="notes-editor-label">{t.notes.noteTag}</span>
              <h2>{activeNote.title}</h2>
              <p>{activeNote.description?.trim() || t.notes.noDescription}</p>
            </div>
          </div>

          <div className="notes-detail-meta">
            <span>{activeNote.course || t.common.general}</span>
            <span>
              {t.notes.updatedPrefix(
                formatDate(
                  activeNote.updatedAt,
                  t.notes.locale,
                  t.notes.dateUnavailable
                )
              )}
            </span>
          </div>

          <div className="notes-content">
            <h3>{t.notes.fieldContent}</h3>
            <p>{activeNote.content}</p>
          </div>

          <div className="notes-detail-actions">
            <button
              className="add-button"
              type="button"
              onClick={() => startEdit(activeNote)}
            >
              {t.notes.editButton}
            </button>

            <button
              className="delete-button"
              type="button"
              onClick={() => deleteNote(activeNote.id)}
            >
              {t.notes.deleteButton}
            </button>
          </div>
        </div>
      )}

      {/* NOTE LIST */}
      {!showForm && !activeNote && (
        <div className="assignment-panel notes-library">
          <div className="notes-library-header">
            <div>
              <h2>{t.notes.listTitle(notes.length)}</h2>
              <p className="panel-description">{t.notes.listDesc}</p>
            </div>

            <button
              className="add-button notes-add-button"
              type="button"
              onClick={openNewNote}
            >
              {t.notes.addButton}
            </button>
          </div>

          {notes.length === 0 ? (
            <div className="empty-state">
              <span>▰</span>
              <h3>{t.notes.emptyTitle}</h3>
              <p>{t.notes.emptyDesc}</p>
            </div>
          ) : (
            <div className="notes-grid">
              {sortedNotes.map((item) => (
                <div
                  className="note-card notes-folder-card"
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveNoteId(item.id)}
                  onKeyDown={(event) => handleCardKeyDown(event, item.id)}
                >
                  <div className="notes-folder-top">
                    <div className="notes-folder-icon">▰</div>
                    <span className="notes-folder-arrow">↗</span>
                  </div>

                  <h3>{item.title}</h3>

                  <p className="notes-folder-description">
                    {item.description?.trim() || t.notes.openCardHint}
                  </p>

                  <div className="notes-folder-footer">
                    <span>{item.course || t.common.general}</span>
                    <span>
                      {formatDate(
                        item.updatedAt,
                        t.notes.locale,
                        t.notes.dateUnavailable
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default NotesPage