import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmittedMsg(res.data.message);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          'Unable to process request right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2E8F0] shadow-lg p-8">
        <Link to="/" className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-[#1746A2] flex items-center justify-center text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg text-[#252B36]">
            StudySync <span className="text-[#1746A2]">AI</span>
          </span>
        </Link>

        <h1 className="text-2xl font-bold text-[#252B36]">Reset your password</h1>
        <p className="text-sm text-[#252B36]/65 mt-1">
          Enter your registered email address to initiate secure password recovery.
        </p>

        {submittedMsg ? (
          <div className="mt-6 p-4 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{submittedMsg}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#252B36] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1746A2] text-white font-semibold text-sm hover:bg-[#123882] transition disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Request Password Reset'}
            </button>
          </form>
        )}

        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1746A2] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}

