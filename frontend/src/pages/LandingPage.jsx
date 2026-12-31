import { Link } from 'react-router-dom';
import {
  GraduationCap,
  CalendarDays,
  BarChart3,
  Bot,
  BrainCircuit,
  Target,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Clock,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';

const features = [
  {
    icon: CalendarDays,
    title: 'Intelligent Study Planner',
    desc: 'Automatically builds conflict-free daily and weekly timetables prioritized by exam proximity, topic difficulty, and your availability.',
  },
  {
    icon: BrainCircuit,
    title: 'AI Performance Prediction',
    desc: 'Applies Ridge regression on your real historical exam scores to estimate future score ranges and highlight subjects needing focus.',
  },
  {
    icon: Bot,
    title: 'AI Study Assistant',
    desc: 'Ask academic questions, summarize notes, generate active-recall prompts, and organize your study strategy with Gemini + smart fallback.',
  },
  {
    icon: BarChart3,
    title: 'Academic Analytics',
    desc: 'Visualize subject averages, monthly score trends, and score distributions with clear, honest insights from your recorded results.',
  },
  {
    icon: Target,
    title: 'Smart Exam & Goal Prep',
    desc: 'Track exam countdowns, manage revision checklists, generate pre-exam study blocks, and monitor personal academic goals.',
  },
  {
    icon: BookOpen,
    title: 'Learning Gap Detector',
    desc: 'Identifies incomplete difficult chapters, missed study sessions, and underperforming subjects so nothing slips through the cracks.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Add Your Subjects & Syllabus',
    desc: 'Organize subjects by priority and break them into chapters and topics with difficulty and estimated duration.',
  },
  {
    num: '02',
    title: 'Generate Your Study Plan',
    desc: 'Set your daily study hours and upcoming exam dates. StudySync AI schedules balanced, non-overlapping sessions with breaks.',
  },
  {
    num: '03',
    title: 'Track, Analyze & Improve',
    desc: 'Log completed sessions, assignments, and exam scores to unlock real-time analytics, gap detection, and score estimates.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#252B36]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1746A2] flex items-center justify-center text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-[#252B36]">
              StudySync <span className="text-[#1746A2]">AI</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#252B36]/80">
            <a href="#features" className="hover:text-[#1746A2] transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#1746A2] transition">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-[#1746A2] transition">
              Benefits
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-semibold text-[#1746A2] hover:bg-[#EFF6FF] rounded-xl transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-sm font-semibold bg-[#1746A2] text-white rounded-xl hover:bg-[#123882] shadow-sm transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white to-[#F4F7FC] pt-14 pb-20 lg:pt-20 lg:pb-28 border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Academic Intelligence Platform
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#252B36] leading-[1.12]">
              Transform the Way You Study with{' '}
              <span className="text-[#1746A2]">AI</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#252B36]/75 leading-relaxed max-w-xl">
              StudySync AI unifies intelligent timetable generation, syllabus tracking, exam
              preparation, performance analytics, and personalized AI study guidance in one
              focused workspace built for students.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1746A2] text-white font-semibold text-sm shadow-md hover:bg-[#123882] transition"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-[#E2E8F0] text-[#252B36] font-semibold text-sm hover:bg-[#EFF6FF] hover:border-[#60A5FA] transition"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 pt-8 border-t border-[#E2E8F0] max-w-lg">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1746A2]">
                  Scheduling
                </p>
                <p className="text-sm font-medium text-[#252B36]/80 mt-1">
                  Conflict-free auto timetables
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1746A2]">
                  Analytics
                </p>
                <p className="text-sm font-medium text-[#252B36]/80 mt-1">
                  Real-data ML score estimates
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1746A2]">
                  Privacy
                </p>
                <p className="text-sm font-medium text-[#252B36]/80 mt-1">
                  Isolated student workspaces
                </p>
              </div>
            </div>
          </div>

          {/* Educational AI Illustration Card */}
          <div className="relative">
            <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#1746A2]">
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#252B36]">Smart Study Engine</p>
                    <p className="text-xs text-[#252B36]/60">Priority & Exam-Aware Planner</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#DBEAFE] text-[#1746A2] text-xs font-semibold">
                  Active
                </span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    time: '09:00 – 10:15',
                    title: 'Data Structures: Graph Algorithms',
                    tag: 'High Priority',
                  },
                  {
                    time: '10:15 – 10:25',
                    title: 'Recommended Focus Break',
                    tag: 'Rest',
                  },
                  {
                    time: '10:25 – 11:25',
                    title: 'Linear Algebra: Eigenvalues Revision',
                    tag: 'Exam in 5d',
                  },
                ].map((block, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F4F7FC] border border-[#E2E8F0]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1746A2]">{block.time}</p>
                      <p className="text-sm font-semibold text-[#252B36] mt-0.5">{block.title}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#1746A2] text-xs font-medium">
                      {block.tag}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 rounded-2xl bg-[#1746A2] text-white flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#DBEAFE]">AI Learning Insight</p>
                  <p className="text-sm font-semibold mt-0.5">
                    Prioritizes hard topics before approaching exams
                  </p>
                </div>
                <Sparkles className="w-6 h-6 text-[#60A5FA] shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-[#1746A2]">
            Platform Capabilities
          </p>
          <h2 className="text-3xl font-extrabold text-[#252B36] mt-2">
            Everything You Need for Academic Clarity
          </h2>
          <p className="text-[#252B36]/70 mt-3 text-sm sm:text-base">
            Every metric, chart, and recommendation is computed directly from your own study
            records—never hardcoded placeholders.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#60A5FA] transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#1746A2] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#252B36]">{f.title}</h3>
                <p className="text-sm text-[#252B36]/70 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-[#1746A2]">
              Workflow
            </p>
            <h2 className="text-3xl font-extrabold text-[#252B36] mt-2">How StudySync AI Works</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div
                key={s.num}
                className="p-6 rounded-2xl bg-[#F4F7FC] border border-[#E2E8F0] relative"
              >
                <span className="text-3xl font-extrabold text-[#60A5FA]/50">{s.num}</span>
                <h3 className="text-lg font-bold text-[#252B36] mt-3">{s.title}</h3>
                <p className="text-sm text-[#252B36]/75 mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl p-8 border border-[#E2E8F0] shadow-sm">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1746A2] mb-3">
              <Sparkles className="w-4 h-4" /> AI-Powered Learning Benefits
            </div>
            <h3 className="text-2xl font-bold text-[#252B36]">
              Study Smarter with Data-Driven Guidance
            </h3>
            <ul className="mt-6 space-y-3.5">
              {[
                'Automatic topic prioritization based on exam countdowns and difficulty',
                'Transparent Ridge regression score estimates when sufficient data exists',
                'Early detection of weak subjects and incomplete high-difficulty chapters',
                'Built-in AI assistant with reliable rule-based fallback even offline',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#252B36]/80">
                  <CheckCircle2 className="w-5 h-5 text-[#1746A2] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#1746A2] text-white rounded-3xl p-8 shadow-md">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DBEAFE] mb-3">
              <Clock className="w-4 h-4" /> Student Productivity Benefits
            </div>
            <h3 className="text-2xl font-bold">Stay Consistent Without Burnout</h3>
            <ul className="mt-6 space-y-3.5">
              {[
                'Never overbooks beyond your configured daily study hours',
                'Inserts structured study breaks between intensive sessions',
                'Unifies assignments, revision checklists, and study goals in one view',
                'Tracks daily, weekly, and monthly consistency from real completed sessions',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#EFF6FF]">
                  <ShieldCheck className="w-5 h-5 text-[#60A5FA] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1746A2] flex items-center justify-center text-white">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm text-[#252B36]">StudySync AI</span>
          </div>
          <p className="text-xs text-[#252B36]/60">
            © {new Date().getFullYear()} StudySync AI — Intelligent Study Scheduling & Learning Analytics.
          </p>
          <div className="flex items-center gap-5 text-xs font-medium text-[#1746A2]">
            <Link to="/login" className="hover:underline">
              Sign In
            </Link>
            <Link to="/register" className="hover:underline">
              Create Account
            </Link>
            <Link to="/admin/login" className="hover:underline text-[#252B36]/70">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

