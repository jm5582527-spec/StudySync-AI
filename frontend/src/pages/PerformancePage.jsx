import { useEffect, useState } from 'react';
import { BarChart3, Plus, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';

export default function PerformancePage() {
  const [analytics, setAnalytics] = useState(null);
  const [results, setResults] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    subject_name: '',
    exam_name: '',
    marks_obtained: '',
    max_marks: '100',
    exam_date: new Date().toISOString().slice(0, 10),
  });

  const loadData = async () => {
    try {
      const [aRes, rRes, sRes] = await Promise.all([
        api.get('/performance/analytics'),
        api.get('/performance/results'),
        api.get('/subjects/'),
      ]);
      setAnalytics(aRes.data);
      setResults(rRes.data);
      setSubjects(sRes.data);
    } catch {
      setError('Failed to load performance analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddResult = async (e) => {
    e.preventDefault();
    setError('');
    const obtained = Number(form.marks_obtained);
    const maxMarks = Number(form.max_marks);
    if (Number.isNaN(obtained) || Number.isNaN(maxMarks) || maxMarks <= 0) {
      setError('Maximum marks must be greater than 0.');
      return;
    }
    if (obtained < 0 || obtained > maxMarks) {
      setError('Marks obtained must be between 0 and maximum marks.');
      return;
    }
    const matchedSub = subjects.find(
      (s) => s.name.trim().toLowerCase() === form.subject_name.trim().toLowerCase()
    );
    try {
      await api.post('/performance/results', {
        ...form,
        subject_id: matchedSub ? matchedSub.id : null,
        subject_name: form.subject_name.trim(),
        exam_name: form.exam_name.trim(),
        marks_obtained: obtained,
        max_marks: maxMarks,
      });
      setForm({
        ...form,
        exam_name: '',
        marks_obtained: '',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not record exam result.');
    }
  };

  const handleDeleteResult = async (id) => {
    try {
      await api.delete(`/performance/results/${id}`);
      await loadData();
    } catch {
      setError('Could not delete record.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Academic Performance Analytics</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Record your examination marks to analyze subject averages, trends, strengths, and areas for improvement.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Record Score Form */}
      <form
        onSubmit={handleAddResult}
        className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#252B36]">Record Examination Score</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            list="subject-suggestions"
            required
            value={form.subject_name}
            onChange={(e) => setForm({ ...form, subject_name: e.target.value })}
            placeholder="Subject Name"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <datalist id="subject-suggestions">
            {subjects.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
          <input
            required
            value={form.exam_name}
            onChange={(e) => setForm({ ...form, exam_name: e.target.value })}
            placeholder="Exam Name (e.g. Quiz 1)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            required
            value={form.marks_obtained}
            onChange={(e) => setForm({ ...form, marks_obtained: e.target.value })}
            placeholder="Marks Obtained"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="number"
            step="0.1"
            min="1"
            required
            value={form.max_marks}
            onChange={(e) => setForm({ ...form, max_marks: e.target.value })}
            placeholder="Max Marks"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="date"
            required
            value={form.exam_date}
            onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Save Result
        </button>
      </form>

      {loading ? (
        <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading analytics...</div>
      ) : !analytics?.has_data ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center">
          <BarChart3 className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
          <p className="font-bold text-base text-[#252B36]">No performance records yet</p>
          <p className="text-xs text-[#252B36]/60 mt-1">
            Add your real exam marks above to view subject averages and trend charts.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Overall Average', value: `${analytics.overall_average}%` },
              { label: 'Highest Score', value: `${analytics.highest_score}%` },
              { label: 'Lowest Score', value: `${analytics.lowest_score}%` },
              {
                label: 'Trend',
                value: `${analytics.trend_direction.replace('_', ' ')} (${analytics.trend_delta >= 0 ? '+' : ''}${analytics.trend_delta}%)`,
              },
            ].map((m) => (
              <div key={m.label} className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
                <p className="text-xs font-semibold text-[#252B36]/60">{m.label}</p>
                <p className="text-xl font-extrabold text-[#1746A2] mt-1 capitalize">{m.value}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
              <h3 className="text-base font-bold text-[#252B36] mb-4">Subject Averages (%)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.subject_averages}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="average" fill="#1746A2" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
              <h3 className="text-base font-bold text-[#252B36] mb-4">Monthly Performance Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthly_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="average"
                      stroke="#1746A2"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#60A5FA' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Insights & Historical Table */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-3">
              <h3 className="text-base font-bold text-[#252B36]">Improvement Insights</h3>
              {analytics.suggestions.map((s, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-xs text-[#252B36]">
                  {s}
                </div>
              ))}
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm overflow-x-auto">
              <h3 className="text-base font-bold text-[#252B36] mb-4">Historical Exam Records</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#252B36]/60">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Subject</th>
                    <th className="py-2 pr-3">Examination</th>
                    <th className="py-2 pr-3">Marks</th>
                    <th className="py-2 pr-3">%</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3">{r.exam_date}</td>
                      <td className="py-2.5 pr-3 font-semibold">{r.subject_name}</td>
                      <td className="py-2.5 pr-3">{r.exam_name}</td>
                      <td className="py-2.5 pr-3">
                        {r.marks_obtained} / {r.max_marks}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-[#1746A2]">{r.percentage}%</td>
                      <td className="py-2.5">
                        <button
                          onClick={() => handleDeleteResult(r.id)}
                          className="p-1 rounded hover:bg-red-50 text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

