import { useEffect, useState } from 'react';
import { Search, Users, Trash2, UserCheck, UserX } from 'lucide-react';
import api from '../../services/api';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      params.set('status_filter', statusFilter);
      if (yearFilter !== 'all') params.set('year', yearFilter);
      const res = await api.get(`/admin/students?${params.toString()}`);
      setStudents(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [statusFilter, yearFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadStudents();
  };

  const handleToggleStatus = async (student) => {
    try {
      await api.patch(`/admin/students/${student.id}/status`, {
        is_active: !student.is_active,
      });
      await loadStudents();
    } catch {
      setError('Could not update student status.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/students/${id}`);
      await loadStudents();
    } catch {
      setError('Could not delete student.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Student Account Management</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Search, filter, activate/deactivate, or remove student accounts.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm grid sm:grid-cols-4 gap-3"
      >
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#252B36]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, college, or course..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
        <div className="flex gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="all">All Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
            <option value="Postgraduate">Postgraduate</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1746A2] text-white text-xs font-semibold hover:bg-[#123882]"
          >
            Search
          </button>
        </div>
      </form>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#252B36]/60">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
            <p className="font-bold text-sm text-[#252B36]">No matching students found</p>
            <p className="text-xs text-[#252B36]/60 mt-1">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F4F7FC] text-[#252B36]/70">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">College / Course</th>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-[#EFF6FF]/40">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#252B36]">{s.full_name}</p>
                    <p className="text-[#252B36]/60">{s.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{s.college_name || '—'}</p>
                    <p className="text-[#252B36]/60">{s.course || s.department || '—'}</p>
                  </td>
                  <td className="py-3 px-4">{s.year_of_study || '—'}</td>
                  <td className="py-3 px-4 text-[#252B36]/75">
                    {s.subjects_count} subj · {s.sessions_count} sess · {s.tasks_count} tasks
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        s.is_active
                          ? 'bg-[#EFF6FF] text-[#1746A2]'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleStatus(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] hover:bg-[#EFF6FF] text-[#1746A2] font-semibold"
                      >
                        {s.is_active ? (
                          <>
                            <UserX className="w-3.5 h-3.5" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" /> Activate
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                        title="Delete student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
