import { useEffect, useState } from 'react';
import { Shield, Users, BookOpen, CalendarDays, Trash2, Plus } from 'lucide-react';
import api from '../services/api';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async () => {
    try {
      const [stRes, stuRes, catRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/students'),
        api.get('/admin/categories'),
      ]);
      setStats(stRes.data);
      setStudents(stuRes.data);
      setCategories(catRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load administrator console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleStatus = async (student) => {
    await api.patch(`/admin/students/${student.id}/status`, { is_active: !student.is_active });
    await loadAll();
  };

  const handleDeleteStudent = async (id) => {
    await api.delete(`/admin/students/${id}`);
    await loadAll();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/categories', catForm);
      setCatForm({ name: '', description: '' });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not add category.');
    }
  };

  const handleDeleteCategory = async (id) => {
    await api.delete(`/admin/categories/${id}`);
    await loadAll();
  };

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading admin console...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#1746A2] text-white flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#252B36]">Administrator Dashboard</h1>
          <p className="text-sm text-[#252B36]/65">
            Platform usage metrics, student account management, and academic categories.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Students', value: stats?.total_students ?? 0, icon: Users },
          { label: 'Active Students', value: stats?.active_students ?? 0, icon: Users },
          { label: 'Total Subjects', value: stats?.total_subjects ?? 0, icon: BookOpen },
          { label: 'Study Sessions', value: stats?.total_study_sessions ?? 0, icon: CalendarDays },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#252B36]/60">{c.label}</p>
                <Icon className="w-4 h-4 text-[#1746A2]" />
              </div>
              <p className="text-2xl font-extrabold text-[#252B36] mt-2">{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-[#252B36] mb-4">Registered Students</h2>
        {students.length === 0 ? (
          <p className="text-xs text-[#252B36]/60 py-6 text-center">No students registered yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#252B36]/60">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">College</th>
                <th className="py-2 pr-3">Course</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-3 font-semibold">{s.full_name}</td>
                  <td className="py-2.5 pr-3">{s.email}</td>
                  <td className="py-2.5 pr-3">{s.college_name || '—'}</td>
                  <td className="py-2.5 pr-3">{s.course || '—'}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        s.is_active
                          ? 'bg-[#EFF6FF] text-[#1746A2]'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2.5 flex items-center gap-2">
                    <button
                      onClick={() => handleToggleStatus(s)}
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] hover:bg-[#EFF6FF] text-[#1746A2] font-semibold"
                    >
                      {s.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeleteStudent(s.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Academic Categories */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#252B36]">Supported Academic Categories</h2>
        <form onSubmit={handleCreateCategory} className="grid sm:grid-cols-3 gap-3">
          <input
            required
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            placeholder="Category Name"
            className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            placeholder="Description"
            className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </form>
        <div className="divide-y divide-[#E2E8F0]">
          {categories.map((cat) => (
            <div key={cat.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-[#252B36]">{cat.name}</p>
                <p className="text-[#252B36]/60">{cat.description}</p>
              </div>
              <button
                onClick={() => handleDeleteCategory(cat.id)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

