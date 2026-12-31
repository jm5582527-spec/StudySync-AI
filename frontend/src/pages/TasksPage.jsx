import { useEffect, useState } from 'react';
import { CheckSquare, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';
import api from '../services/api';

const TASK_TYPES = ['Assignment', 'Homework', 'Revision', 'Project', 'Practice', 'Other'];
const FILTERS = [
  { key: 'all', label: 'All Tasks' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'high_priority', label: 'High Priority' },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [filterBy, setFilterBy] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    subject_id: '',
    title: '',
    description: '',
    task_type: 'Assignment',
    priority: 'medium',
    due_date: new Date().toISOString().slice(0, 10),
    estimated_minutes: 60,
  });

  const loadTasks = async (filter = filterBy) => {
    try {
      const [tRes, sRes] = await Promise.all([
        api.get(`/tasks/?filter_by=${filter}`),
        api.get('/subjects/'),
      ]);
      setTasks(tRes.data);
      setSubjects(sRes.data);
    } catch {
      setError('Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(filterBy);
  }, [filterBy]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tasks/', {
        ...form,
        subject_id: form.subject_id ? Number(form.subject_id) : null,
        estimated_minutes: Number(form.estimated_minutes),
      });
      setForm({ ...form, title: '', description: '' });
      await loadTasks(filterBy);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create task.');
    }
  };

  const handleToggle = async (task) => {
    try {
      await api.put(`/tasks/${task.id}`, {
        status: task.status === 'completed' ? 'pending' : 'completed',
      });
      await loadTasks(filterBy);
    } catch {
      setError('Could not update task.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      await loadTasks(filterBy);
    } catch {
      setError('Could not delete task.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Task &amp; Assignment Management</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Organize assignments, homework, projects, and revision deadlines.
        </p>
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
        <h2 className="text-base font-bold text-[#252B36]">Create Task</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Task Title"
            className="lg:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <select
            value={form.subject_id}
            onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="">General</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={form.task_type}
            onChange={(e) => setForm({ ...form, task_type: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            {TASK_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <input
            type="date"
            required
            value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="number"
            min="5"
            max="1440"
            value={form.estimated_minutes}
            onChange={(e) => setForm({ ...form, estimated_minutes: e.target.value })}
            placeholder="Est. minutes"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilterBy(f.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              filterBy === f.key
                ? 'bg-[#1746A2] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#252B36] hover:bg-[#EFF6FF]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm divide-y divide-[#E2E8F0]">
        {loading ? (
          <div className="p-8 text-center text-sm">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="p-10 text-center">
            <CheckSquare className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
            <p className="font-bold text-sm text-[#252B36]">No tasks in this view</p>
            <p className="text-xs text-[#252B36]/60 mt-1">
              Create an assignment or switch filters above.
            </p>
          </div>
        ) : (
          tasks.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-4">
              <button
                onClick={() => handleToggle(t)}
                className="flex items-start gap-3 text-left min-w-0"
              >
                {t.status === 'completed' ? (
                  <CheckCircle2 className="w-5 h-5 text-[#1746A2] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-[#60A5FA] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold ${
                      t.status === 'completed' ? 'line-through text-[#252B36]/50' : 'text-[#252B36]'
                    }`}
                  >
                    {t.title}
                  </p>
                  <p className="text-xs text-[#252B36]/65 mt-0.5">
                    {t.task_type} {t.subject_name ? `· ${t.subject_name}` : ''} · Due {t.due_date}{' '}
                    · {t.estimated_minutes}m
                    {t.is_overdue && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-semibold">
                        Overdue
                      </span>
                    )}
                  </p>
                  {t.description && (
                    <p className="text-xs text-[#252B36]/55 mt-1">{t.description}</p>
                  )}
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#1746A2] text-xs font-semibold capitalize">
                  {t.priority}
                </span>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

