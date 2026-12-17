import { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { GlobalLightbox } from '../features/PhotoLightbox.jsx';

/**
 * DashboardLayout - kerangka halaman setelah login:
 * sidebar kiri + area konten dengan topbar.
 * Konten halaman dikirim sebagai children.
 */
export default function DashboardLayout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-[264px]">
        <Topbar title={title} subtitle={subtitle} onMenuClick={() => setSidebarOpen(true)} />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      <GlobalLightbox />
    </div>
  );
}
