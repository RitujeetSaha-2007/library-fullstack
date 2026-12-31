import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  clearSession,
  getStoredSession,
  libraryApi,
  saveSession,
} from './api/libraryApi'
import { AuthPanel } from './components/AuthPanel'
import { BookCatalog } from './components/BookCatalog'
import { IssuesPanel } from './components/IssuesPanel'
import './App.css'

function App() {
  const [session, setSession] = useState(getStoredSession)
  const [activeTab, setActiveTab] = useState('catalog')
  const [books, setBooks] = useState([])
  const [issues, setIssues] = useState([])
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [hasLoaded, setHasLoaded] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = useCallback((message) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const loadData = useCallback(async () => {
    if (!session.token) return
    try {
      const [booksRes, issuesRes, statsRes] = await Promise.all([
        libraryApi.listBooks({ search, category }),
        libraryApi.listIssues(),
        libraryApi.getStats(),
      ])
      setBooks(booksRes.data || [])
      setIssues(issuesRes.data || [])
      setStats(statsRes.data || null)
      setHasLoaded(true)
    } catch (err) {
      showToast(err.message)
      setHasLoaded(true)
    }
  }, [session.token, search, category, showToast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const categories = useMemo(() => {
    const set = new Set(books.map((b) => b.category).filter(Boolean))
    return Array.from(set).sort()
  }, [books])

  function handleAuthenticated(token, user) {
    saveSession(token, user)
    setSession({ token, user })
    showToast(`Signed in as ${user.name} (${user.role})`)
  }

  function handleLogout() {
    clearSession()
    setSession({ token: '', user: null })
    setBooks([])
    setIssues([])
    setStats(null)
  }

  async function handleBorrow(book) {
    try {
      await libraryApi.issueBook({ bookId: book.id })
      showToast(`Borrowed "${book.title}"`)
      await loadData()
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleAddBook(payload) {
    await libraryApi.createBook(payload)
    showToast(`Added "${payload.title}" to catalog`)
    await loadData()
  }

  async function handleAddCopy(book) {
    try {
      await libraryApi.updateBook(book.id, {
        totalCopies: book.totalCopies + 1,
      })
      showToast(`Updated copies for "${book.title}"`)
      await loadData()
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleDeleteBook(book) {
    try {
      await libraryApi.deleteBook(book.id)
      showToast(`Deleted "${book.title}"`)
      await loadData()
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleReturnIssue(issue) {
    try {
      await libraryApi.returnIssue(issue.id)
      showToast(`Returned "${issue.bookTitle}"`)
      await loadData()
    } catch (err) {
      showToast(err.message)
    }
  }

  if (!session.token || !session.user) {
    return <AuthPanel onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand-wrap">
            <strong>CampusLib</strong>
            <span className={`role-badge role-${session.user.role}`}>
              {session.user.role}
            </span>
          </div>

          <div className="user-bar">
            <span className="user-name">{session.user.name}</span>
            <button type="button" className="btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        {stats ? (
          <div className="kpi-grid" aria-label="Library statistics">
            <div className="kpi-card">
              <span>Titles</span>
              <strong>{stats.totalTitles}</strong>
            </div>
            <div className="kpi-card">
              <span>Total Copies</span>
              <strong>{stats.totalCopies}</strong>
            </div>
            <div className="kpi-card">
              <span>Available</span>
              <strong>{stats.availableCopies}</strong>
            </div>
            <div className="kpi-card">
              <span>Active Issues</span>
              <strong>{stats.activeIssuesCount}</strong>
            </div>
            <div className="kpi-card">
              <span>Overdue</span>
              <strong>{stats.overdueIssuesCount}</strong>
            </div>
          </div>
        ) : null}

        <div className="nav-tabs" role="tablist">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'catalog' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            Book Catalog ({books.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'issues' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('issues')}
          >
            {session.user.role === 'librarian' ? 'All Issues' : 'My Issues'} (
            {issues.length})
          </button>
        </div>

        {!hasLoaded && books.length === 0 ? (
          <div className="empty-state">Loading library data...</div>
        ) : activeTab === 'catalog' ? (
          <BookCatalog
            books={books}
            userRole={session.user.role}
            search={search}
            onSearchChange={setSearch}
            category={category}
            onCategoryChange={setCategory}
            categories={categories}
            onBorrow={handleBorrow}
            onAddBook={handleAddBook}
            onAddCopy={handleAddCopy}
            onDeleteBook={handleDeleteBook}
          />
        ) : (
          <IssuesPanel
            issues={issues}
            userRole={session.user.role}
            onReturnIssue={handleReturnIssue}
          />
        )}
      </main>

      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

export default App
