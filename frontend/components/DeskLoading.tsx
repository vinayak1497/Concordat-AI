export function LoadingIndicator({ label, inline = false }: { label: string; inline?: boolean }) {
  return (
    <div className={inline ? "desk-progress-inline" : "desk-progress"} role="status" aria-label={label}>
      <span className="desk-progress-ring" aria-hidden="true" />
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="desk" role="status" aria-label="Loading your workspace">
      <div className="sidebar desk-skeleton" aria-hidden="true">
        <i className="skeleton-brand" />
        <div className="skeleton-nav">
          {[70, 86, 104, 120, 66].map(width => <i key={width} style={{ width }} />)}
        </div>
      </div>
      <div className="workspace desk-skeleton" aria-hidden="true">
        <header><i className="skeleton-crumb" /></header>
        <i className="skeleton-title" />
        <div className="skeleton-cards"><i /><i /><i /></div>
      </div>
    </div>
  );
}
