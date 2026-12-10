
import {
  GitPullRequest,
  ShieldCheck,
  Sparkles,
  FileCode2,
  Activity,
} from "lucide-react";

function App() {
  return (
    <main className="aurora-background relative flex min-h-screen items-center justify-center overflow-hidden p-6">

      {/* Decorative background elements */}
      <div className="pointer-events-none absolute left-[8%] top-[12%] h-64 w-64 rounded-full bg-white/40 blur-3xl" />

      <div className="pointer-events-none absolute bottom-[10%] right-[8%] h-72 w-72 rounded-full bg-aurora-lavender/40 blur-3xl" />

      {/* Main glass container */}
      <section className="glass-panel relative z-10 w-full max-w-3xl animate-slide-up p-8 text-center sm:p-14">

        {/* Brand icon */}
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-[24px] border border-white/80 bg-white/60 shadow-floating">
          <Activity
            size={40}
            strokeWidth={2}
            className="text-aurora-primary"
          />
        </div>

        {/* Product label */}
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/40 px-4 py-2 text-xs font-semibold tracking-wider text-aurora-primary">
          <Sparkles size={14} />
          INTELLIGENT CODE REVIEW
        </div>

        {/* Product name */}
        <h1 className="text-5xl font-extrabold tracking-tight text-aurora-text sm:text-7xl">
          Diff<span className="text-aurora-primary">Pulse</span>
        </h1>

        <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-aurora-muted sm:text-lg">
          A smarter way to review code, identify risks,
          and generate meaningful changelogs.
        </p>

        <p className="mt-3 text-sm font-semibold text-aurora-text">
          AI assists. Humans decide.
        </p>

        {/* Feature cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="glass-panel p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white/60">
            <GitPullRequest
              className="mx-auto mb-3 text-aurora-primary"
              size={26}
            />
            <h2 className="text-sm font-bold">
              PR Analysis
            </h2>
            <p className="mt-2 text-xs text-aurora-muted">
              Understand code changes
            </p>
          </div>

          <div className="glass-panel p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white/60">
            <ShieldCheck
              className="mx-auto mb-3 text-aurora-primary"
              size={26}
            />
            <h2 className="text-sm font-bold">
              Risk Detection
            </h2>
            <p className="mt-2 text-xs text-aurora-muted">
              Identify potential issues
            </p>
          </div>

          <div className="glass-panel p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white/60">
            <FileCode2
              className="mx-auto mb-3 text-aurora-primary"
              size={26}
            />
            <h2 className="text-sm font-bold">
              Changelogs
            </h2>
            <p className="mt-2 text-xs text-aurora-muted">
              Document every change
            </p>
          </div>

        </div>

        {/* Development status */}
        <div className="mt-10 inline-flex items-center gap-2 text-xs font-medium text-aurora-muted">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Frontend initialized successfully
        </div>

      </section>
    </main>
  );
}

export default App;
