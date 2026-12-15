export default function Loading() {
  return <main className="page content" aria-busy="true" aria-label="Loading titles"><div className="skeleton-line skeleton-kicker"/><div className="skeleton-line skeleton-heading"/><div className="skeleton-grid">{Array.from({ length: 10 }, (_, index) => <div className="skeleton-card" key={index}><div className="skeleton-poster"/><div className="skeleton-line"/><div className="skeleton-line short"/></div>)}</div></main>;
}
