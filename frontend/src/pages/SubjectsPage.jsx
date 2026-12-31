import { useEffect, useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Edit3,
  Layers,
} from 'lucide-react';
import api from '../services/api';

const BLUE_COLORS = ['#1746A2', '#2563EB', '#3B82F6', '#60A5FA', '#1E3A8A', '#0284C7'];

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    priority: 'medium',
    color: '#1746A2',
    description: '',
  });
  const [editingSubjectId, setEditingSubjectId] = useState(null);

  const [topicForm, setTopicForm] = useState({
    chapter_name: '',
    title: '',
    difficulty: 'medium',
    estimated_minutes: 45,
    target_date: '',
  });

  const loadData = async () => {
    try {
      const [subRes, topRes] = await Promise.all([api.get('/subjects/'), api.get('/topics/')]);
      setSubjects(subRes.data);
      setTopics(topRes.data);
      if (subRes.data.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(subRes.data[0].id);
      }
    } catch {
      setError('Failed to load subjects and topics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingSubjectId) {
        await api.put(`/subjects/${editingSubjectId}`, subjectForm);
        setEditingSubjectId(null);
      } else {
        const res = await api.post('/subjects/', subjectForm);
        setSelectedSubjectId(res.data.id);
      }
      setSubjectForm({ name: '', code: '', priority: 'medium', color: '#1746A2', description: '' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save subject.');
    }
  };

  const handleDeleteSubject = async (id) => {
    try {
      await api.delete(`/subjects/${id}`);
      if (selectedSubjectId === id) setSelectedSubjectId(null);
      await loadData();
    } catch {
      setError('Could not delete subject.');
    }
  };

  const handleAddTopic = async (e) => {
    e.preventDefault();
    if (!selectedSubjectId) return;
    setError('');
    try {
      await api.post('/topics/', {
        ...topicForm,
        subject_id: selectedSubjectId,
        estimated_minutes: Number(topicForm.estimated_minutes),
        target_date: topicForm.target_date || null,
      });
      setTopicForm({
        chapter_name: '',
        title: '',
        difficulty: 'medium',
        estimated_minutes: 45,
        target_date: '',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not add topic.');
    }
  };

  const handleToggleTopic = async (topic) => {
    try {
      await api.put(`/topics/${topic.id}`, { is_completed: !topic.is_completed });
      await loadData();
    } catch {
      setError('Could not update topic status.');
    }
  };

  const handleDeleteTopic = async (id) => {
    try {
      await api.delete(`/topics/${id}`);
      await loadData();
    } catch {
      setError('Could not delete topic.');
    }
  };

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);
  const filteredTopics = topics.filter((t) => t.subject_id === selectedSubjectId);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading subjects...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Subjects &amp; Topic Management</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Organize your courses, chapters, topic difficulty, and completion progress.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Add / Edit Subject Form */}
      <form
        onSubmit={handleSaveSubject}
        className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#252B36]">
          {editingSubjectId ? 'Edit Subject' : 'Add New Subject'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            required
            value={subjectForm.name}
            onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
            placeholder="Subject Name (e.g. Data Structures)"
            className="lg:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
          />
          <input
            value={subjectForm.code}
            onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
            placeholder="Code (e.g. CS201)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
          />
          <select
            value={subjectForm.priority}
            onChange={(e) => setSubjectForm({ ...subjectForm, priority: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <div className="flex items-center gap-2">
            {BLUE_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setSubjectForm({ ...subjectForm, color: c })}
                className={`w-6 h-6 rounded-full border-2 transition ${
                  subjectForm.color === c ? 'border-[#252B36] scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {editingSubjectId ? 'Update Subject' : 'Add Subject'}
          </button>
          {editingSubjectId && (
            <button
              type="button"
              onClick={() => {
                setEditingSubjectId(null);
                setSubjectForm({ name: '', code: '', priority: 'medium', color: '#1746A2', description: '' });
              }}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-medium hover:bg-[#EFF6FF]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Subject Cards */}
      {subjects.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center">
          <BookOpen className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
          <h3 className="font-bold text-base text-[#252B36]">No subjects added yet</h3>
          <p className="text-xs text-[#252B36]/65 mt-1">
            Add your first subject above to start organizing chapters and topics.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelectedSubjectId(s.id)}
              className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all shadow-sm ${
                selectedSubjectId === s.id
                  ? 'border-[#1746A2] ring-2 ring-[#DBEAFE]'
                  : 'border-[#E2E8F0] hover:border-[#60A5FA]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <div>
                    <h3 className="font-bold text-sm text-[#252B36]">{s.name}</h3>
                    <p className="text-xs text-[#252B36]/60">
                      {s.code || 'No code'} · <span className="capitalize">{s.priority}</span> priority
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      setEditingSubjectId(s.id);
                      setSubjectForm({
                        name: s.name,
                        code: s.code,
                        priority: s.priority,
                        color: s.color,
                        description: s.description,
                      });
                    }}
                    className="p-1.5 rounded-lg hover:bg-[#EFF6FF] text-[#1746A2]"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteSubject(s.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-[#F4F7FC] rounded-xl p-2.5">
                <div>
                  <p className="text-xs font-bold text-[#252B36]">{s.total_chapters}</p>
                  <p className="text-[10px] text-[#252B36]/60">Chapters</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1746A2]">{s.completed_topics}</p>
                  <p className="text-[10px] text-[#252B36]/60">Done</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#252B36]">{s.pending_topics}</p>
                  <p className="text-[10px] text-[#252B36]/60">Pending</p>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] font-semibold mb-1">
                  <span className="text-[#252B36]/65">Completion</span>
                  <span className="text-[#1746A2]">{s.completion_percentage}%</span>
                </div>
                <div className="w-full h-2 bg-[#EFF6FF] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${s.completion_percentage}%`, backgroundColor: s.color }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Topics Section for Selected Subject */}
      {activeSubject && (
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#1746A2]" />
              <h2 className="text-lg font-bold text-[#252B36]">
                Topics for {activeSubject.name}
              </h2>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1746A2]">
              {filteredTopics.length} topic(s)
            </span>
          </div>

          <form onSubmit={handleAddTopic} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              required
              value={topicForm.chapter_name}
              onChange={(e) => setTopicForm({ ...topicForm, chapter_name: e.target.value })}
              placeholder="Chapter (e.g. Ch 1: Trees)"
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <input
              required
              value={topicForm.title}
              onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })}
              placeholder="Topic Title"
              className="lg:col-span-2 px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <select
              value={topicForm.difficulty}
              onChange={(e) => setTopicForm({ ...topicForm, difficulty: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm bg-white"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <input
              type="number"
              min="10"
              max="480"
              value={topicForm.estimated_minutes}
              onChange={(e) => setTopicForm({ ...topicForm, estimated_minutes: e.target.value })}
              placeholder="Mins"
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition"
            >
              + Add Topic
            </button>
          </form>

          {filteredTopics.length === 0 ? (
            <p className="text-sm text-[#252B36]/60 py-6 text-center">
              No topics added for this subject yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {filteredTopics.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                  <button
                    onClick={() => handleToggleTopic(t)}
                    className="flex items-center gap-3 text-left min-w-0"
                  >
                    {t.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#1746A2] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#60A5FA] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          t.is_completed ? 'line-through text-[#252B36]/50' : 'text-[#252B36]'
                        }`}
                      >
                        {t.title}
                      </p>
                      <p className="text-xs text-[#252B36]/60">
                        {t.chapter_name} · {t.estimated_minutes} min ·{' '}
                        <span className="capitalize">{t.difficulty}</span>
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleDeleteTopic(t.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

