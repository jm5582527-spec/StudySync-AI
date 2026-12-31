import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';

export default function ProgressPage() {
  const [dash, setDash] = useState(null);
  const [prod, setProd] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/analytics/dashboard'), api.get('/analytics/productivity')])
      .then(([d, p]) => {
        setDash(d.data);
        setProd(p.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading progress...</div>;
  }

  const cards = dash?.cards || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Study Progress Tracker</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Daily, weekly, and monthly learning activity calculated from your completed sessions and topics.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <p className="text-xs font-semibold text-[#252B36]/60">Completed Topics</p>
          <p className="text-2xl font-extrabold text-[#1746A2] mt-1">
            {cards.completed_topics} / {cards.total_topics}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <p className="text-xs font-semibold text-[#252B36]/60">Overall Completion</p>
          <p className="text-2xl font-extrabold text-[#1746A2] mt-1">{cards.overall_progress}%</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <p className="text-xs font-semibold text-[#252B36]/60">Completed Sessions</p>
          <p className="text-2xl font-extrabold text-[#252B36] mt-1">{cards.total_study_sessions}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <p className="text-xs font-semibold text-[#252B36]/60">Total Study Hours</p>
          <p className="text-2xl font-extrabold text-[#252B36] mt-1">{cards.study_hours} hrs</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-[#252B36] mb-4">Weekly Study Hours</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dash?.weekly_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis unit="h" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="completed_hours"
                  name="Completed Hours"
                  stroke="#1746A2"
                  fill="#DBEAFE"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-[#252B36] mb-4">4-Week Consistency Pattern</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={prod?.monthly_pattern || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis unit="h" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Weekly Hours"
                  stroke="#60A5FA"
                  fill="#EFF6FF"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
        <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-[#1746A2]" /> Subject Completion Breakdown
        </h2>
        {dash?.subject_progress?.length === 0 ? (
          <p className="text-xs text-[#252B36]/60">No subjects added yet.</p>
        ) : (
          <div className="space-y-4">
            {dash.subject_progress.map((sub) => (
              <div key={sub.id}>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>{sub.name}</span>
                  <span className="text-[#1746A2]">
                    {sub.completed}/{sub.total} topics ({sub.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFF6FF] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${sub.percentage}%`, backgroundColor: sub.color || '#1746A2' }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

