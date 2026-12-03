import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No records found', description = 'Try adjusting your filters or adding a new record.' }) {
  return (
    <div className="empty-state">
      <Inbox size={40} strokeWidth={1.5} />
      <h4>{title}</h4>
      <p style={{ margin: 0, fontSize: '0.88rem' }}>{description}</p>
    </div>
  );
}
