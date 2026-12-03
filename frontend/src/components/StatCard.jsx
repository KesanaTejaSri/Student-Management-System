export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'blue' }) {
  const palette = {
    blue: { bg: '#eff6ff', color: '#2563eb' },
    green: { bg: '#dcfce7', color: '#16a34a' },
    amber: { bg: '#fef3c7', color: '#d97706' },
    indigo: { bg: '#eef2ff', color: '#4f46e5' },
    rose: { bg: '#ffe4e6', color: '#e11d48' }
  }[accent] || { bg: '#eff6ff', color: '#2563eb' };

  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{title}</div>
        <div className="stat-value">{value}</div>
        {subtitle && <div className="stat-sub">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ backgroundColor: palette.bg, color: palette.color }}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
