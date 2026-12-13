
import { useState } from "react";
import type { FormEvent } from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  GitPullRequest,
  ShieldCheck,
  FileCode2,
  Sparkles,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { normalizeApiError } from "../api/ApiError";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string>
  >({});

  // ==========================================
  // Form Validation
  // ==========================================

  function validateForm(): boolean {
    const errors: Record<string, string> = {};

    if (!email.trim()) {
      errors.email = "Email is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errors.email = "Enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  // ==========================================
  // Login Handler
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      navigate("/", { replace: true });
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      if (
        apiError.getCode() === "UNAUTHENTICATED"
      ) {
        setError("Invalid email or password.");
      } else {
        setError(apiError.toUserMessage());
      }

      const errors = apiError.getFieldErrors();

      setFieldErrors(
        Object.fromEntries(
          Object.entries(errors).map(
            ([key, messages]) => [
              key,
              messages[0] || "",
            ]
          )
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="aurora-background relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-8">

      {/* Decorative Background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-aurora-lavender/40 blur-[100px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-blue-300/40 blur-[100px]"
      />

      {/* Main Authentication Container */}

      <div className="glass-panel relative z-10 grid w-full max-w-6xl animate-slide-up overflow-hidden lg:grid-cols-2">

        {/* Left Branding Section */}

        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-aurora-primary via-[#8172CB] to-[#A3B7E7] p-12 text-white lg:flex">

          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/20"
          />

          <div
            aria-hidden="true"
            className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/20"
          />

          {/* Brand */}

          <div className="relative flex items-center gap-3">

            <div className="rounded-2xl border border-white/30 bg-white/20 p-3 backdrop-blur-xl">
              <Activity size={28} />
            </div>

            <span className="text-2xl font-extrabold tracking-tight">
              DiffPulse
            </span>

          </div>

          {/* Main Content */}

          <div className="relative my-14">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider">
              <Sparkles size={15} />
              INTELLIGENT CODE REVIEW
            </div>

            <h1 className="text-5xl font-extrabold leading-tight tracking-tight">
              Better code.
              <br />
              Smarter reviews.
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/80">
              Analyze pull requests, uncover potential
              risks, and generate meaningful changelogs
              with intelligent assistance.
            </p>

            {/* Feature Cards */}

            <div className="mt-10 space-y-3">

              {[
                {
                  icon: GitPullRequest,
                  title: "Pull Request Analysis",
                  description:
                    "Understand every code change.",
                },
                {
                  icon: ShieldCheck,
                  title: "Intelligent Risk Detection",
                  description:
                    "Identify issues before they ship.",
                },
                {
                  icon: FileCode2,
                  title: "Automated Changelogs",
                  description:
                    "Turn changes into clear documentation.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md transition-all duration-300 hover:bg-white/20"
                >

                  <div className="rounded-xl bg-white/15 p-3">
                    <feature.icon size={21} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-xs text-white/70">
                      {feature.description}
                    </p>
                  </div>

                </div>
              ))}

            </div>

          </div>

          <p className="relative text-sm font-medium text-white/75">
            AI assists. Humans decide.
          </p>

        </section>

        {/* Right Login Section */}

        <section className="flex flex-col justify-center bg-white/30 px-6 py-12 sm:px-12 lg:px-14">

          {/* Mobile Branding */}

          <div className="mb-10 flex items-center gap-3 lg:hidden">

            <div className="rounded-2xl bg-aurora-primary p-3 text-white">
              <Activity size={24} />
            </div>

            <span className="text-2xl font-extrabold text-aurora-text">
              DiffPulse
            </span>

          </div>

          <div className="mx-auto w-full max-w-md">

            <div className="mb-8">

              <span className="text-xs font-bold uppercase tracking-[0.2em] text-aurora-primary">
                Your workspace awaits
              </span>

              <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-aurora-text">
                Welcome back.
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-aurora-muted">
                Sign in to continue to your DiffPulse
                workspace.
              </p>

            </div>

            {/* Authentication Error */}

            {error && (
              <div
                role="alert"
                className="mb-6 flex animate-fade-in items-center gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-700"
              >
                <AlertCircle
                  size={19}
                  className="shrink-0"
                />
                {error}
              </div>
            )}

            {/* Login Form */}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6"
            >

              {/* Email Input */}

              <div>

                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-bold text-aurora-text"
                >
                  Email address
                </label>

                <div className="relative">

                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    disabled={isSubmitting}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={
                      fieldErrors.email
                        ? "email-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                      setFieldErrors((previous) => ({
                        ...previous,
                        email: "",
                      }));
                    }}
                    className={`w-full rounded-xl border bg-white/60 py-4 pl-12 pr-4 text-sm text-aurora-text outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-aurora-primary focus:ring-4 focus:ring-aurora-primary/10 disabled:opacity-60 ${
                      fieldErrors.email
                        ? "border-red-400"
                        : "border-white"
                    }`}
                  />

                </div>

                {fieldErrors.email && (
                  <p
                    id="email-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {fieldErrors.email}
                  </p>
                )}

              </div>

              {/* Password Input */}

              <div>

                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-bold text-aurora-text"
                >
                  Password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
                  />

                  <input
                    id="password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    disabled={isSubmitting}
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={
                      fieldErrors.password
                        ? "password-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                      setFieldErrors((previous) => ({
                        ...previous,
                        password: "",
                      }));
                    }}
                    className={`w-full rounded-xl border bg-white/60 py-4 pl-12 pr-12 text-sm text-aurora-text outline-none transition-all duration-300 placeholder:text-slate-400 focus:border-aurora-primary focus:ring-4 focus:ring-aurora-primary/10 disabled:opacity-60 ${
                      fieldErrors.password
                        ? "border-red-400"
                        : "border-white"
                    }`}
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-aurora-muted transition-colors hover:text-aurora-primary"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                {fieldErrors.password && (
                  <p
                    id="password-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {fieldErrors.password}
                  </p>
                )}

              </div>

              {/* Submit Button */}

              <button
                type="submit"
                disabled={isSubmitting}
                className="glass-button group flex w-full items-center justify-center gap-3 py-4 disabled:cursor-not-allowed disabled:opacity-70"
              >

                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      size={20}
                      className="animate-spin"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in

                    <ArrowRight
                      size={19}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}

              </button>

            </form>

            {/* Registration Link */}

            <p className="mt-8 text-center text-sm text-aurora-muted">
              New to DiffPulse?{" "}

              <Link
                to="/register"
                className="font-bold text-aurora-primary transition-colors hover:underline"
              >
                Create an account
              </Link>

            </p>

            {/* Footer */}

            <div className="mt-10 border-t border-slate-200/60 pt-6">

              <div className="flex items-center justify-center gap-2 text-xs text-aurora-muted">

                <ShieldCheck
                  size={15}
                  className="text-aurora-primary"
                />

                Human-controlled intelligent code review

              </div>

            </div>

          </div>

        </section>

      </div>

    </main>
  );
}
