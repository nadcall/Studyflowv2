import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import SettingsPage, {
  type ThemeMode,
  type AccentColor,
} from './SettingsPage'
import ProfileCard from './ProfileCard'
import { supabase } from './lib/supabaseClient'
import AuthPage from './AuthPage'
import ProfilePage from './ProfilePage'
import RemindersPage, { type Reminder } from './RemindersPage'
import PomodoroPage from './PomodoroPage'
import CalendarPage from './CalendarPage'
import NotesPage from './NotesPage'
import SpinPage from './SpinPage'
import CalculatorPage from './CalculatorPage'
import { useLanguage } from './lib/LanguageContext'
import { LanguageToggle } from './LanguageToggle'
import './App.css'
import './extras.css'

type Page =
  | 'Dashboard'
  | 'My Courses'
  | 'Assignments'
  | 'Calendar'
  | 'Notes'
  | 'Pomodoro'
  | 'Reminders'
  | 'Spin'
  | 'Calculator'
  | 'Settings'
type Status = 'Not Started' | 'In Progress' | 'Completed'

type Assignment = {
  id: number
  dbId?: string
  title: string
  course: string
  deadline: string
  status: Status
}

type Course = {
  id: number
  dbId?: string
  name: string
  lecturer: string
  color: string
}

const menus: { name: Page; icon: string }[] = [
  { name: 'Dashboard', icon: '◈' },
  { name: 'My Courses', icon: '▦' },
  { name: 'Assignments', icon: '▤' },
  { name: 'Calendar', icon: '◷' },
  { name: 'Notes', icon: '▧' },
  { name: 'Pomodoro', icon: '◴' },
  { name: 'Spin', icon: '✳' },
  { name: 'Reminders', icon: '♧' },
  { name: 'Calculator', icon: '⊞' },
]

