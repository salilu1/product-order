"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { MerkatoLogo } from "@/components/ui/MerkatoLogo";

export default function ForgotPasswordPage() {
  const { success, error: showError } = useToast();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error || "Unable to process request";
        setError(msg);
        showError(msg);
        return;
      }

      setSubmittedMsg(
        data?.message ||
          "If an account with that email exists, a password reset link has been prepared."
      );
      if (data?.devResetUrl) {
        setDevResetUrl(data.devResetUrl as string);
      }
      success("Password reset request submitted");
    } catch {
      setError("Network error. Please try again.");
      showError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <MerkatoLogo href="/" size="sm" />
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700 mb-1">
              Account Recovery
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Forgot Password?
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Enter your registered email address and we&apos;ll prepare a
              single-use password reset link valid for 30 minutes.
            </p>
          </div>

          {submittedMsg ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{submittedMsg}</span>
              </div>

              {devResetUrl && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-2">
                  <p className="font-bold uppercase tracking-wider">
                    Local Development Preview (No Email Provider Configured)
                  </p>
                  <p>Use this one-time link to test resetting your password:</p>
                  <Link
                    href={devResetUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-teal-700 transition"
                  >
                    Open Reset Password Page <ArrowRight size={13} />
                  </Link>
                </div>
              )}

              <Link
                href="/login"
                className="block w-full text-center py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-sm font-bold transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Sending Request...
                  </>
                ) : (
                  <>
                    Send Reset Link <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
