import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ListTodo,
  CalendarDays,
  TrendingUp,
  Sparkles,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/analytics/dashboard');
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-white rounded-2xl border border-[#E2E8F0]" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-[#E2E8F0]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const cards = data?.cards || {};
  const overviewCards = [
    {
      label: 'Total Subjects',
      value: cards.total_subjects ?? 0,
      icon: BookOpen,
      sub: 'Active courses',
    },
    {
      label: 'Completed Topics',
      value: `${cards.completed_topics ?? 0} / ${cards.total_topics ?? 0}`,
      icon: CheckCircle2,
      sub: 'Syllabus coverage',
    },
    {
      label: 'Pending Tasks',
      value: cards.pending_tasks ?? 0,
      icon: ListTodo,
      sub: 'Assignments & homework',
    },
    {
      label: 'Study Sessions',
      value: cards.total_study_sessions ?? 0,
      icon: CalendarDays,
      sub: 'Completed blocks',
    },
    {
      label: 'Study Time',
      value: `${cards.study_hours ?? 0} hrs`,
      icon: Clock,
      sub: 'Logged focus hours',
    },
    {
      label: 'Overall Progress',
      value: `${cards.overall_progress ?? 0}%`,
      icon: TrendingUp,
      sub: 'Topic completion rate',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="bg-gradient-to-r from-[#1746A2] to-[#2563EB] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#DBEAFE]">
            Student Academic Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            Hello, {user?.full_name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#EFF6FF]/90 mt-1">
            {user?.college_name ? `${user.college_name} · ` : ''}
            {user?.course || 'Stay focused on your goals and upcoming milestones.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/planner"
            className="px-4 py-2.5 rounded-xl bg-white text-[#1746A2] font-semibold text-xs sm:text-sm hover:bg-[#EFF6FF] transition"
          >
            Open Study Planner
          </Link>
          <Link
            to="/assistant"
            className="px-4 py-2.5 rounded-xl bg-[#60A5FA]/25 border border-[#DBEAFE]/40 text-white font-semibold text-xs sm:text-sm hover:bg-[#60A5FA]/35 transition"
          >
            Ask AI Assistant
          </Link>
        </div>
      </div>

      {/* 6 Academic Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {overviewCards.map((c) => {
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
              <p className="text-xs text-[#252B36]/55 mt-1">{c.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Weekly Activity + Today's Schedule */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#252B36]">Weekly Study Activity</h2>
              <p className="text-xs text-[#252B36]/60">Planned vs. completed hours (last 7 days)</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weekly_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#252B36' }} />
                <YAxis tick={{ fontSize: 12, fill: '#252B36' }} unit="h" />
                <Tooltip />
                <Bar dataKey="planned_hours" name="Planned (hrs)" fill="#DBEAFE" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed_hours" name="Completed (hrs)" fill="#1746A2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36]">Today&apos;s Schedule</h2>
            <Link to="/planner" className="text-xs font-semibold text-[#1746A2] hover:underline">
              View All
            </Link>
          </div>
          {data?.todays_schedule?.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <CalendarDays className="w-8 h-8 text-[#60A5FA] mb-2" />
              <p className="text-sm font-medium text-[#252B36]">No sessions today</p>
              <p className="text-xs text-[#252B36]/60 mt-1">
                Generate or add a session in Study Planner.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-64">
              {data.todays_schedule.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1746A2]">
                      {s.start_time} – {s.end_time}
                    </p>
                    <p className="text-sm font-semibold text-[#252B36] truncate">{s.title}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold capitalize ${
                      s.status === 'completed'
                        ? 'bg-[#1746A2] text-white'
                        : 'bg-[#DBEAFE] text-[#1746A2]'
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subject Performance + Subject Progress */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36]">Subject-wise Performance</h2>
            <Link to="/performance" className="text-xs font-semibold text-[#1746A2] hover:underline">
              Analytics
            </Link>
          </div>
          {data?.subject_performance?.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#252B36]/60">
              No exam marks recorded yet. Add results in Performance Analytics.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subject_performance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#252B36' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#252B36' }} />
                  <Tooltip />
                  <Bar dataKey="average" name="Average %" fill="#60A5FA" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36]">Learning Progress by Subject</h2>
            <Link to="/subjects" className="text-xs font-semibold text-[#1746A2] hover:underline">
              Manage
            </Link>
          </div>
          {data?.subject_progress?.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#252B36]/60">
              No subjects added yet. Start by creating your first subject.
            </div>
          ) : (
            <div className="space-y-4">
              {data.subject_progress.map((sub) => (
                <div key={sub.id}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[#252B36]">{sub.name}</span>
                    <span className="text-[#1746A2]">
                      {sub.completed}/{sub.total} topics ({sub.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#EFF6FF] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${sub.percentage}%`,
                        backgroundColor: sub.color || '#1746A2',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Assignments, Upcoming Exams, AI Recommendations */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36]">Upcoming Assignments</h2>
            <Link to="/tasks" className="text-xs font-semibold text-[#1746A2] hover:underline">
              Tasks
            </Link>
          </div>
          {data?.upcoming_assignments?.length === 0 ? (
            <p className="text-xs text-[#252B36]/60 py-6 text-center">No pending tasks.</p>
          ) : (
            <div className="space-y-2.5">
              {data.upcoming_assignments.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#252B36] truncate">{t.title}</p>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#DBEAFE] text-[#1746A2] capitalize">
                      {t.priority}
                    </span>
                  </div>
                  <p className="text-xs text-[#252B36]/65 mt-1">
                    {t.task_type} · Due {t.due_date}
                    {t.is_overdue ? ' (Overdue)' : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36]">Upcoming Examinations</h2>
            <Link to="/exams" className="text-xs font-semibold text-[#1746A2] hover:underline">
              Exam Prep
            </Link>
          </div>
          {data?.upcoming_exams?.length === 0 ? (
            <p className="text-xs text-[#252B36]/60 py-6 text-center">No upcoming exams scheduled.</p>
          ) : (
            <div className="space-y-2.5">
              {data.upcoming_exams.map((ex) => (
                <div
                  key={ex.id}
                  className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#252B36] truncate">{ex.exam_name}</p>
                    <p className="text-xs text-[#252B36]/65 mt-0.5">
                      {ex.subject_name} · {ex.exam_date}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#1746A2] text-white text-xs font-bold shrink-0">
                    {ex.days_remaining}d
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1746A2]" /> AI Recommendations
            </h2>
          </div>
          <div className="space-y-3">
            {(data?.ai_recommendations || []).map((rec, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE]">
                <p className="text-xs font-bold text-[#1746A2]">{rec.title}</p>
                <p className="text-xs text-[#252B36]/80 mt-1 leading-relaxed">{rec.message}</p>
              </div>
            ))}
          </div>
          <Link
            to="/learning-gaps"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1746A2] hover:underline"
          >
            Run Learning Gap Analysis <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

