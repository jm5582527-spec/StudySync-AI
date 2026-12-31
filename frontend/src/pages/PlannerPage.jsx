import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  Plus,
  CheckCircle2,
  Trash2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';

export default function PlannerPage() {
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [viewMode, setViewMode] = useState('weekly'); // daily, weekly, calendar
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [autoConfig, setAutoConfig] = useState({
    start_date: new Date().toISOString().slice(0, 10),
    days: 7,
    daily_hours: 4,
    preferred_start_time: '09:00',
    include_breaks: true,
  });

  const [manualForm, setManualForm] = useState({
    subject_id: '',
    title: '',
    session_type: 'study',
    session_date: new Date().toISOString().slice(0, 10),
    start_time: '16:00',
    end_time: '17:00',
    notes: '',
  });

  const loadData = async () => {
    try {
      const [sessRes, subRes] = await Promise.all([
        api.get('/planner/sessions'),
        api.get('/subjects/'),
      ]);
      setSessions(sessRes.data);
      setSubjects(subRes.data);
    } catch {
      setError('Failed to load study planner.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAutoGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setGenerating(true);
    try {
      const res = await api.post('/planner/auto-generate', {
        ...autoConfig,
        days: Number(autoConfig.days),
        daily_hours: Number(autoConfig.daily_hours),
      });
      setMessage(`Generated ${res.data.length} intelligent study session(s) with conflict checks.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not generate schedule.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/planner/sessions', {
        ...manualForm,
        subject_id: manualForm.subject_id ? Number(manualForm.subject_id) : null,
      });
      setManualForm({ ...manualForm, title: '', notes: '' });
      setMessage('Study session added.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to add session.');
    }
  };

  const handleStatusChange = async (session, newStatus) => {
    try {
      await api.put(`/planner/sessions/${session.id}`, { status: newStatus });
      await loadData();
    } catch {
      setError('Could not update session status.');
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await api.delete(`/planner/sessions/${id}`);
      await loadData();
    } catch {
      setError('Could not delete session.');
    }
  };

  const displayedSessions =
    viewMode === 'daily'
      ? sessions.filter((s) => s.session_date === selectedDate)
      : sessions;

  // Group by date for weekly/calendar view
  const groupedByDate = displayedSessions.reduce((acc, s) => {
    acc[s.session_date] = acc[s.session_date] || [];
    acc[s.session_date].push(s);
    return acc;
  }, {});

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading planner...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#252B36]">Intelligent Study Planner</h1>
          <p className="text-sm text-[#252B36]/65 mt-1">
            Auto-generate conflict-free study timetables prioritized by exams, difficulty, and availability.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-white border border-[#E2E8F0] p-1">
          {['daily', 'weekly', 'calendar'].map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                viewMode === m ? 'bg-[#1746A2] text-white' : 'text-[#252B36]/70 hover:text-[#1746A2]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {message && (
        <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-semibold">
          {message}
        </div>
      )}

      {/* Auto-Generate + Manual Add */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAutoGenerate}
          className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#1746A2]" />
            <h2 className="text-base font-bold text-[#252B36]">AI Auto-Schedule Generator</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Start Date</label>
              <input
                type="date"
                value={autoConfig.start_date}
                onChange={(e) => setAutoConfig({ ...autoConfig, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Days to Plan</label>
              <input
                type="number"
                min="1"
                max="30"
                value={autoConfig.days}
                onChange={(e) => setAutoConfig({ ...autoConfig, days: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Daily Study Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                value={autoConfig.daily_hours}
                onChange={(e) => setAutoConfig({ ...autoConfig, daily_hours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Start Time</label>
              <input
                type="time"
                value={autoConfig.preferred_start_time}
                onChange={(e) =>
                  setAutoConfig({ ...autoConfig, preferred_start_time: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#252B36]">
            <input
              type="checkbox"
              checked={autoConfig.include_breaks}
              onChange={(e) => setAutoConfig({ ...autoConfig, include_breaks: e.target.checked })}
              className="rounded border-[#E2E8F0]"
            />
            Include 10-minute focus breaks between sessions
          </label>
          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition disabled:opacity-60"
          >
            {generating ? 'Generating Timetable...' : 'Generate Intelligent Timetable'}
          </button>
        </form>

        <form
          onSubmit={handleCreateManual}
          className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#1746A2]" />
            <h2 className="text-base font-bold text-[#252B36]">Add Manual Study Session</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              value={manualForm.title}
              onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
              placeholder="Session Title"
              className="col-span-2 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <select
              value={manualForm.subject_id}
              onChange={(e) => setManualForm({ ...manualForm, subject_id: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm bg-white"
            >
              <option value="">General / No Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={manualForm.session_type}
              onChange={(e) => setManualForm({ ...manualForm, session_type: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm bg-white"
            >
              <option value="study">Study</option>
              <option value="revision">Revision</option>
              <option value="practice">Practice</option>
            </select>
            <input
              type="date"
              required
              value={manualForm.session_date}
              onChange={(e) => setManualForm({ ...manualForm, session_date: e.target.value })}
              className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
              <input
                type="time"
                required
                value={manualForm.start_time}
                onChange={(e) => setManualForm({ ...manualForm, start_time: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
              <span className="text-xs">to</span>
              <input
                type="time"
                required
                value={manualForm.end_time}
                onChange={(e) => setManualForm({ ...manualForm, end_time: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-sm font-semibold hover:bg-[#DBEAFE] transition"
          >
            Add Session
          </button>
        </form>
      </div>

      {/* Daily Filter Bar */}
      {viewMode === 'daily' && (
        <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex items-center gap-3">
          <label className="text-xs font-semibold text-[#252B36]">Select Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
      )}

      {/* Sessions Timeline */}
      {Object.keys(groupedByDate).length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center">
          <CalendarDays className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[#252B36]">No study sessions scheduled</h3>
          <p className="text-xs text-[#252B36]/65 mt-1">
            Use the AI Auto-Schedule Generator or add a manual session above.
          </p>
        </div>
      ) : (
        <div className={viewMode === 'calendar' ? 'grid md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}>
          {Object.entries(groupedByDate).map(([dateStr, daySessions]) => (
            <div
              key={dateStr}
              className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                <span className="font-bold text-sm text-[#1746A2]">{dateStr}</span>
                <span className="text-xs text-[#252B36]/60">
                  {daySessions.length} block(s)
                </span>
              </div>
              <div className="space-y-2.5">
                {daySessions.map((s) => (
                  <div
                    key={s.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      s.session_type === 'break'
                        ? 'bg-[#EFF6FF]/60 border-[#DBEAFE]'
                        : 'bg-[#F4F7FC] border-[#E2E8F0]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#1746A2]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {s.start_time} – {s.end_time} ({s.duration_minutes}m)
                        </span>
                        {s.is_auto_generated && (
                          <span className="px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[10px]">AI</span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#252B36] mt-0.5 truncate">
                        {s.title}
                      </p>
                      {s.notes && (
                        <p className="text-[11px] text-[#252B36]/60 truncate">{s.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.status !== 'completed' ? (
                        <button
                          onClick={() => handleStatusChange(s, 'completed')}
                          className="p-1.5 rounded-lg bg-[#1746A2] text-white hover:bg-[#123882]"
                          title="Mark Completed"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[#1746A2] text-white text-[10px] font-bold">
                          Done
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteSession(s.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

