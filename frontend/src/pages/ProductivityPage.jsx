import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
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

export default function ProductivityPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/productivity')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Analyzing productivity...</div>;
  }

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">AI Productivity Analyzer</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Evaluates session completion, task follow-through, and time allocation across your subjects.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Session Completion', value: `${m.session_completion_rate}%` },
          { label: 'Task Completion', value: `${m.task_completion_rate}%` },
          { label: 'Completed Sessions', value: m.completed_sessions },
          { label: 'Missed Sessions', value: m.missed_sessions },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
            <p className="text-xs font-semibold text-[#252B36]/60">{card.label}</p>
            <p className="text-2xl font-extrabold text-[#1746A2] mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-[#252B36] mb-4">Subject-wise Time Allocation (Hours)</h2>
          {data?.subject_allocation?.length === 0 ? (
            <p className="text-xs text-[#252B36]/60 py-10 text-center">
              No subjects or completed sessions recorded yet.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subject_allocation}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis unit="h" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="hours" name="Completed Hours" fill="#1746A2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-3">
          <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#1746A2]" /> Routine &amp; Scheduling Insights
          </h2>
          {(data?.insights || []).map((ins, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-xs text-[#1746A2]">
              {ins}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

