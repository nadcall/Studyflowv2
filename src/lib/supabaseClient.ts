import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

type MockUser = {
  id: string
  email: string
  created_at: string
  user_metadata: {
    full_name?: string
  }
}

type MockSession = {
  access_token: string
  user: MockUser
}

type MockUserRecord = MockUser & {
  password: string
}

type Row = Record<string, unknown>

type QueryResult<T = Row> = {
  data: T | null
  error: Error | null
}

type AuthChangeCallback = (
  event: 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT',
  session: MockSession | null,
) => void

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function createMockSupabase() {
  console.warn(
    '[nothing by nad] Supabase env vars missing — using local in-browser fallback.',
  )

  const SESSION_KEY = 'studyflow-mock-session'
  const USERS_KEY = 'studyflow-mock-users'
  const ASSETS_KEY = 'studyflow-mock-assets'
  const tableKey = (table: string) => `studyflow-mock-table:${table}`
  const DEMO_USER_ID = 'demo-studyflow-user'
  const DEMO_EMAIL = 'demo@studyflow.app'
  const DEMO_PASSWORD = 'demo12345'

  const listeners = new Set<AuthChangeCallback>()

  function ensureDemoAccount() {
    const users = readJson<MockUserRecord[]>(USERS_KEY, [])
    if (!users.some((u) => u.email === DEMO_EMAIL)) {
      writeJson(USERS_KEY, [
        ...users,
        {
          id: DEMO_USER_ID,
          email: DEMO_EMAIL,
          password: DEMO_PASSWORD,
          created_at: '2026-01-15T08:00:00.000Z',
          user_metadata: { full_name: 'Nad Demo' },
        },
      ])
    }

    const profiles = readJson<Row[]>(tableKey('profiles'), [])
    if (!profiles.some((p) => p.id === DEMO_USER_ID)) {
      writeJson(tableKey('profiles'), [
        ...profiles,
        {
          id: DEMO_USER_ID,
          username: 'nad_demo',
          display_name: 'Nad',
          bio: 'Fokus belajar tenang dan terarah · nothing by nad',
          avatar_url: null,
          banner_url: null,
        },
      ])
    }
  }

  ensureDemoAccount()

  function getSessionSync(): MockSession | null {
    return readJson<MockSession | null>(SESSION_KEY, null)
  }

  function setSessionSync(session: MockSession | null) {
    if (session) {
      writeJson(SESSION_KEY, session)
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  }

  function emitAuth(
    event: 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT',
    session: MockSession | null,
  ) {
    for (const cb of listeners) {
      cb(event, session)
    }
  }

  function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('Failed to read image file.'))
      reader.readAsDataURL(file)
    })
  }

  function createQueryBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'
    let payload: Row | Row[] | null = null
    let upsertConflictKey = 'id'
    let returnSingle: 'single' | 'maybeSingle' | null = null
    let wantsSelect = false
    const filters: Array<{ col: string; val: unknown }> = []
    let orderSpec: { col: string; ascending: boolean } | null = null

    async function execute(): Promise<QueryResult<unknown>> {
      const rows = readJson<Row[]>(tableKey(table), [])

      const matches = (row: Row) =>
        filters.every((f) => row[f.col] === f.val)

      if (op === 'select') {
        let result = rows.filter(matches)
        if (orderSpec) {
          const { col, ascending } = orderSpec
          result = [...result].sort((a, b) => {
            const av = String(a[col] ?? '')
            const bv = String(b[col] ?? '')
            return ascending ? av.localeCompare(bv) : bv.localeCompare(av)
          })
        }
        if (returnSingle === 'single') {
          if (result.length === 0) {
            return { data: null, error: new Error('Row not found.') }
          }
          return { data: result[0], error: null }
        }
        if (returnSingle === 'maybeSingle') {
          return { data: result[0] ?? null, error: null }
        }
        return { data: result, error: null }
      }

      if (op === 'insert') {
        const items = Array.isArray(payload)
          ? payload
          : payload
            ? [payload]
            : []
        const now = new Date().toISOString()
        const created = items.map((item) => ({
          id: item.id ?? createId(),
          created_at: item.created_at ?? now,
          ...item,
        }))
        writeJson(tableKey(table), [...rows, ...created])

        if (!wantsSelect) {
          return { data: null, error: null }
        }
        if (returnSingle === 'single') {
          return { data: created[0] ?? null, error: null }
        }
        if (returnSingle === 'maybeSingle') {
          return { data: created[0] ?? null, error: null }
        }
        return { data: created, error: null }
      }

      if (op === 'update') {
        const patch = (Array.isArray(payload) ? payload[0] : payload) ?? {}
        const updatedRows: Row[] = []
        const nextRows = rows.map((row) => {
          if (!matches(row)) return row
          const next = { ...row, ...patch }
          updatedRows.push(next)
          return next
        })
        writeJson(tableKey(table), nextRows)
        if (!wantsSelect) return { data: null, error: null }
        if (returnSingle) return { data: updatedRows[0] ?? null, error: null }
        return { data: updatedRows, error: null }
      }

      if (op === 'upsert') {
        const items = Array.isArray(payload)
          ? payload
          : payload
            ? [payload]
            : []
        const nextRows = [...rows]
        for (const item of items) {
          const keyVal = item[upsertConflictKey]
          const idx = nextRows.findIndex(
            (r) => r[upsertConflictKey] === keyVal,
          )
          if (idx >= 0) {
            nextRows[idx] = { ...nextRows[idx], ...item }
          } else {
            nextRows.push({
              id: item.id ?? createId(),
              created_at: new Date().toISOString(),
              ...item,
            })
          }
        }
        writeJson(tableKey(table), nextRows)
        return { data: wantsSelect ? items : null, error: null }
      }

      if (op === 'delete') {
        const nextRows = rows.filter((row) => !matches(row))
        writeJson(tableKey(table), nextRows)
        return { data: null, error: null }
      }

      return { data: null, error: null }
    }

    const builder = {
      select(_columns?: string) {
        wantsSelect = true
        return builder
      },
      insert(values: Row | Row[]) {
        op = 'insert'
        payload = values
        return builder
      },
      update(values: Row) {
        op = 'update'
        payload = values
        return builder
      },
      upsert(values: Row | Row[], options?: { onConflict?: string }) {
        op = 'upsert'
        payload = values
        if (options?.onConflict) {
          upsertConflictKey = options.onConflict
        }
        return builder
      },
      delete() {
        op = 'delete'
        return builder
      },
      eq(col: string, val: unknown) {
        filters.push({ col, val })
        return builder
      },
      order(col: string, options?: { ascending?: boolean }) {
        orderSpec = { col, ascending: options?.ascending ?? true }
        return builder
      },
      single() {
        returnSingle = 'single'
        return builder
      },
      maybeSingle() {
        returnSingle = 'maybeSingle'
        return builder
      },
      then<TResult1 = QueryResult<any>, TResult2 = never>(
        onfulfilled?:
          | ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>)
          | null,
        onrejected?:
          | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
          | null,
      ) {
        return execute().then(onfulfilled, onrejected)
      },
    }

    return builder
  }

  return {
    auth: {
      async getSession() {
        return { data: { session: getSessionSync() }, error: null }
      },
      async getUser() {
        const session = getSessionSync()
        return { data: { user: session?.user ?? null }, error: null }
      },
      onAuthStateChange(callback: AuthChangeCallback) {
        listeners.add(callback)
        return {
          data: {
            subscription: {
              unsubscribe() {
                listeners.delete(callback)
              },
            },
          },
        }
      },
      async signUp({
        email,
        password,
        options,
      }: {
        email: string
        password: string
        options?: { data?: { full_name?: string } }
      }) {
        const normalizedEmail = email.trim().toLowerCase()
        const users = readJson<MockUserRecord[]>(USERS_KEY, [])
        if (users.some((u) => u.email === normalizedEmail)) {
          return {
            data: { user: null, session: null },
            error: new Error('An account with this email already exists.'),
          }
        }

        const fullName = options?.data?.full_name?.trim() || 'Student'
        const newUser: MockUserRecord = {
          id: createId(),
          email: normalizedEmail,
          password,
          created_at: new Date().toISOString(),
          user_metadata: { full_name: fullName },
        }

        writeJson(USERS_KEY, [...users, newUser])

        const profiles = readJson<Row[]>(tableKey('profiles'), [])
        const usernameBase = fullName
          .toLowerCase()
          .replace(/[^a-z0-9_.]/g, '_')
          .slice(0, 16)
        const username =
          usernameBase.length >= 3
            ? usernameBase
            : `student_${newUser.id.slice(0, 6)}`
        writeJson(tableKey('profiles'), [
          ...profiles,
          {
            id: newUser.id,
            username,
            display_name: fullName,
            bio: '',
            avatar_url: null,
            banner_url: null,
          },
        ])

        const publicUser: MockUser = {
          id: newUser.id,
          email: newUser.email,
          created_at: newUser.created_at,
          user_metadata: newUser.user_metadata,
        }
        const session: MockSession = {
          access_token: `mock-token-${newUser.id}`,
          user: publicUser,
        }
        setSessionSync(session)
        emitAuth('SIGNED_IN', session)

        return { data: { user: publicUser, session }, error: null }
      },
      async signInWithPassword({
        email,
        password,
      }: {
        email: string
        password: string
      }) {
        const normalizedEmail = email.trim().toLowerCase()
        const users = readJson<MockUserRecord[]>(USERS_KEY, [])
        const matched = users.find((u) => u.email === normalizedEmail)

        if (!matched || matched.password !== password) {
          return {
            data: { user: null, session: null },
            error: new Error(
              'Invalid email or password. Please check your credentials or register.',
            ),
          }
        }

        const publicUser: MockUser = {
          id: matched.id,
          email: matched.email,
          created_at: matched.created_at,
          user_metadata: matched.user_metadata,
        }
        const session: MockSession = {
          access_token: `mock-token-${matched.id}`,
          user: publicUser,
        }
        setSessionSync(session)
        emitAuth('SIGNED_IN', session)

        return { data: { user: publicUser, session }, error: null }
      },
      async signOut() {
        setSessionSync(null)
        emitAuth('SIGNED_OUT', null)
        return { error: null }
      },
    },
    from(table: string) {
      return createQueryBuilder(table)
    },
    storage: {
      from(_bucket: string) {
        return {
          async upload(path: string, file: File) {
            try {
              const dataUrl = await fileToDataUrl(file)
              const assets = readJson<Record<string, string>>(ASSETS_KEY, {})
              assets[path] = dataUrl
              writeJson(ASSETS_KEY, assets)
              return { data: { path }, error: null }
            } catch (err) {
              return {
                data: null,
                error:
                  err instanceof Error
                    ? err
                    : new Error('Failed to store image.'),
              }
            }
          },
          getPublicUrl(path: string) {
            const assets = readJson<Record<string, string>>(ASSETS_KEY, {})
            return { data: { publicUrl: assets[path] ?? '' } }
          },
        }
      },
    },
  }
}

export const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey)
    : (createMockSupabase() as unknown as ReturnType<typeof createClient>)