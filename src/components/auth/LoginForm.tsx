"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { useLogin } from "@/hooks/useLogin";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

import { BACKEND_URL } from "@/lib/config";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg className={`animate-spin h-4 w-4 ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export function LoginForm({ onFlip, compact = false }: { onFlip?: () => void; compact?: boolean } = {}) {
  const { mutate, isPending, fieldError, clearError } = useLogin();
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  const emailReg = register("email");
  const passwordReg = register("password");

  function handleGoogleSignIn() {
    setGoogleLoading(true);
    try {
      window.location.href = `${BACKEND_URL}/api/auth/google`;
    } catch {
      toast.error("Google sign-in failed.");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 justify-center">
      {/* Header */}
      <div className={compact ? "mb-4" : "mb-7"}>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">
          Welcome back
        </h1>
        <p className="text-sm mt-1 text-slate-500">
          Sign in to continue to your account
        </p>
      </div>

      {/* Google Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || isPending}
        className={`w-full flex items-center justify-center gap-3 h-10 px-4 ${compact ? "mb-3" : "mb-5"} rounded-xl font-medium text-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1`}
        aria-label="Continue with Google"
      >
        {googleLoading ? <Spinner className="text-slate-400" /> : <GoogleIcon />}
        <span>Continue with Google</span>
      </button>

      {/* Divider */}
      <div className={`flex items-center gap-3 ${compact ? "mb-3" : "mb-5"}`}>
        <div className="flex-1 h-px bg-slate-100" />
        <span className="text-xs font-medium uppercase tracking-widest text-slate-400">or</span>
        <div className="flex-1 h-px bg-slate-100" />
      </div>

      {/* Credentials Form */}
      <form onSubmit={handleSubmit((data) => mutate(data))} noValidate className={`${compact ? "space-y-3" : "space-y-4"}`}>
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={
            (fieldError?.field === "email" ? fieldError.message : undefined) ??
            errors.email?.message
          }
          {...emailReg}
          onChange={(e) => {
            emailReg.onChange(e);
            if (fieldError) clearError();
          }}
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          error={
            (fieldError?.field === "password" ? fieldError.message : undefined) ??
            errors.password?.message
          }
          {...passwordReg}
          onChange={(e) => {
            passwordReg.onChange(e);
            if (fieldError) clearError();
          }}
        />

        {/* Forgot password */}
        <div className="flex justify-end -mt-1">
          <a href="#" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium transition-colors">
            Forgot password?
          </a>
        </div>

        <Button
          type="submit"
          isLoading={isPending}
          disabled={!isValid || isPending || googleLoading}
          className="mt-2!"
        >
          {isPending ? "Signing in…" : "Sign in →"}
        </Button>
      </form>

      {/* Feature trust strip */}
      <div className={`${compact ? "mt-4" : "mt-5"} grid grid-cols-3 gap-2`}>
        {[
          { icon: "🤖", label: "AI Agents" },
          { icon: "📊", label: "Live Analytics" },
          { icon: "📞", label: "Auto Dialler" },
        ].map(({ icon, label }) => (
          <div key={label} className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 border border-slate-100 py-2.5 px-1">
            <span className="text-lg leading-none">{icon}</span>
            <span className="text-[10px] font-medium text-slate-500 text-center leading-tight">{label}</span>
          </div>
        ))}
      </div>

      {/* Register link */}
      <p className={`${compact ? "mt-4" : "mt-6"} text-center text-sm text-slate-500`}>
        Don&apos;t have an account?{" "}
        {onFlip ? (
          <button type="button" onClick={onFlip} className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
            Create one
          </button>
        ) : (
          <Link href="/register" className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
            Create one
          </Link>
        )}
      </p>
    </div>
  );
}
