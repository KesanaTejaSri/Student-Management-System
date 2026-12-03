export default function TableSkeleton({ rows = 5, cols = 6 }) {
  return (
    <div style={{ display: 'grid', gap: 12, padding: '8px 0' }}>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: 12
          }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="skeleton skeleton-line" style={{ height: 18, marginBottom: 0 }} />
          ))}
        </div>
      ))}
    </div>
  );
}
