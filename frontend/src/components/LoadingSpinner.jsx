export default function LoadingSpinner({ label = 'Loading data...' }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
      <span style={{ fontSize: '0.9rem' }}>{label}</span>
    </div>
  );
}
