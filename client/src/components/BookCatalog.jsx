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

  return (
    <section aria-label="Library book catalog">
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          placeholder="Search books by title, author, ISBN, or category..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />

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
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            {showAddForm ? 'Close Form' : '+ Add Book'}
          </button>
        ) : null}
      </div>

      {isLibrarian && showAddForm ? (
        <form className="add-book-card" onSubmit={handleCreate}>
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
          <button type="submit" className="btn-primary">
            Save Book to MongoDB
          </button>
        </form>
      ) : null}

      {books.length === 0 ? (
        <div className="empty-state">
          No books matched your search. Try clearing the filters.
        </div>
      ) : (
        <div className="book-grid">
          {books.map((book) => (
            <article key={book.id} className="book-card">
              <div className="book-card-top">
                <span className="pill">{book.category}</span>
                <span
                  className={`avail-pill ${
                    book.availableCopies > 0 ? 'is-ok' : 'is-out'
                  }`}
                >
                  {book.availableCopies} / {book.totalCopies} available
                </span>
              </div>

              <h3>{book.title}</h3>
              <p className="book-author">
                {book.author} • {book.publishedYear}
              </p>
              <p className="book-isbn">ISBN: {book.isbn}</p>

              <div className="book-actions">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={book.availableCopies < 1}
                  onClick={() => onBorrow(book)}
                >
                  {book.availableCopies > 0 ? 'Borrow Book' : 'Out of Stock'}
                </button>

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
          ))}
        </div>
      )}
    </section>
  )
}
