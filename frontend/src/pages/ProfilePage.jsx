import { useState } from 'react';
import { User as UserIcon, Save } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    college_name: user?.college_name || '',
    department: user?.department || '',
    course: user?.course || '',
    year_of_study: user?.year_of_study || '',
    daily_study_hours: user?.daily_study_hours ?? 4,
  });
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaved('');
    setError('');
    try {
      const res = await api.put('/users/profile', {
        ...form,
        daily_study_hours: Number(form.daily_study_hours),
      });
      updateUser(res.data);
      setSaved('Profile and study availability updated successfully.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update profile.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Profile &amp; Study Availability</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Configure your academic details and daily available study hours used by the planner.
        </p>
      </div>

      {saved && (
        <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-semibold">
          {saved}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="w-12 h-12 rounded-full bg-[#DBEAFE] text-[#1746A2] flex items-center justify-center">
            <UserIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="font-bold text-sm text-[#252B36]">{user?.email}</p>
            <p className="text-xs text-[#252B36]/60 capitalize">Role: {user?.role}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">College / University</label>
            <input
              value={form.college_name}
              onChange={(e) => setForm({ ...form, college_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Department</label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Course</label>
            <input
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Year of Study</label>
            <input
              value={form.year_of_study}
              onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Daily Available Study Hours</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="16"
              value={form.daily_study_hours}
              onChange={(e) => setForm({ ...form, daily_study_hours: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </form>
    </div>
  );
}

