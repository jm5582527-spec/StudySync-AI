import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  BookOpen,
  CalendarDays,
  CheckSquare,
  GraduationCap,
  Target,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load admin statistics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading statistics...</div>;
  }

  if (error) {
    return <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">{error}</div>;
  }

  const cards = [
    { label: 'Total Students', value: stats.total_students, icon: Users },
    { label: 'Active Students', value: stats.active_students, icon: UserCheck },
    { label: 'Inactive Students', value: stats.inactive_students, icon: UserX },
    { label: 'Total Subjects', value: stats.total_subjects, icon: BookOpen },
    {
      label: 'Topics Completed',
      value: `${stats.completed_topics} / ${stats.total_topics}`,
      icon: CheckSquare,
    },
    {
      label: 'Study Sessions',
      value: `${stats.completed_study_sessions} / ${stats.total_study_sessions}`,
      icon: CalendarDays,
    },
    { label: 'Examinations Tracked', value: stats.total_examinations, icon: GraduationCap },
    { label: 'Study Goals Created', value: stats.total_goals, icon: Target },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#1746A2] to-[#2563EB] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#DBEAFE]">
            Admin Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Platform Statistics</h1>
          <p className="text-sm text-[#EFF6FF]/90 mt-1">
            Live aggregated metrics across all registered students—no private marks exposed.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/students"
            className="px-4 py-2.5 rounded-xl bg-white text-[#1746A2] font-semibold text-xs sm:text-sm hover:bg-[#EFF6FF] transition"
          >
            Manage Students
          </Link>
          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 rounded-xl bg-[#60A5FA]/25 border border-[#DBEAFE]/40 text-white font-semibold text-xs sm:text-sm hover:bg-[#60A5FA]/35 transition"
          >
            View Analytics
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#252B36]/65">{c.label}</p>
                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1746A2] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-[#252B36] mt-2">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-[#252B36]">Student Account Governance</h2>
          <p className="text-xs text-[#252B36]/70 mt-1 leading-relaxed">
            Search students by name, email, college, or course, filter by account status or year
            of study, and activate or deactivate access.
          </p>
          <Link
            to="/admin/students"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1746A2] hover:underline"
          >
            Go to Student Management <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-[#252B36]">Categories &amp; System Settings</h2>
          <p className="text-xs text-[#252B36]/70 mt-1 leading-relaxed">
            Manage supported academic categories, update administrator credentials, and inspect
            database and AI integration status.
          </p>
          <Link
            to="/admin/settings"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1746A2] hover:underline"
          >
            Open Admin Settings <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
