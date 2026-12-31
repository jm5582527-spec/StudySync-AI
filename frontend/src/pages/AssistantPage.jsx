import { useEffect, useState, useRef } from 'react';
import { Bot, Send, Trash2, Sparkles, FileText } from 'lucide-react';
import api from '../services/api';

const SUGGESTED_PROMPTS = [
  'Help me organize my study schedule',
  'How should I prepare for my next exam?',
  'Analyze my performance and weak subjects',
  'Generate practice questions for my pending topic',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [notesContext, setNotesContext] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  const loadHistory = async () => {
    try {
      const res = await api.get('/assistant/history');
      setMessages(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const msg = (textToSend ?? input).trim();
    if (!msg || sending) return;
    setSending(true);
    setInput('');
    const tempUser = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: msg,
      source: 'user',
    };
    setMessages((prev) => [...prev, tempUser]);
    try {
      const res = await api.post('/assistant/chat', {
        message: msg,
        notes_context: notesContext.trim() || null,
      });
      setMessages((prev) => [...prev, res.data]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach the assistant right now. Please try again.',
          source: 'system',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await api.delete('/assistant/history');
    setMessages([]);
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#252B36]">AI Study Assistant</h1>
          <p className="text-sm text-[#252B36]/65">
            Ask academic questions, summarize notes, or get study strategies tailored to your data.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#1746A2] hover:bg-[#EFF6FF] inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" />
            {showNotes ? 'Hide Notes Box' : 'Summarize Notes'}
          </button>
          <button
            onClick={handleClear}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#252B36]/75 hover:bg-red-50 hover:text-red-600 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Clear Chat
          </button>
        </div>
      </div>

      {showNotes && (
        <div className="bg-white rounded-2xl p-4 border border-[#DBEAFE] shadow-sm">
          <label className="block text-xs font-semibold text-[#1746A2] mb-1.5">
            Paste Study Notes (optional — included with your next prompt)
          </label>
          <textarea
            rows={3}
            value={notesContext}
            onChange={(e) => setNotesContext(e.target.value)}
            placeholder="Paste lecture notes or textbook excerpts here, then ask 'Summarize my notes'..."
            className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
          />
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <p className="text-sm text-[#252B36]/60 text-center py-8">Loading conversation...</p>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1746A2] flex items-center justify-center mb-3">
                <Bot className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#252B36]">
                How can I help you study today?
              </h2>
              <p className="text-xs text-[#252B36]/65 mt-1 mb-5">
                Choose a suggested prompt or type your own academic question below.
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5 w-full">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    className="p-3 rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] hover:border-[#60A5FA] hover:bg-[#EFF6FF] text-left text-xs font-medium text-[#252B36] transition flex items-start gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#1746A2] shrink-0 mt-0.5" />
                    <span>{p}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1746A2] text-white'
                      : 'bg-[#F4F7FC] border border-[#E2E8F0] text-[#252B36]'
                  }`}
                >
                  {m.content}
                  {m.role === 'assistant' && m.source && (
                    <div className="mt-2 pt-1.5 border-t border-[#E2E8F0]/70 text-[10px] text-[#252B36]/55">
                      Source: {m.source === 'gemini' ? 'Gemini AI' : 'StudySync Smart Fallback'}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-2xl bg-[#EFF6FF] text-xs font-medium text-[#1746A2]">
                Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3.5 border-t border-[#E2E8F0] bg-[#F4F7FC] flex items-center gap-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your subjects, study plan, or concepts..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#1746A2] text-white font-semibold text-sm hover:bg-[#123882] transition disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}

