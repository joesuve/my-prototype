function PaginationControls({ page, pageCount, onPageChange, ariaLabel }) {
  if (pageCount <= 1) return null;

  return (
    <nav className="pagination-controls" aria-label={ariaLabel}>
      <button
        className="pagination-button"
        type="button"
        disabled={page === 1}
        onClick={() => onPageChange(1)}
      >
        First
      </button>
      <button
        className="pagination-button"
        type="button"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>
      <span className="pagination-status" aria-live="polite">
        Page {page} of {pageCount}
      </span>
      <button
        className="pagination-button"
        type="button"
        disabled={page === pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
      <button
        className="pagination-button"
        type="button"
        disabled={page === pageCount}
        onClick={() => onPageChange(pageCount)}
      >
        Last
      </button>
    </nav>
  );
}

export default PaginationControls;