// Baca list dari localStorage dengan aman (pastikan hasilnya array)
function loadList<T>(key: string): T[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

type AppProfile = {
  id: string
  username: string
  display_name: string
  bio: string
  avatar_url: string | null
  banner_url: string | null
}

function App() {
  const { t } = useLanguage()
  const [activePage, setActivePage] = useState<Page>('Dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [userId, setUserId] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const [userProfile, setUserProfile] = useState<AppProfile | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [showProfileCard, setShowProfileCard] = useState(false)
  const [joinedAt, setJoinedAt] = useState<string | null>(null)

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('studyflow-theme')
    return saved === 'dark' || saved === 'light' || saved === 'system'
      ? saved
      : 'dark'
  })

  const [accent, setAccent] = useState<AccentColor>(() => {
    const saved = localStorage.getItem('studyflow-accent')
    const validAccents: AccentColor[] = [
      'purple',
      'pink',
      'blue',
      'green',
      'orange',
      'red',
      'teal',
    ]

    return validAccents.includes(saved as AccentColor)
      ? (saved as AccentColor)
      : 'purple'
  })

  // Simpan preferensi tema dan warna
  useEffect(() => {
    localStorage.setItem('studyflow-theme', theme)
    localStorage.setItem('studyflow-accent', accent)
  }, [theme, accent])

  // Terapkan tema dan ikuti perubahan tema perangkat
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const effectiveTheme =
        theme === 'system' ? (media.matches ? 'dark' : 'light') : theme

      document.documentElement.dataset.theme = effectiveTheme
      document.documentElement.dataset.accent = accent
    }

    applyTheme()
    media.addEventListener('change', applyTheme)

    return () => media.removeEventListener('change', applyTheme)
  }, [theme, accent])

  const [assignments, setAssignments] = useState<Assignment[]>(() =>
    loadList<Assignment>('studyflow-assignments')
  )
  const [courses, setCourses] = useState<Course[]>(() =>
    loadList<Course>('studyflow-courses')
  )
  const [coursesReady, setCoursesReady] = useState(false)
  const [assignmentsReady, setAssignmentsReady] = useState(false)
  const [reminders, setReminders] = useState<Reminder[]>(() =>
    loadList<Reminder>('studyflow-reminders')
  )

  const [title, setTitle] = useState('')
  const [course, setCourse] = useState('')
  const [deadline, setDeadline] = useState('')
  const [courseName, setCourseName] = useState('')
  const [lecturer, setLecturer] = useState('')
  const [courseColor, setCourseColor] = useState('#8B5CF6')
  const [editingId, setEditingId] = useState<number | null>(null)

  useEffect(() => {
    if (!assignmentsReady) return
    localStorage.setItem('studyflow-assignments', JSON.stringify(assignments))
  }, [assignments, assignmentsReady])

  useEffect(() => {
    if (!coursesReady) return
    localStorage.setItem('studyflow-courses', JSON.stringify(courses))
  }, [courses, coursesReady])

  useEffect(() => {
    localStorage.setItem('studyflow-reminders', JSON.stringify(reminders))
  }, [reminders])

  // AUTHENTICATION
  useEffect(() => {
    let mounted = true

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) console.error('Session error:', error.message)
      setIsAuthenticated(Boolean(data.session))
      setUserId(data.session?.user.id ?? '')
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setIsAuthenticated(Boolean(session))
      setUserId(session?.user.id ?? '')
      if (!session) setUserProfile(null)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Muat profil setelah login, supaya nama dan avatar tidak hilang saat refresh
  // (sesuaikan nama tabel "profiles" kalau di Supabase-mu berbeda)
  useEffect(() => {
    if (!userId) return
    let cancelled = false

    void supabase
      .from('profiles')
      .select('id, username, display_name, bio, avatar_url, banner_url')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error('Profile error:', error.message)
          return
        }
        if (data) setUserProfile(data as AppProfile)
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  // Tanggal akun dibuat (untuk kartu profil)
  useEffect(() => {
    if (!userId) {
      setJoinedAt(null)
      return
    }

    let cancelled = false

    void supabase.auth.getUser().then(({ data, error }) => {
      if (cancelled) return
      if (error) {
        console.error('Failed to load account creation date:', error)
        return
      }
      setJoinedAt(data.user?.created_at ?? null)
    })

    return () => {
      cancelled = true
    }
  }, [userId])

  // Muat courses dari Supabase
  useEffect(() => {
    if (!userId) return

    let cancelled = false

    async function loadCourses() {
      setCoursesReady(false)

      const { data, error } = await supabase
        .from('courses')
        .select('id, name, lecturer, color')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (cancelled) return

      if (error) {
        console.error('Courses load error:', error.message)
        setCoursesReady(true)
        return
      }

      if (data && data.length > 0) {
        setCourses(
          data.map((item, index) => ({
            id: Date.now() + index,
            dbId: item.id,
            name: item.name,
            lecturer: item.lecturer ?? '',
            color: item.color ?? '#8B5CF6',
          }))
        )
        setCoursesReady(true)
        return
      }

      // Database kosong: impor data lama dari localStorage (sekali saja)
      const localCourses = loadList<Course>('studyflow-courses')

      if (localCourses.length > 0) {
        const rows = localCourses.map((item) => ({
          user_id: userId,
          name: item.name,
          lecturer: item.lecturer ?? '',
          color: item.color ?? '#8B5CF6',
        }))

        const { data: inserted, error: insertError } = await supabase
          .from('courses')
          .insert(rows)
          .select('id, name, lecturer, color')

        if (cancelled) return

        if (insertError) {
          console.error('Courses import error:', insertError.message)
          setCoursesReady(true)
          return
        }

        setCourses(
          (inserted ?? []).map((item, index) => ({
            id: localCourses[index]?.id ?? Date.now() + index,
            dbId: item.id,
            name: item.name,
            lecturer: item.lecturer ?? '',
            color: item.color ?? '#8B5CF6',
          }))
        )
      } else {
        setCourses([])
      }

      setCoursesReady(true)
    }

    void loadCourses()

    return () => {
      cancelled = true
    }
  }, [userId])

  // Muat assignments dari Supabase
  useEffect(() => {
    if (!userId) {
      setAssignments([])
      setAssignmentsReady(false)
      return
    }

    let cancelled = false

    async function loadAssignments() {
      setAssignmentsReady(false)

      const { data, error } = await supabase
        .from('assignments')
        .select('id, title, course, due_date, status')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (cancelled) return

      if (error) {
        console.error('Assignments load error:', error.message)
        setAssignmentsReady(true)
        return
      }

      // Database sudah berisi data: pakai data Supabase
      if (data && data.length > 0) {
        setAssignments(
          data.map((item, index) => ({
            id: Date.now() + index,
            dbId: item.id,
            title: item.title,
            course: item.course ?? '',
            deadline: item.due_date ?? '',
            status: (item.status ?? 'Not Started') as Status,
          }))
        )
        setAssignmentsReady(true)
        return
      }

      // Database kosong: impor data lama dari localStorage (sekali saja)
      const localAssignments = loadList<Assignment>('studyflow-assignments')

      if (localAssignments.length > 0) {
        const rows = localAssignments.map((item) => ({
          user_id: userId,
          title: item.title,
          course: item.course,
          due_date: item.deadline || null,
          status: item.status,
        }))

        const { data: inserted, error: insertError } = await supabase
          .from('assignments')
          .insert(rows)
          .select('id, title, course, due_date, status')

        if (cancelled) return

        if (insertError) {
          console.error('Assignments import error:', insertError.message)
          setAssignmentsReady(true)
          return
        }

        setAssignments(
          (inserted ?? []).map((item, index) => ({
            id: localAssignments[index]?.id ?? Date.now() + index,
            dbId: item.id,
            title: item.title,
            course: item.course ?? '',
            deadline: item.due_date ?? '',
            status: (item.status ?? 'Not Started') as Status,
          }))
        )
      } else {
        setAssignments([])
      }

      setAssignmentsReady(true)
    }

    void loadAssignments()

    return () => {
      cancelled = true
    }
  }, [userId])

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      window.alert(error.message)
      return
    }

    setProfileOpen(false)
    setShowProfile(false)
    setShowProfileCard(false)
    setUserProfile(null)
    setCourses([])
    setCoursesReady(false)
    setAssignments([])
    setAssignmentsReady(false)
    localStorage.removeItem('studyflow-courses')
    localStorage.removeItem('studyflow-assignments')
    setActivePage('Dashboard')
  }

  // ASSIGNMENT FUNCTIONS
  async function addAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (
      !title.trim() ||
      !course ||
      !deadline ||
      !userId ||
      !assignmentsReady
    ) {
      return
    }

    // MODE EDIT
    if (editingId !== null) {
      const existing = assignments.find((item) => item.id === editingId)
      if (!existing) {
        resetAssignmentForm()
        return
      }

      const updatedData = {
        title: title.trim(),
        course,
        due_date: deadline,
      }

      let dbId = existing.dbId

      if (dbId) {
        const { error } = await supabase
          .from('assignments')
          .update(updatedData)
          .eq('id', dbId)
          .eq('user_id', userId)

        if (error) {
          window.alert(t.assignments.errUpdate(error.message))
          return
        }
      } else {
        // Data lama yang belum punya ID database: simpan sebagai data baru
        const { data, error } = await supabase
          .from('assignments')
          .insert({
            user_id: userId,
            ...updatedData,
            status: existing.status,
          })
          .select('id')
          .single()

        if (error) {
          window.alert(t.assignments.errSave(error.message))
          return
        }

        dbId = data.id
      }

      setAssignments((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, title: title.trim(), course, deadline, dbId }
            : item
        )
      )
      resetAssignmentForm()
      return
    }

    // MODE TAMBAH
    const { data, error } = await supabase
      .from('assignments')
      .insert({
        user_id: userId,
        title: title.trim(),
        course,
        due_date: deadline,
        status: 'Not Started',
      })
      .select('id')
      .single()

    if (error) {
      window.alert(t.assignments.errSave(error.message))
      return
    }

    const newAssignment: Assignment = {
      id: Date.now(),
      dbId: data.id,
      title: title.trim(),
      course,
      deadline,
      status: 'Not Started',
    }

    setAssignments((previous) => [...previous, newAssignment])
    resetAssignmentForm()
  }

  function resetAssignmentForm() {
    setEditingId(null)
    setTitle('')
    setCourse('')
    setDeadline('')
  }

  function startEdit(item: Assignment) {
    setEditingId(item.id)
    setTitle(item.title)
    setCourse(item.course)
    setDeadline(item.deadline)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function changeStatus(id: number, status: Status) {
    const selected = assignments.find((item) => item.id === id)
    if (!selected) return

    if (selected.dbId) {
      const { error } = await supabase
        .from('assignments')
        .update({ status })
        .eq('id', selected.dbId)
        .eq('user_id', userId)

      if (error) {
        window.alert(t.assignments.errStatus(error.message))
        return
      }
    }

    setAssignments((previous) =>
      previous.map((item) => (item.id === id ? { ...item, status } : item))
    )
  }

  async function deleteAssignment(id: number) {
    const selected = assignments.find((item) => item.id === id)
    if (!selected) return

    if (selected.dbId) {
      const { error } = await supabase
        .from('assignments')
        .delete()
        .eq('id', selected.dbId)
        .eq('user_id', userId)

      if (error) {
        window.alert(t.assignments.errDelete(error.message))
        return
      }
    }

    if (editingId === id) resetAssignmentForm()
    setAssignments((previous) => previous.filter((item) => item.id !== id))
  }

  // COURSE FUNCTIONS
  async function addCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = courseName.trim()
    if (!name || !userId || !coursesReady) return

    const alreadyExists = courses.some(
      (item) => item.name.toLowerCase() === name.toLowerCase()
    )

    if (alreadyExists) {
      window.alert(t.courses.existsAlert(name))
      return
    }

    const newCourse = {
      id: Date.now(),
      name,
      lecturer: lecturer.trim(),
      color: courseColor,
    }

    const { data, error } = await supabase
      .from('courses')
      .insert({
        user_id: userId,
        name: newCourse.name,
        lecturer: newCourse.lecturer,
        color: newCourse.color,
      })
      .select('id')
      .single()

    if (error) {
      window.alert(t.courses.errSave(error.message))
      return
    }

    setCourses((previous) => [...previous, { ...newCourse, dbId: data.id }])

    setCourseName('')
    setLecturer('')
    setCourseColor('#8B5CF6')
  }

  async function deleteCourse(id: number) {
    const selectedCourse = courses.find((item) => item.id === id)
    if (!selectedCourse) return

    const hasAssignments = assignments.some(
      (item) => item.course === selectedCourse.name
    )

    if (hasAssignments) {
      window.alert(t.courses.usedAlert(selectedCourse.name))
      return
    }

    const confirmed = window.confirm(t.courses.confirmDelete(selectedCourse.name))

    if (!confirmed) return

    if (selectedCourse.dbId) {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', selectedCourse.dbId)
        .eq('user_id', userId)

      if (error) {
        window.alert(t.courses.errDelete(error.message))
        return
      }
    }

    setCourses((previous) => previous.filter((item) => item.id !== id))
  }

  // REMINDER FUNCTIONS
  function addReminder(data: Omit<Reminder, 'id'>) {
    setReminders((previous) => [...previous, { id: Date.now(), ...data }])
  }

  function updateReminder(id: number, data: Omit<Reminder, 'id'>) {
    setReminders((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...data } : item))
    )
  }

  function deleteReminder(id: number) {
    setReminders((previous) => previous.filter((item) => item.id !== id))
  }

  // DASHBOARD DATA
  const completedCount = assignments.filter(
    (item) => item.status === 'Completed'
  ).length

  const pendingCount = assignments.length - completedCount

  const progressPercent =
    assignments.length === 0
      ? 0
      : Math.round((completedCount / assignments.length) * 100)

  const todayKey = new Date().toLocaleDateString('en-CA')

  const sortedAssignments = [...assignments].sort((a, b) =>
    a.deadline.localeCompare(b.deadline)
  )

  const recentAssignments = [...assignments]
    .sort((a, b) => b.id - a.id)
    .slice(0, 3)

  const displayName = userProfile?.display_name || t.common.student
  const avatarContent = userProfile?.avatar_url ? (
    <img src={userProfile.avatar_url} alt="Avatar" />
  ) : (
    displayName.charAt(0).toUpperCase()
  )

  if (authLoading) {
    return <div className="auth-loading">{t.common.loadingApp}</div>
  }

  if (!isAuthenticated) {
    return <AuthPage onAuthenticated={() => setIsAuthenticated(true)} />
  }

  return (
    <div className="app">
      {showProfile && userId && (
        <ProfilePage
          userId={userId}
          onClose={() => setShowProfile(false)}
          onProfileUpdated={(profile) => setUserProfile(profile)}
        />
      )}

      {showProfileCard && userProfile && (
        <ProfileCard
          profile={userProfile}
          joinedAt={joinedAt}
          onClose={() => setShowProfileCard(false)}
          onEdit={() => {
            setShowProfileCard(false)
            setShowProfile(true)
          }}
        />
      )}

      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="brand">
          <div className="brand-icon">S</div>
          {!sidebarCollapsed && <span>StudyFlow</span>}

          <button
            className="sidebar-toggle"
            type="button"
            onClick={() => setSidebarCollapsed((previous) => !previous)}
            aria-label={
              sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar
            }
            title={
              sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar
            }
          >
            {sidebarCollapsed ? '›' : '‹'}
          </button>
        </div>

        <nav
          className="liquid-nav"
          style={
            {
              '--active-index': menus.findIndex(
                (menu) => menu.name === activePage
              ),
            } as CSSProperties
          }
        >
          {menus.some((menu) => menu.name === activePage) && (
            <div className="nav-indicator" />
          )}

          {menus.map((menu) => (
            <button
              key={menu.name}
              type="button"
              className={`nav-item ${activePage === menu.name ? 'active' : ''}`}
              onClick={() => setActivePage(menu.name)}
            >
              <span className="nav-icon">{menu.icon}</span>
              <span>{t.nav[menu.name]}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-wrapper">
            <button
              className="profile profile-trigger"
              type="button"
              onClick={() => setProfileOpen((previous) => !previous)}
              aria-expanded={profileOpen}
            >
              <div className="avatar">{avatarContent}</div>

              {!sidebarCollapsed && (
                <>
                  <div className="profile-details">
                    <strong>{displayName}</strong>
                    <small>@{userProfile?.username || 'student'}</small>
                  </div>
                  <span className="profile-arrow">
                    {profileOpen ? '⌃' : '⌄'}
                  </span>
                </>
              )}
            </button>

            {profileOpen && !sidebarCollapsed && (
              <div className="profile-dropdown">
                <div className="dropdown-heading">
                  <strong>{displayName}</strong>
                  <small>{t.profileMenu.personalAccount}</small>
                </div>

                <button
                  className="dropdown-option"
                  type="button"
                  onClick={() => {
                    setProfileOpen(false)
                    setShowProfileCard(true)
                  }}
                >
                  <span>◉</span>
                  <div>
                    <strong>{t.profileMenu.myProfile}</strong>
                    <small>{t.profileMenu.myProfileDesc}</small>
                  </div>
                </button>

                <button
                  className="dropdown-option"
                  type="button"
                  onClick={() => {
                    setProfileOpen(false)
                    setActivePage('Settings')
                  }}
                >
                  <span>⚙</span>
                  <div>
                    <strong>{t.profileMenu.settings}</strong>
                    <small>{t.profileMenu.settingsDesc}</small>
                  </div>
                </button>

                <button
                  className="dropdown-close"
                  type="button"
                  onClick={() => setProfileOpen(false)}
                >
                  {t.profileMenu.closeMenu}
                </button>

                <button
                  className="dropdown-close"
                  type="button"
                  onClick={() => void handleSignOut()}
                >
                  {t.profileMenu.signOut}
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span className="breadcrumb">
            {t.topbar.workspace} / {t.nav[activePage]}
          </span>
          <div className="topbar-right">
            <LanguageToggle />
            <span className="date">{t.topbar.learningSpace}</span>
            <div className="avatar">{avatarContent}</div>
          </div>
        </header>

        <section className="content">
          {/* DASHBOARD */}
          {activePage === 'Dashboard' && (
            <div className="dashboard-view">
              <div className="welcome">
                <div>
                  <span className="eyebrow">{t.dashboard.eyebrow}</span>
                  <h1>{t.dashboard.greeting(displayName)}</h1>
                  <p>{t.dashboard.subtitle}</p>
                </div>
                <div className="welcome-decoration">✦</div>
              </div>

              <div className="dashboard-bento">
                <div className="dashboard-left">
                  <div className="dashboard-overview">
                    <div className="overview-header">
                      <div>
                        <span className="eyebrow">
                          {t.dashboard.performanceEyebrow}
                        </span>
                        <h2>{t.dashboard.learningProgress}</h2>
                        <p>{t.dashboard.learningProgressDesc}</p>
                      </div>
                      <div className="progress-number">{progressPercent}%</div>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    <div className="progress-footer">
                      <span>{t.dashboard.completedCount(completedCount)}</span>
                      <span>
                        {t.dashboard.totalAssignments(assignments.length)}
                      </span>
                    </div>
                  </div>

                  <div className="stats">
                    <div className="stat-card">
                      <span className="stat-label">
                        {t.dashboard.activeCourses}
                      </span>
                      <h2>{courses.length}</h2>
                      <span className="stat-note">
                        {t.dashboard.activeCoursesNote}
                      </span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">
                        {t.dashboard.pendingTasks}
                      </span>
                      <h2>{pendingCount}</h2>
                      <span className="stat-note">
                        {t.dashboard.pendingTasksNote}
                      </span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">{t.dashboard.completed}</span>
                      <h2>{completedCount}</h2>
                      <span className="stat-note">
                        {t.dashboard.completedNote}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="recent-panel">
                  <div className="recent-header">
                    <div>
                      <span className="eyebrow">{t.dashboard.stayOrganized}</span>
                      <h2>{t.dashboard.recentAssignments}</h2>
                    </div>
                    <button
                      className="view-all-button"
                      type="button"
                      onClick={() => setActivePage('Assignments')}
                    >
                      {t.dashboard.viewAll}
                    </button>
                  </div>

                  {recentAssignments.length === 0 ? (
                    <div className="recent-empty">
                      <p>{t.dashboard.noAssignments}</p>
                      <button
                        className="view-all-button"
                        type="button"
                        onClick={() => setActivePage('Assignments')}
                      >
                        {t.dashboard.addFirstAssignment}
                      </button>
                    </div>
                  ) : (
                    <div className="recent-list">
                      {recentAssignments.map((item) => (
                        <div className="recent-item" key={item.id}>
                          <div className="recent-item-info">
                            <strong>{item.title}</strong>
                            <small>
                              {item.course} · {t.dashboard.deadlinePrefix}:{' '}
                              {item.deadline}
                            </small>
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
                            {t.status[item.status]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="section-heading">
                <h2>{t.dashboard.myWorkspace}</h2>
                <p>{t.dashboard.myWorkspaceDesc}</p>
              </div>

              <div className="workspace-grid">
                {menus
                  .filter((menu) => menu.name !== 'Dashboard')
                  .map((menu) => {
                    const label = t.nav[menu.name]
                    return (
                      <button
                        className="workspace-card"
                        type="button"
                        key={menu.name}
                        onClick={() => setActivePage(menu.name)}
                      >
                        <div className="card-icon purple">{menu.icon}</div>
                        <h3>{label}</h3>
                        <p>{t.dashboard.openWorkspace(label)}</p>
                        <span className="card-link">
                          {t.dashboard.exploreWorkspace(label)}
                        </span>
                      </button>
                    )
                  })}
              </div>
            </div>
          )}

          {/* ASSIGNMENTS */}
          {activePage === 'Assignments' && (
            <>
              <div className="welcome">
                <div>
                  <span className="eyebrow">{t.assignments.eyebrow}</span>
                  <h1>{t.assignments.title}</h1>
                  <p>{t.assignments.subtitle}</p>
                </div>
                <div className="welcome-decoration">✦</div>
              </div>

              <div className="stats">
                <div className="stat-card">
                  <span className="stat-label">{t.assignments.all}</span>
                  <h2>{assignments.length}</h2>
                </div>
                <div className="stat-card">
                  <span className="stat-label">{t.assignments.pending}</span>
                  <h2>{pendingCount}</h2>
                </div>
                <div className="stat-card">
                  <span className="stat-label">{t.assignments.completed}</span>
                  <h2>{completedCount}</h2>
                </div>
              </div>

              <div className="assignment-panel">
                <h2>
                  {editingId !== null
                    ? t.assignments.editTitle
                    : t.assignments.addTitle}
                </h2>
                <p className="panel-description">
                  {editingId !== null
                    ? t.assignments.editDesc
                    : t.assignments.addDesc}
                </p>

                <form
                  className="assignment-form"
                  onSubmit={(event) => void addAssignment(event)}
                >
                  <label>
                    {t.assignments.fieldTitle}
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder={t.assignments.placeholderTitle}
                      required
                    />
                  </label>

                  <label>
                    {t.assignments.fieldCourse}
                    <select
                      value={course}
                      onChange={(event) => setCourse(event.target.value)}
                      required
                      disabled={courses.length === 0}
                    >
                      <option value="">
                        {courses.length === 0
                          ? t.assignments.addCourseFirst
                          : t.assignments.selectCourse}
                      </option>
                      {courses.map((item) => (
                        <option key={item.id} value={item.name}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    {t.assignments.fieldDeadline}
                    <input
                      type="date"
                      value={deadline}
                      onChange={(event) => setDeadline(event.target.value)}
                      required
                    />
                  </label>

                  <button
                    className="add-button"
                    type="submit"
                    disabled={courses.length === 0 || !assignmentsReady}
                  >
                    {editingId !== null
                      ? t.common.saveChanges
                      : t.assignments.addButton}
                  </button>

                  {editingId !== null && (
                    <button
                      className="view-all-button"
                      type="button"
                      onClick={resetAssignmentForm}
                    >
                      {t.common.cancel}
                    </button>
                  )}
                </form>

                {courses.length === 0 && (
                  <p className="panel-description">
                    {t.assignments.needCoursePrefix}{' '}
                    <button
                      className="view-all-button"
                      type="button"
                      onClick={() => setActivePage('My Courses')}
                    >
                      {t.assignments.goToCourses}
                    </button>
                  </p>
                )}
              </div>

              <div className="assignment-panel">
                <h2>{t.assignments.listTitle}</h2>
                <p className="panel-description">{t.assignments.listDesc}</p>

                {assignments.length === 0 ? (
                  <div className="empty-state">
                    <span>▤</span>
                    <h3>{t.assignments.emptyTitle}</h3>
                    <p>{t.assignments.emptyDesc}</p>
                  </div>
                ) : (
                  <div className="assignment-list">
                    {sortedAssignments.map((item) => (
                      <article className="assignment-item" key={item.id}>
                        <div className="assignment-info">
                          <h3>{item.title}</h3>
                          <p>{item.course}</p>
                          <small
                            className={
                              item.status !== 'Completed' && item.deadline < todayKey
                                ? 'overdue'
                                : undefined
                            }
                          >
                            {t.assignments.fieldDeadline}: {item.deadline}
                            {item.status !== 'Completed' && item.deadline < todayKey
                              ? ` · ${t.assignments.overdue}`
                              : ''}
                          </small>
                        </div>

                        <div className="assignment-actions">
                          <select
                            value={item.status}
                            onChange={(event) =>
                              void changeStatus(
                                item.id,
                                event.target.value as Status
                              )
                            }
                          >
                            <option value="Not Started">
                              {t.status['Not Started']}
                            </option>
                            <option value="In Progress">
                              {t.status['In Progress']}
                            </option>
                            <option value="Completed">
                              {t.status.Completed}
                            </option>
                          </select>

                          <button
                            className="view-all-button"
                            type="button"
                            onClick={() => startEdit(item)}
                          >
                            {t.common.edit}
                          </button>

                          <button
                            className="delete-button"
                            type="button"
                            onClick={() => void deleteAssignment(item.id)}
                          >
                            {t.common.delete}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* MY COURSES */}
          {activePage === 'My Courses' && (
            <>
              <div className="welcome">
                <div>
                  <span className="eyebrow">{t.courses.eyebrow}</span>
                  <h1>{t.courses.title}</h1>
                  <p>{t.courses.subtitle}</p>
                </div>
                <div className="welcome-decoration">✦</div>
              </div>

              <div className="assignment-panel">
                <h2>{t.courses.addTitle}</h2>
                <p className="panel-description">{t.courses.addDesc}</p>

                <form className="assignment-form" onSubmit={addCourse}>
                  <label>
                    {t.courses.fieldName}
                    <input
                      value={courseName}
                      onChange={(event) => setCourseName(event.target.value)}
                      placeholder={t.courses.placeholderName}
                      required
                    />
                  </label>

                  <label>
                    {t.courses.fieldLecturer}
                    <input
                      value={lecturer}
                      onChange={(event) => setLecturer(event.target.value)}
                      placeholder={t.courses.placeholderLecturer}
                    />
                  </label>

                  <label>
                    {t.courses.fieldColor}
                    <input
                      type="color"
                      value={courseColor}
                      onChange={(event) => setCourseColor(event.target.value)}
                    />
                  </label>

                  <button className="add-button" type="submit">
                    {t.courses.addButton}
                  </button>
                </form>
              </div>

              <div className="assignment-panel">
                <h2>{t.courses.listTitle(courses.length)}</h2>

                {courses.length === 0 ? (
                  <div className="empty-state">
                    <span>▦</span>
                    <h3>{t.courses.emptyTitle}</h3>
                    <p>{t.courses.emptyDesc}</p>
                  </div>
                ) : (
                  <div className="course-grid">
                    {courses.map((item) => (
                      <article
                        className="course-card"
                        key={item.id}
                        style={{ borderTop: `3px solid ${item.color}` }}
                      >
                        <div
                          className="course-color"
                          style={{ background: item.color }}
                        />
                        <h3>{item.name}</h3>
                        <p>{item.lecturer || t.courses.noLecturer}</p>

                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => void deleteCourse(item.id)}
                        >
                          {t.courses.deleteButton}
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* OTHER PAGES */}
          {activePage === 'Calendar' && (
            <CalendarPage
              assignments={assignments}
              courses={courses}
              reminders={reminders}
            />
          )}

          {activePage === 'Notes' && <NotesPage courses={courses} />}

          {activePage === 'Settings' && (
            <SettingsPage
              theme={theme}
              accent={accent}
              onThemeChange={setTheme}
              onAccentChange={setAccent}
            />
          )}

          {activePage === 'Pomodoro' && <PomodoroPage />}

          {activePage === 'Spin' && <SpinPage />}

          {activePage === 'Calculator' && <CalculatorPage />}

          {activePage === 'Reminders' && (
            <RemindersPage
              reminders={reminders}
              onAdd={addReminder}
              onUpdate={updateReminder}
              onDelete={deleteReminder}
            />
          )}
        </section>
      </main>
    </div>
  )
}

export default App