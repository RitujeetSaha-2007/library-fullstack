import { useMemo, useState } from 'react'

export function IssuesPanel({ issues, summary, userRole, onReturnIssue }) {
  const [filter, setFilter] = useState('all')

  const filteredIssues = useMemo(() => {
    if (filter === 'issued') return issues.filter((i) => i.status === 'issued')
    if (filter === 'overdue') return issues.filter((i) => i.overdue)
    if (filter === 'returned') {
      return issues.filter((i) => i.status === 'returned')
    }
    return issues
  }, [issues, filter])

  function exportIssuesCsv() {
    const header = 'Book Title,Student Name,Student ID,Due Date,Status,Fine (INR)'
    const rows = filteredIssues.map(
      (i) =>
        `"${i.bookTitle.replace(/"/g, '""')}","${i.studentName.replace(/"/g, '""')}",${i.studentId},${i.dueDate},${i.overdue ? 'overdue' : i.status},${i.fineAmount}`,
    )
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'campuslib-issues.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section aria-label="Borrowed books and issues">
      {summary ? (
        <div className="quota-banner glass-card">
          <div>
            <strong>
              {userRole === 'librarian' ? 'Library Active Issues' : 'Your Borrowing Quota'}
            </strong>
            <p className="issue-meta">
              {userRole === 'librarian'
                ? `${summary.activeCount} active loans across all students`
                : `${summary.activeCount} of ${summary.maxAllowed} books borrowed (${summary.remainingQuota} remaining)`}
            </p>
          </div>
          <div className="librarian-toolbar-actions">
            <span
              className={`avail-pill ${
                summary.totalPendingFine > 0 ? 'is-out' : 'is-ok'
              }`}
            >
              Pending Fines: ₹{summary.totalPendingFine}
            </span>
            {userRole === 'librarian' && filteredIssues.length > 0 ? (
              <button
                type="button"
                className="btn-ghost"
                onClick={exportIssuesCsv}
              >
                Export Issues CSV
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {issues.length > 0 ? (
        <div className="issue-filter-row" role="group" aria-label="Filter issues by status">
          {['all', 'issued', 'overdue', 'returned'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`demo-pill issue-filter-pill ${
                filter === tab ? 'is-active' : ''
              }`}
              onClick={() => setFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      ) : null}

      {filteredIssues.length === 0 ? (
        <div className="empty-state glass-card">
          No book issues match this filter.
        </div>
      ) : (
        <div className="issues-list">
          {filteredIssues.map((issue, idx) => (
            <article
              key={issue.id}
              className="issue-card glass-card stagger-card"
              style={{ animationDelay: `${Math.min(idx, 12) * 45}ms` }}
            >
              <div className="issue-main">
                <div className="issue-badges">
                  <span
                    className={`avail-pill ${
                      issue.status === 'returned'
                        ? 'is-ok'
                        : issue.overdue
                          ? 'is-out'
                          : 'is-warn'
                    }`}
                  >
                    {issue.status === 'returned'
                      ? 'Returned'
                      : issue.overdue
                        ? `Overdue (₹${issue.fineAmount} fine)`
                        : 'Issued'}
                  </span>
                  <span className="issue-due">Due: {issue.dueDate}</span>
                </div>

                <h3>{issue.bookTitle}</h3>
                <p className="issue-meta">
                  {userRole === 'librarian'
                    ? `Borrower: ${issue.studentName} (${issue.studentId})`
                    : `Student ID: ${issue.studentId}`}
                </p>
              </div>

              {issue.status === 'issued' ? (
                <button
                  type="button"
                  className="btn-shimmer-cta btn-compact"
                  onClick={() => onReturnIssue(issue)}
                >
                  Return Book
                </button>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
