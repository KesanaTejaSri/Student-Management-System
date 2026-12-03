import { Outlet } from 'react-router-dom';
import Topbar from './Topbar';

export default function DashboardLayout() {
  return (
    <div className="app-shell">
      <Topbar />
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
