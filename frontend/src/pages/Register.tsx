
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
  UserRound,
  ShieldCheck,
  Sparkles,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  GitPullRequest,
  UsersRound,
  FileCode2,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { normalizeApiError } from "../api/ApiError";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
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

    if (!name.trim()) {
      errors.name = "Full name is required.";
    }

    if (!email.trim()) {
      errors.email = "Email is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errors.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      errors.password =
        "Password must contain at least 8 characters.";
    }

    if (!confirmPassword) {
      errors.password_confirmation =
        "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.password_confirmation =
        "Passwords do not match.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  function clearFieldError(field: string) {
    setError("");

    setFieldErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  }

  // ==========================================
  // Registration Handler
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: confirmPassword,
      });

      navigate("/", { replace: true });
    } catch (err: unknown) {
      const apiError = normalizeApiError(err);

      setError(apiError.toUserMessage());

      setFieldErrors(
        Object.fromEntries(
          Object.entries(
            apiError.getFieldErrors()
          ).map(([key, messages]) => [
            key,
            messages[0] || "",
          ])
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function inputClass(
    field: string,
    hasToggle = false
  ): string {
    return `w-full rounded-xl border bg-white/60
      py-3.5 pl-12
      ${hasToggle ? "pr-12" : "pr-4"}
      text-sm text-aurora-text outline-none
      transition-all duration-300
      placeholder:text-slate-400
      focus:border-aurora-primary
      focus:ring-4 focus:ring-aurora-primary/10
      disabled:opacity-60
      ${
        fieldErrors[field]
          ? "border-red-400"
          : "border-white"
      }`;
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

          <div className="relative flex items-center gap-3">

            <div className="rounded-2xl border border-white/30 bg-white/20 p-3 backdrop-blur-xl">
              <Activity size={28} />
            </div>

            <span className="text-2xl font-extrabold tracking-tight">
              DiffPulse
            </span>

          </div>

          <div className="relative my-12">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider">
              <Sparkles size={15} />
              BUILD WITH CONFIDENCE
            </div>

            <h1 className="text-5xl font-extrabold leading-tight tracking-tight">
              Review smarter.
              <br />
              Ship confidently.
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/80">
              Join DiffPulse and transform the way
              your team reviews code, manages risks,
              and documents software changes.
            </p>

            <div className="mt-10 space-y-3">

              {[
                {
                  icon: GitPullRequest,
                  title: "Intelligent Reviews",
                  description:
                    "Understand changes with AI assistance.",
                },
                {
                  icon: UsersRound,
                  title: "Team Collaboration",
                  description:
                    "Review findings together.",
                },
                {
                  icon: FileCode2,
                  title: "Meaningful Documentation",
                  description:
                    "Generate structured changelogs.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md transition-all duration-300 hover:bg-white/20"
                >
                  <div className="rounded-xl bg-white/20 p-3">
                    <feature.icon size={21} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-xs text-white/80">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}

            </div>

          </div>

          <p className="relative text-sm font-medium text-white/80">
            AI assists. Humans decide.
          </p>

        </section>

        {/* Registration Section */}

        <section className="flex flex-col justify-center bg-white/30 px-6 py-10 sm:px-12 lg:px-14">

          {/* Mobile Branding */}

          <div className="mb-8 flex items-center gap-3 lg:hidden">

            <div className="rounded-2xl bg-aurora-primary p-3 text-white">
              <Activity size={24} />
            </div>

            <span className="text-2xl font-extrabold text-aurora-text">
              DiffPulse
            </span>

          </div>

          <div className="mx-auto w-full max-w-md">

            <div className="mb-7">

              <span className="text-xs font-bold uppercase tracking-[0.2em] text-aurora-primary">
                Start your journey
              </span>

              <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-aurora-text">
                Create an account.
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-aurora-muted">
                Set up your DiffPulse account and
                start reviewing code intelligently.
              </p>

            </div>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="mb-5 flex animate-fade-in items-center gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-700"
              >
                <AlertCircle
                  size={19}
                  className="shrink-0"
                />
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4"
            >

              {/* Full Name */}

              <div>

                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-bold text-aurora-text"
                >
                  Full name
                </label>

                <div className="relative">

                  <UserRound
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
                  />

                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={name}
                    disabled={isSubmitting}
                    aria-invalid={!!fieldErrors.name}
                    aria-describedby={
                      fieldErrors.name
                        ? "name-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setName(event.target.value);
                      clearFieldError("name");
                    }}
                    className={inputClass("name")}
                  />

                </div>

                {fieldErrors.name && (
                  <p
                    id="name-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {fieldErrors.name}
                  </p>
                )}

              </div>

              {/* Email */}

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
                      clearFieldError("email");
                    }}
                    className={inputClass("email")}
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

              {/* Password */}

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
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    disabled={isSubmitting}
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={
                      fieldErrors.password
                        ? "password-hint password-error"
                        : "password-hint"
                    }
                    onChange={(event) => {
                      setPassword(event.target.value);
                      clearFieldError("password");
                      clearFieldError(
                        "password_confirmation"
                      );
                    }}
                    className={inputClass(
                      "password",
                      true
                    )}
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
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-aurora-muted hover:text-aurora-primary"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                <div
                  id="password-hint"
                  className={`mt-2 flex items-center gap-2 text-xs ${
                    password.length >= 8
                      ? "text-emerald-600"
                      : "text-aurora-muted"
                  }`}
                >
                  <CheckCircle2 size={14} />
                  At least 8 characters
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

              {/* Confirm Password */}

              <div>

                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-bold text-aurora-text"
                >
                  Confirm password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-aurora-muted"
                  />

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    disabled={isSubmitting}
                    aria-invalid={
                      !!fieldErrors.password_confirmation
                    }
                    aria-describedby={
                      fieldErrors.password_confirmation
                        ? "confirm-password-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setConfirmPassword(
                        event.target.value
                      );
                      clearFieldError(
                        "password_confirmation"
                      );
                    }}
                    className={inputClass(
                      "password_confirmation",
                      true
                    )}
                  />

                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-aurora-muted hover:text-aurora-primary"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                {confirmPassword &&
                  password === confirmPassword && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-emerald-600">
                      <CheckCircle2 size={14} />
                      Passwords match
                    </p>
                  )}

                {fieldErrors.password_confirmation && (
                  <p
                    id="confirm-password-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {
                      fieldErrors.password_confirmation
                    }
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
                    Creating account...
                  </>
                ) : (
                  <>
                    Create account
                    <ArrowRight
                      size={19}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>

            </form>

            {/* Login Link */}

            <p className="mt-7 text-center text-sm text-aurora-muted">
              Already have an account?{" "}

              <Link
                to="/login"
                className="font-bold text-aurora-primary hover:underline"
              >
                Sign in
              </Link>

            </p>

            {/* Footer */}

            <div className="mt-7 border-t border-slate-200/60 pt-5">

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
