import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  CheckSquare,
  BarChart3,
  BrainCircuit,
  AlertTriangle,
  Bot,
  GraduationCap,
  TrendingUp,
  Zap,
  Target,
  Shield,
  LogOut,
  Bell,
  Menu,
  X,
  User as UserIcon,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const studentNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/subjects', label: 'Subjects & Topics', icon: BookOpen },
  { to: '/planner', label: 'Study Planner', icon: CalendarDays },
  { to: '/tasks', label: 'Tasks & Assignments', icon: CheckSquare },
  { to: '/exams', label: 'Smart Exam Prep', icon: GraduationCap },
  { to: '/performance', label: 'Performance Analytics', icon: BarChart3 },
  { to: '/prediction', label: 'AI Score Prediction', icon: BrainCircuit },
  { to: '/learning-gaps', label: 'Learning Gap Detector', icon: AlertTriangle },
  { to: '/assistant', label: 'AI Study Assistant', icon: Bot },
  { to: '/progress', label: 'Progress Tracker', icon: TrendingUp },
  { to: '/productivity', label: 'Productivity Analyzer', icon: Zap },
  { to: '/goals', label: 'Study Goals', icon: Target },
];

const adminNav = [{ to: '/admin', label: 'Admin Console', icon: Shield }];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  const navItems = user?.role === 'admin' ? adminNav : studentNav;

  const loadNotifications = async () => {
    if (!user || user.role === 'admin') return;
    try {
      const res = await api.get('/notifications/');
      setNotifications(res.data || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // silent
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/mark-all-read');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // silent
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex text-[#252B36]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#252B36]/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E2E8F0] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1746A2] flex items-center justify-center text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[#252B36]">StudySync</span>
              <span className="ml-1 text-xs font-bold px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1746A2]">
                AI
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#252B36] hover:bg-[#EFF6FF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#1746A2] text-white shadow-sm'
                      : 'text-[#252B36]/80 hover:bg-[#EFF6FF] hover:text-[#1746A2]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0] space-y-1">
          {user?.role === 'student' && (
            <NavLink
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#1746A2] text-white'
                    : 'text-[#252B36]/80 hover:bg-[#EFF6FF] hover:text-[#1746A2]'
                }`
              }
            >
              <UserIcon className="w-4 h-4" />
              <span>Profile & Availability</span>
            </NavLink>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#252B36]/80 hover:bg-[#EFF6FF] hover:text-[#1746A2] transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] hover:bg-[#EFF6FF]"
            >
              <Menu className="w-5 h-5 text-[#252B36]" />
            </button>
            <div>
              <p className="text-xs text-[#252B36]/60 font-medium">{todayFormatted}</p>
              <p className="text-sm font-semibold text-[#252B36] hidden sm:block">
                Welcome back, {user?.full_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'student' && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next) loadNotifications();
                  }}
                  className="relative p-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#EFF6FF] transition"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                >
                  <Bell className="w-4 h-4 text-[#1746A2]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#1746A2] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E2E8F0] z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#EFF6FF]">
                      <span className="font-semibold text-sm text-[#1746A2]">
                        Notifications ({unreadCount} unread)
                      </span>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="text-xs font-medium text-[#1746A2] hover:underline flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark all read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="p-1 rounded-lg text-[#252B36]/60 hover:bg-[#DBEAFE] hover:text-[#1746A2]"
                          aria-label="Close notifications"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0]">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-sm text-[#252B36]/60">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-sm transition ${
                              n.is_read ? 'bg-white' : 'bg-[#EFF6FF]/60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-[#252B36] text-xs">{n.title}</p>
                              {!n.is_read && (
                                <button
                                  onClick={() => handleMarkRead(n.id)}
                                  className="text-[11px] text-[#1746A2] font-medium hover:underline shrink-0"
                                >
                                  Read
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-[#252B36]/75 mt-1">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2.5 pl-2 border-l border-[#E2E8F0]">
              <div className="w-9 h-9 rounded-full bg-[#DBEAFE] text-[#1746A2] font-bold text-sm flex items-center justify-center">
                {user?.full_name
                  ?.split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-[#252B36] leading-tight">
                  {user?.full_name}
                </p>
                <p className="text-[11px] text-[#252B36]/60 capitalize">
                  {user?.role === 'admin' ? 'Administrator' : user?.course || 'Student'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

