export function IssuesPanel({ issues, summary, userRole, onReturnIssue }) {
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
          <span
            className={`avail-pill ${
              summary.totalPendingFine > 0 ? 'is-out' : 'is-ok'
            }`}
          >
            Pending Fines: ₹{summary.totalPendingFine}
          </span>
        </div>
      ) : null}

      {issues.length === 0 ? (
        <div className="empty-state glass-card">
          No active or past book issues found for your account.
        </div>
      ) : (
        <div className="issues-list">
          {issues.map((issue, idx) => (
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
