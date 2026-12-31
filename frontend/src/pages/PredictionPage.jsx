import { useEffect, useState } from 'react';
import { BrainCircuit, Info, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';

export default function PredictionPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/prediction/');
        setData(res.data);
      } catch {
        setError('Failed to load prediction model.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-2xl border border-[#E2E8F0]">Running prediction model...</div>;
  }

  if (error) {
    return <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#252B36]">AI Performance Prediction</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Statistical score estimation based on your historical exam results using Ridge regression.
        </p>
      </div>

      {!data?.sufficient_data ? (
        <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center max-w-2xl mx-auto">
          <BrainCircuit className="w-12 h-12 text-[#60A5FA] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#252B36]">Insufficient Historical Data</h2>
          <p className="text-sm text-[#252B36]/75 mt-2">{data?.message}</p>
          <p className="text-xs text-[#1746A2] bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-3 mt-4">
            {data?.disclaimer}
          </p>
        </div>
      ) : (
        <>
          <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-start gap-3 text-xs text-[#1746A2]">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{data.disclaimer}</p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
              <p className="text-xs font-semibold text-[#252B36]/60">Estimated Next Score</p>
              <p className="text-3xl font-extrabold text-[#1746A2] mt-1">{data.predicted_score}%</p>
              <p className="text-xs text-[#252B36]/60 mt-1">Statistical Estimate</p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
              <p className="text-xs font-semibold text-[#252B36]/60">Expected Range</p>
              <p className="text-2xl font-extrabold text-[#252B36] mt-1">
                {data.predicted_range.low}% – {data.predicted_range.high}%
              </p>
              <p className="text-xs text-[#252B36]/60 mt-1">Based on historical variance</p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
              <p className="text-xs font-semibold text-[#252B36]/60">Model Confidence</p>
              <p className="text-xl font-extrabold text-[#1746A2] mt-1">{data.confidence}</p>
              <p className="text-xs text-[#252B36]/60 mt-1">
                {data.current_records} records analyzed
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm">
            <h2 className="text-base font-bold text-[#252B36] mb-4">
              Historical Scores &amp; Estimated Trajectory
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.historical_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Actual Score %"
                    stroke="#1746A2"
                    strokeWidth={3}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Estimated Score %"
                    stroke="#60A5FA"
                    strokeDasharray="5 5"
                    strokeWidth={3}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-3">
              <h3 className="text-base font-bold text-[#252B36]">Observed Influencing Factors</h3>
              {data.influencing_factors.map((f, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] text-xs">
                  {f}
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm space-y-3">
              <h3 className="text-base font-bold text-[#252B36]">Suggested Improvement Actions</h3>
              {data.recommendations.map((r, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-xs text-[#1746A2]">
                  {r}
                </div>
              ))}
              {data.subjects_needing_attention?.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-[#252B36] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-[#1746A2]" /> Subjects Below 70% Average:
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {data.subjects_needing_attention.map((s) => (
                      <span
                        key={s.subject}
                        className="px-2.5 py-1 rounded-lg bg-[#DBEAFE] text-[#1746A2] text-xs font-semibold"
                      >
                        {s.subject}: {s.average}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

