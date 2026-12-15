import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Home,
  SearchX,
} from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="aurora-background flex min-h-screen flex-col items-center justify-center px-4 py-12">

      {/* Brand */}
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aurora-primary text-white shadow-glass">
          <Activity size={28} />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-aurora-text">
            DiffPulse
          </h1>

          <p className="text-xs text-aurora-muted">
            Intelligent Code Review
          </p>
        </div>
      </div>

      {/* Error panel */}
      <section className="glass-panel w-full max-w-xl animate-slide-up p-8 text-center sm:p-12">

        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-aurora-primary/10 text-aurora-primary">
          <SearchX size={48} strokeWidth={1.5} />
        </div>

        <p className="bg-gradient-to-r from-aurora-primary to-purple-400 bg-clip-text text-8xl font-extrabold tracking-tight text-transparent sm:text-9xl">
          404
        </p>

        <h2 className="mt-5 text-3xl font-extrabold text-aurora-text">
          Page not found
        </h2>

        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-aurora-muted">
          The page you are looking for does not exist,
          may have been moved, or is no longer available.
        </p>

        {/* Navigation buttons */}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/50 px-6 py-3 font-semibold text-aurora-text transition hover:bg-white/80"
          >
            <ArrowLeft size={18} />
            Go back
          </button>

          <button
            type="button"
            onClick={() => navigate("/", { replace: true })}
            className="glass-button flex items-center justify-center gap-2"
          >
            <Home size={18} />
            Go to workspace
          </button>

        </div>

        <div className="mt-8 border-t border-white/70 pt-5">
          <p className="text-xs text-aurora-muted">
            Error code: 404 — Resource not found
          </p>
        </div>

      </section>

      <footer className="mt-8 text-center text-xs text-aurora-muted">
        DiffPulse — AI assists. Humans decide.
      </footer>

    </main>
  );
}