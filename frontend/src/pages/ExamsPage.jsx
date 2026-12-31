import { useEffect, useState } from 'react';
import { GraduationCap, Plus, Trash2, CalendarPlus, CheckCircle2, Circle } from 'lucide-react';
import api from '../services/api';

export default function ExamsPage() {
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    subject_id: '',
    exam_name: '',
    exam_date: '',
    exam_time: '09:00',
    syllabus_topics: '',
    checklist_text: '',
  });

  const loadData = async () => {
    try {
      const [exRes, subRes] = await Promise.all([api.get('/examinations/'), api.get('/subjects/')]);
      setExams(exRes.data);
      setSubjects(subRes.data);
      if (subRes.data.length > 0 && !form.subject_id) {
        setForm((f) => ({ ...f, subject_id: String(subRes.data[0].id) }));
      }
    } catch {
      setError('Failed to load examinations.');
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
    setMessage('');
    const subId = Number(form.subject_id);
    if (!form.subject_id || !Number.isInteger(subId) || subId <= 0) {
      setError('Please select a valid subject (or create one in Subjects & Topics first).');
      return;
    }
    if (!form.exam_date) {
      setError('Please choose an examination date.');
      return;
    }
    const checklist = form.checklist_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => ({ item, done: false }));

    try {
      await api.post('/examinations/', {
        subject_id: subId,
        exam_name: form.exam_name.trim(),
        exam_date: form.exam_date,
        exam_time: form.exam_time || '09:00',
        syllabus_topics: form.syllabus_topics.trim(),
        checklist,
      });
      setForm({
        ...form,
        exam_name: '',
        exam_date: '',
        syllabus_topics: '',
        checklist_text: '',
      });
      setMessage('Examination saved successfully.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not add examination.');
    }
  };

  const handleToggleChecklist = async (exam, idx) => {
    const updated = exam.checklist.map((c, i) => (i === idx ? { ...c, done: !c.done } : c));
    const allDone = updated.length > 0 && updated.every((c) => c.done);
    const anyDone = updated.some((c) => c.done);
    const prepStatus = allDone ? 'ready' : anyDone ? 'in_progress' : 'not_started';
    try {
      await api.put(`/examinations/${exam.id}`, {
        checklist: updated,
        preparation_status: prepStatus,
      });
      await loadData();
    } catch {
      setError('Could not update checklist.');
    }
  };

  const handleGenerateRevision = async (examId) => {
    setError('');
    setMessage('');
    try {
      const res = await api.post(`/examinations/${examId}/generate-revision`);
      setMessage(
        `Scheduled ${res.data.length} revision session(s) in your Study Planner.`
      );
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not generate revision schedule.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/examinations/${id}`);
      await loadData();
    } catch {
      setError('Could not delete examination.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">Smart Exam Preparation</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Track exam countdowns, manage revision checklists, and auto-schedule pre-exam revision.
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

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#252B36]">Add Examination</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            required
            value={form.subject_id}
            onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white"
          >
            <option value="">Select Subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            required
            value={form.exam_name}
            onChange={(e) => setForm({ ...form, exam_name: e.target.value })}
            placeholder="Exam Name (e.g. Midterm)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="date"
            required
            value={form.exam_date}
            onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            type="time"
            value={form.exam_time}
            onChange={(e) => setForm({ ...form, exam_time: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            value={form.syllabus_topics}
            onChange={(e) => setForm({ ...form, syllabus_topics: e.target.value })}
            placeholder="Syllabus Topics (e.g. Ch 1-4)"
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
          <input
            value={form.checklist_text}
            onChange={(e) => setForm({ ...form, checklist_text: e.target.value })}
            placeholder="Revision Checklist (comma-separated)"
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#1746A2] text-white text-sm font-semibold hover:bg-[#123882] transition inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Examination
        </button>
      </form>

      {loading ? (
        <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Loading exams...</div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center">
          <GraduationCap className="w-10 h-10 text-[#60A5FA] mx-auto mb-3" />
          <p className="font-bold text-base text-[#252B36]">No examinations scheduled</p>
          <p className="text-xs text-[#252B36]/60 mt-1">
            Add your upcoming exams to enable countdowns and automatic revision scheduling.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {exams.map((ex) => (
            <div
              key={ex.id}
              className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1746A2]">
                    {ex.subject_name}
                  </span>
                  <h3 className="text-lg font-bold text-[#252B36] mt-2">{ex.exam_name}</h3>
                  <p className="text-xs text-[#252B36]/65">
                    {ex.exam_date} at {ex.exam_time}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1.5 rounded-xl bg-[#1746A2] text-white text-xs font-bold">
                    {ex.days_remaining >= 0 ? `${ex.days_remaining} days left` : 'Completed'}
                  </span>
                </div>
              </div>

              {ex.syllabus_topics && (
                <p className="text-xs text-[#252B36]/75 bg-[#F4F7FC] p-3 rounded-xl border border-[#E2E8F0]">
                  <span className="font-semibold">Syllabus:</span> {ex.syllabus_topics}
                </p>
              )}

              {ex.checklist?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#252B36]">Revision Checklist</p>
                  {ex.checklist.map((c, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleToggleChecklist(ex, idx)}
                      className="w-full flex items-center gap-2 text-left text-xs py-1"
                    >
                      {c.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1746A2] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      )}
                      <span className={c.done ? 'line-through text-[#252B36]/50' : ''}>
                        {c.item}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                <button
                  onClick={() => handleGenerateRevision(ex.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFF6FF] text-[#1746A2] text-xs font-semibold hover:bg-[#DBEAFE] transition"
                >
                  <CalendarPlus className="w-4 h-4" /> Generate Revision Plan
                </button>
                <button
                  onClick={() => handleDelete(ex.id)}
                  className="p-2 rounded-xl hover:bg-red-50 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

