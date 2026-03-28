import { useState } from 'react';
import { LayoutDashboard, FolderKanban, Users, CalendarCheck } from 'lucide-react';
import './index.css';
import { Projects } from './pages/Projects';
import { People } from './pages/People';
import { Planning } from './pages/Planning';
import { Dashboard } from './pages/Dashboard';

type Tab = 'dashboard' | 'projects' | 'people' | 'planning';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'projects', label: 'Projects', icon: <FolderKanban size={18} /> },
  { id: 'people', label: 'People', icon: <Users size={18} /> },
  { id: 'planning', label: 'Planning', icon: <CalendarCheck size={18} /> },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 text-base">Resource Planner</span>
            </div>
            <nav className="flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    tab === t.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'projects' && <Projects />}
        {tab === 'people' && <People />}
        {tab === 'planning' && <Planning />}
      </main>
    </div>
  );
}
