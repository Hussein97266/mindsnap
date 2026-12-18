"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  UserPlus,
  X,
} from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  copy: CopyBundle;
  onAuthSuccess: () => void;
}

export function AuthModal({
  isOpen,
  onClose,
  copy,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const configured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setInfoMsg(copy.authSupabaseNotConfigured);
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message || copy.authGenericError);
          return;
        }
        onAuthSuccess();
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message || copy.authGenericError);
          return;
        }
        if (data.session) {
          onAuthSuccess();
          onClose();
        } else {
          setInfoMsg(copy.authSignUpConfirmEmail);
          setMode("signin");
        }
      }
    } catch {
      setErrorMsg(copy.authGenericError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:items-center print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mindsnap-auth-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="mindsnap-auth-title"
              className="text-lg font-extrabold text-slate-900"
            >
              {mode === "signin"
                ? copy.authModalSignInTitle
                : copy.authModalSignUpTitle}
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
              {copy.authModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={copy.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              mode === "signin"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {copy.authModeSignIn}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              mode === "signup"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {copy.authModeSignUp}
          </button>
        </div>

        {!configured && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-indigo-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span>{copy.authSupabaseNotConfigured}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-xs font-bold text-slate-700 sm:text-sm"
            >
              {copy.authEmailLabel}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.authEmailPlaceholder}
                disabled={isSubmitting || !configured}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pe-4 ps-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-xs font-bold text-slate-700 sm:text-sm"
            >
              {copy.authPasswordLabel}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-slate-400" />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={copy.authPasswordPlaceholder}
                disabled={isSubmitting || !configured}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pe-10 ps-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute inset-y-0 end-2.5 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !configured}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-indigo-600 to-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{copy.authSubmitting}</span>
              </>
            ) : mode === "signup" ? (
              <>
                <UserPlus className="h-4 w-4" />
                <span>{copy.authSubmitSignUp}</span>
              </>
            ) : (
              <span>{copy.authSubmitSignIn}</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
