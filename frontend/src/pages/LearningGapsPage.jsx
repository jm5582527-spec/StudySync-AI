import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, CalendarX, Target, Sparkles } from 'lucide-react';
import api from '../services/api';

export default function LearningGapsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/learning-gaps')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Analyzing learning gaps...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">AI Learning Gap Detector</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Identifies incomplete difficult topics, weak exam subjects, and missed sessions from your records.
        </p>
      </div>

      {/* Recommendations */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-3">
        <h2 className="text-base font-bold text-[#252B36] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#1746A2]" /> Practical Recommendations
        </h2>
        <div className="grid md:grid-cols-2 gap-3">
          {(data?.recommendations || []).map((rec, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-xs text-[#1746A2] font-medium">
              {rec}
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
          <h3 className="text-base font-bold text-[#252B36] flex items-center gap-2 mb-4">
            <BookOpen className="w-4 h-4 text-[#1746A2]" /> Topics Needing Revision
          </h3>
          {data?.revision_needed_topics?.length === 0 ? (
            <p className="text-xs text-[#252B36]/60">No incomplete medium/hard topics found.</p>
          ) : (
            <div className="space-y-2.5">
              {data.revision_needed_topics.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] flex justify-between items-center">
                  <div>
                    <p className="text-sm font-semibold text-[#252B36]">{t.title}</p>
                    <p className="text-xs text-[#252B36]/60">
                      {t.subject_name} · {t.chapter}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#DBEAFE] text-[#1746A2] text-xs font-semibold capitalize">
                    {t.difficulty}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
            <h3 className="text-base font-bold text-[#252B36] flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-[#1746A2]" /> Subjects Requiring Attention (&lt;65%)
            </h3>
            {data?.weak_subjects?.length === 0 ? (
              <p className="text-xs text-[#252B36]/60">No subjects below 65% average.</p>
            ) : (
              <div className="space-y-2">
                {data.weak_subjects.map((w) => (
                  <div key={w.subject} className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] flex justify-between text-sm font-semibold">
                    <span>{w.subject}</span>
                    <span className="text-[#1746A2]">{w.average}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
            <h3 className="text-base font-bold text-[#252B36] flex items-center gap-2 mb-4">
              <CalendarX className="w-4 h-4 text-[#1746A2]" /> Missed Sessions &amp; Incomplete Goals
            </h3>
            {data?.missed_sessions?.length === 0 && data?.incomplete_goals?.length === 0 ? (
              <p className="text-xs text-[#252B36]/60">No missed sessions or overdue goals.</p>
            ) : (
              <div className="space-y-2">
                {data.missed_sessions.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-[#F4F7FC] text-xs">
                    Missed: <span className="font-semibold">{m.title}</span> ({m.date})
                  </div>
                ))}
                {data.incomplete_goals.map((g) => (
                  <div key={g.id} className="p-2.5 rounded-xl bg-[#EFF6FF] text-xs flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold text-[#1746A2]">
                      <Target className="w-3.5 h-3.5" /> {g.title}
                    </span>
                    <span>{g.progress}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

