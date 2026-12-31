import { useEffect, useState } from 'react';
import { Target, Plus, Trash2, Award } from 'lucide-react';
import api from '../services/api';

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    subject_id: '',
    title: '',
    description: '',
    target_value: '100',
    current_value: '0',
    unit: '%',
    target_date: new Date().toISOString().slice(0, 10),
  });

  const loadData = async () => {
    try {
      const [gRes, sRes] = await Promise.all([api.get('/goals/'), api.get('/subjects/')]);
      setGoals(gRes.data);
      setSubjects(sRes.data);
    } catch {
      setError('Failed to load goals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/goals/', {
        ...form,
        subject_id: form.subject_id ? Number(form.subject_id) : null,
        target_value: Number(form.target_value),
        current_value: Number(form.current_value),
      });
      setForm({ ...form, title: '', description: '', current_value: '0' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create goal.');
    }
  };

  const handleIncrement = async (goal, delta) => {
    const nextVal = Math.min(goal.target_value, Math.max(0, goal.current_value + delta));
    await api.put(`/goals/${goal.id}`, { current_value: nextVal });
    await loadData();
  };

  const handleDelete = async (id) => {
    await api.delete(`/goals/${id}`);
    await loadData();
  };

  const completedCount = goals.filter((g) => g.is_completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#252B36]">Study Goals &amp; Motivation</h1>
          <p className="text-sm text-[#252B36]/65 mt-1">
            Set measurable academic milestones and track your progress.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-bold flex items-center gap-2">
          <Award className="w-4 h-4" />
          {completedCount} Milestone(s) Achieved
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#252B36]">Create Academic Goal</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Goal Title (e.g. Finish Calculus Ch 1-3)"
            className="lg:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <select
            value={form.subject_id}
            onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="">General Goal</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={form.target_value}
            onChange={(e) => setForm({ ...form, target_value: e.target.value })}
            placeholder="Target (e.g. 100)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="date"
            required
            value={form.target_date}
            onChange={(e) => setForm({ ...form, target_date: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Goal
        </button>
      </form>

      {loading ? (
        <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading goals...</div>
      ) : goals.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center">
          <Target className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
          <p className="font-bold text-base text-[#252B36]">No study goals yet</p>
          <p className="text-xs text-[#252B36]/60 mt-1">
            Create your first academic milestone above.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {goals.map((g) => (
            <div
              key={g.id}
              className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-[#252B36]">{g.title}</h3>
                  <p className="text-xs text-[#252B36]/60">
                    {g.subject_name || 'General'} · Target: {g.target_date}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(g.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>
                    {g.current_value} / {g.target_value} {g.unit}
                  </span>
                  <span className="text-[#1746A2]">{g.progress_percentage}%</span>
                </div>
                <div className="w-full h-2.5 bg-[#EFF6FF] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1746A2] rounded-full transition-all"
                    style={{ width: `${g.progress_percentage}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                {g.is_completed ? (
                  <span className="text-xs font-bold text-[#1746A2]">
                    Milestone Achieved! Great consistency.
                  </span>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleIncrement(g, 10)}
                      className="px-3 py-1 rounded-lg bg-[#EFF6FF] text-[#1746A2] text-xs font-semibold hover:bg-[#DBEAFE]"
                    >
                      +10 {g.unit}
                    </button>
                    <button
                      onClick={() => handleIncrement(g, g.target_value)}
                      className="px-3 py-1 rounded-lg bg-[#1746A2] text-white text-xs font-semibold hover:bg-[#123882]"
                    >
                      Mark Complete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

