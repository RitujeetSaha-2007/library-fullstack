const TOKEN_KEY = 'campuslib_token_v1'
const USER_KEY = 'campuslib_user_v1'

export function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const rawUser = localStorage.getItem(USER_KEY)
    const user = rawUser ? JSON.parse(rawUser) : null
    if (token && user) return { token, user }
  } catch {
    // Ignore invalid storage
  }
  return { token: '', user: null }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

async function request(path, options = {}) {
  const { token } = getStoredSession()
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const response = await fetch(path, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message =
      Array.isArray(data.details) && data.details.length > 0
        ? data.details.join(', ')
        : data.message || data.error || `Request failed (${response.status})`
    throw new Error(message)
  }

  return data
}

export const libraryApi = {
  signup: (payload) =>
    request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStats: () => request('/api/stats'),
  listBooks: ({ search = '', category = 'All', page = 1 } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: '12' })
    if (search.trim()) params.set('search', search.trim())
    if (category !== 'All') params.set('category', category)
    return request(`/api/books?${params.toString()}`)
  },
  createBook: (payload) =>
    request('/api/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBook: (id, payload) =>
    request(`/api/books/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteBook: (id) =>
    request(`/api/books/${id}`, {
      method: 'DELETE',
    }),
  reserveBook: (id) =>
    request(`/api/books/${id}/reserve`, {
      method: 'POST',
    }),
  listIssues: () => request('/api/issues'),
  issueBook: (payload) =>
    request('/api/issues', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  returnIssue: (id) =>
    request(`/api/issues/${id}/return`, {
      method: 'PATCH',
    }),
}
