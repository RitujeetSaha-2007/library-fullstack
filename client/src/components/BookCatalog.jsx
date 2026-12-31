import { useState } from 'react'

export function BookCatalog({
  books,
  userRole,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
  onBorrow,
  onReserve,
  onAddBook,
  onAddCopy,
  onDeleteBook,
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [isbn, setIsbn] = useState('')
  const [bookCategory, setBookCategory] = useState('Software Engineering')
  const [publishedYear, setPublishedYear] = useState('2024')
  const [totalCopies, setTotalCopies] = useState('3')
  const [formError, setFormError] = useState('')
  const [borrowingId, setBorrowingId] = useState('')

  const isLibrarian = userRole === 'librarian'

  async function handleCreate(event) {
    event.preventDefault()
    setFormError('')
    try {
      await onAddBook({
        title,
        author,
        isbn,
        category: bookCategory,
        publishedYear: Number(publishedYear),
        totalCopies: Number(totalCopies),
      })
      setTitle('')
      setAuthor('')
      setIsbn('')
      setShowAddForm(false)
    } catch (err) {
      setFormError(err.message)
    }
  }

  async function handleBorrowClick(book) {
    setBorrowingId(book.id)
    try {
      await onBorrow(book)
    } finally {
      setBorrowingId('')
    }
  }

  return (
    <section aria-label="Library book catalog">
      <div className="toolbar">
        <div className="search-input-wrap">
          <svg
            className="search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search books by title, author, ISBN, or category..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search books"
          />
          {search ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              &times;
            </button>
          ) : null}
        </div>

        <select
          aria-label="Filter by category"
          className="select-input"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {isLibrarian ? (
          <div className="librarian-toolbar-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const header = 'Title,Author,ISBN,Category,Year,Available,Total'
                const rows = books.map(
                  (b) =>
                    `"${b.title.replace(/"/g, '""')}","${b.author.replace(/"/g, '""')}",${b.isbn},"${b.category}",${b.publishedYear},${b.availableCopies},${b.totalCopies}`,
                )
                const blob = new Blob([[header, ...rows].join('\n')], {
                  type: 'text/csv;charset=utf-8;',
                })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'campuslib-catalog.csv'
                a.click()
                URL.revokeObjectURL(url)
              }}
            >
              Export CSV
            </button>
            <button
              type="button"
              className="btn-shimmer-cta btn-compact"
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              {showAddForm ? 'Close Form' : '+ Add Book'}
            </button>
          </div>
        ) : null}
      </div>

      {isLibrarian && showAddForm ? (
        <form className="add-book-card glass-card" onSubmit={handleCreate}>
          <h2>Add New Book (Librarian Only)</h2>
          <div className="add-book-grid">
            <input
              required
              placeholder="Book Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              required
              placeholder="Author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
            <input
              required
              placeholder="10 or 13-digit ISBN"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
            />
            <input
              required
              placeholder="Category"
              value={bookCategory}
              onChange={(e) => setBookCategory(e.target.value)}
            />
            <input
              required
              type="number"
              placeholder="Year"
              value={publishedYear}
              onChange={(e) => setPublishedYear(e.target.value)}
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Copies"
              value={totalCopies}
              onChange={(e) => setTotalCopies(e.target.value)}
            />
          </div>
          {formError ? <p className="error-text">{formError}</p> : null}
          <button type="submit" className="btn-shimmer-cta btn-compact">
            Save Book
          </button>
        </form>
      ) : null}

      {books.length === 0 ? (
        <div className="empty-state glass-card">
          No books matched your search. Try clearing the filters.
        </div>
      ) : (
        <div className="book-grid">
          {books.map((book, idx) => {
            const isBorrowing = borrowingId === book.id
            return (
              <article
                key={book.id}
                className="book-card glass-card stagger-card"
                style={{ animationDelay: `${Math.min(idx, 12) * 45}ms` }}
              >
                <div className="book-accent-line" aria-hidden="true" />
                <div className="book-card-top">
                  <span className="pill">{book.category}</span>
                  <span
                    className={`avail-pill ${
                      book.availableCopies > 0 ? 'is-ok' : 'is-out'
                    }`}
                  >
                    {book.availableCopies > 0 ? (
                      <span className="live-dot" aria-hidden="true" />
                    ) : null}
                    {book.availableCopies} / {book.totalCopies} available
                  </span>
                </div>

                <h3>{book.title}</h3>
                <p className="book-author">
                  {book.author} &bull; {book.publishedYear}
                </p>
                <p className="book-isbn">ISBN: {book.isbn}</p>

                <div className="book-actions">
                  {book.availableCopies > 0 ? (
                    <button
                      type="button"
                      className="btn-shimmer-cta btn-borrow"
                      disabled={isBorrowing}
                      onClick={() => handleBorrowClick(book)}
                    >
                      {isBorrowing ? (
                        <span className="cta-loading">
                          <span className="btn-spinner" aria-hidden="true" />
                          Borrowing...
                        </span>
                      ) : (
                        'Borrow Book'
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ flex: 1 }}
                      onClick={() => onReserve(book)}
                    >
                      Place Hold
                    </button>
                  )}

                  {isLibrarian ? (
                    <>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => onAddCopy(book)}
                        title="Add 1 copy"
                      >
                        +1 Copy
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onDeleteBook(book)}
                      >
                        Delete
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
