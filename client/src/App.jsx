import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  clearSession,
  getStoredSession,
  libraryApi,
  saveSession,
} from './api/libraryApi'
import { AmbientBackground } from './components/AmbientBackground'
import { AuthPanel } from './components/AuthPanel'
import { BookCatalog } from './components/BookCatalog'
import { IssuesPanel } from './components/IssuesPanel'
import { ThemeToggle } from './components/ThemeToggle'
import './App.css'

const THEME_KEY = 'campuslib_theme_v1'

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore storage errors
  }
  return 'dark'
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const target = Number(value) || 0
    if (target === 0) {
      setDisplay(0)
      return
    }
    const duration = 520
    const start = performance.now()
    let rafId = 0

    function tick(now) {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(target * eased))
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  return <>{display}</>
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [session, setSession] = useState(getStoredSession)
  const [activeTab, setActiveTab] = useState('catalog')
  const [books, setBooks] = useState([])
  const [issues, setIssues] = useState([])
  const [issueSummary, setIssueSummary] = useState(null)
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [hasLoaded, setHasLoaded] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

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
      setIssueSummary(issuesRes.summary || null)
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
    setHasLoaded(false)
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

  async function handleReserve(book) {
    try {
      const res = await libraryApi.reserveBook(book.id)
      showToast(res.message || `Hold placed for "${book.title}"`)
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
    return (
      <AuthPanel
        onAuthenticated={handleAuthenticated}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  const kpiCards = stats
    ? [
        { label: 'Titles', val: stats.totalTitles, icon: 'book' },
        { label: 'Total Copies', val: stats.totalCopies, icon: 'layers' },
        { label: 'Available', val: stats.availableCopies, icon: 'check' },
        { label: 'Active Issues', val: stats.activeIssuesCount, icon: 'clock' },
        {
          label: 'Overdue',
          val: stats.overdueIssuesCount,
          icon: 'alert',
          warn: stats.overdueIssuesCount > 0,
        },
      ]
    : []

  return (
    <div className="app-shell">
      <AmbientBackground />

      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand-wrap">
            <span className="brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
            </span>
            <strong>CampusLib</strong>
            <span className={`role-badge role-${session.user.role}`}>
              {session.user.role}
            </span>
          </div>

          <div className="user-bar">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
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
            {kpiCards.map((item) => (
              <div
                key={item.label}
                className={`kpi-card glass-card ${item.warn ? 'is-overdue-warn' : ''}`}
              >
                <div className="kpi-head">
                  <span>{item.label}</span>
                  <span className="kpi-icon" aria-hidden="true">
                    {item.icon === 'book' && (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                      </svg>
                    )}
                    {item.icon === 'layers' && (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 2 7 12 12 22 7 12 2" />
                        <polyline points="2 17 12 22 22 17" />
                        <polyline points="2 12 12 17 22 12" />
                      </svg>
                    )}
                    {item.icon === 'check' && (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    )}
                    {item.icon === 'clock' && (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    )}
                    {item.icon === 'alert' && (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    )}
                  </span>
                </div>
                <strong>
                  <AnimatedNumber value={item.val} />
                </strong>
              </div>
            ))}
          </div>
        ) : null}

        <div className="segmented-control nav-segmented" role="tablist">
          <span
            className={`seg-slider ${activeTab === 'issues' ? 'is-right' : ''}`}
            aria-hidden="true"
          />
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalog'}
            className={`seg-btn ${activeTab === 'catalog' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            Book Catalog
            <span className="tab-count">{books.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'issues'}
            className={`seg-btn ${activeTab === 'issues' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('issues')}
          >
            {session.user.role === 'librarian' ? 'All Issues' : 'My Issues'}
            <span className="tab-count">{issues.length}</span>
          </button>
        </div>

        {!hasLoaded && books.length === 0 ? (
          <div className="empty-state glass-card">Loading library data...</div>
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
            onReserve={handleReserve}
            onAddBook={handleAddBook}
            onAddCopy={handleAddCopy}
            onDeleteBook={handleDeleteBook}
          />
        ) : (
          <IssuesPanel
            issues={issues}
            summary={issueSummary}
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
