export default function StatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase();
  const variant =
    normalized === 'PRESENT' || normalized === 'ACTIVE' || normalized === 'A+' || normalized === 'A'
      ? 'badge-green'
      : normalized === 'LATE' || normalized === 'B+' || normalized === 'B' || normalized === 'FACULTY'
      ? 'badge-amber'
      : normalized === 'ABSENT' || normalized === 'DISABLED' || normalized === 'F'
      ? 'badge-red'
      : normalized === 'ADMIN'
      ? 'badge-blue'
      : 'badge-slate';

  return <span className={`badge ${variant}`}>{status}</span>;
}
