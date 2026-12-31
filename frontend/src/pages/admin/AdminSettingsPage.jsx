import { useEffect, useState } from 'react';
import { Settings, Plus, Trash2, Save, KeyRound, Server } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettingsPage() {
  const { updateUser } = useAuth();
  const [platform, setPlatform] = useState(null);
  const [categories, setCategories] = useState([]);
  const [profileForm, setProfileForm] = useState({ full_name: '', department: '' });
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [setRes, catRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/categories'),
      ]);
      setPlatform(setRes.data.platform);
      setProfileForm({
        full_name: setRes.data.admin.full_name || '',
        department: setRes.data.admin.department || '',
      });
      setCategories(catRes.data);
    } catch {
      setError('Failed to load admin settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.put('/admin/settings/profile', profileForm);
      updateUser(res.data);
      setMessage('Administrator profile updated.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update profile.');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (pwForm.new_password !== pwForm.confirm_password) {
      setError('New passwords do not match.');
      return;
    }
    try {
      const res = await api.put('/admin/settings/password', pwForm);
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not change password.');
    }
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
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Admin Settings &amp; Categories</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Manage administrator credentials, supported academic categories, and platform status.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-semibold">
          {message}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Profile */}
        <form
          onSubmit={handleProfileSave}
          className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#1746A2]" /> Administrator Profile
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              required
              value={profileForm.full_name}
              onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Department</label>
            <input
              value={profileForm.department}
              onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1746A2] text-white text-xs font-semibold hover:bg-[#123882] inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> Save Profile
          </button>
        </form>

        {/* Password */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1746A2]" /> Change Password
          </h2>
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="password"
            required
            placeholder="New Password (min 8 chars)"
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="password"
            required
            placeholder="Confirm New Password"
            value={pwForm.confirm_password}
            onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1746A2] text-white text-xs font-semibold hover:bg-[#123882]"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Platform Status */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
        <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2 mb-4">
          <Server className="w-4 h-4 text-[#1746A2]" /> Platform Configuration
        </h2>
        <div className="grid sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0]">
            <p className="text-[#252B36]/60">Environment</p>
            <p className="font-bold text-[#252B36] mt-0.5 capitalize">{platform?.environment}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0]">
            <p className="text-[#252B36]/60">Database</p>
            <p className="font-bold text-[#1746A2] mt-0.5">{platform?.database_backend}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0]">
            <p className="text-[#252B36]/60">Gemini API</p>
            <p className="font-bold text-[#252B36] mt-0.5">
              {platform?.gemini_configured ? 'Configured' : 'Rule-Based Fallback'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0]">
            <p className="text-[#252B36]/60">AI Model</p>
            <p className="font-bold text-[#252B36] mt-0.5">{platform?.gemini_model}</p>
          </div>
        </div>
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
