"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { MksBrandLogo } from "../mks-brand-logo";

type Step = "password" | "mfa_verify" | "mfa_enroll";

function LoginFormInner({
  supabaseEnabled,
  devHint,
}: {
  supabaseEnabled: boolean;
  devHint: { email: string; password: string } | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState(devHint?.email ?? "");
  const [password, setPassword] = useState(devHint?.password ?? "");
  const [totpCode, setTotpCode] = useState("");
  const [factorId, setFactorId] = useState<string>("");
  const [enrollQr, setEnrollQr] = useState<string>("");
  const [enrollSecret, setEnrollSecret] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const queryError = searchParams.get("error");
  const statusMessage =
    queryError === "session_expired"
      ? "Your 8-hour admin session expired. Please sign in again."
      : null;

  async function finalizeSupabaseSession() {
    const res = await fetch("/api/admin/auth/session", { method: "POST" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || "Failed to initialize admin session.");
    }
    router.push("/admin");
    router.refresh();
  }

  async function handleLocalLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Sign-in failed.");
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent) {
    if (!supabaseEnabled) {
      return handleLocalLogin(event);
    }

    event.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth is not configured.");
      return;
    }

    setBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;

      const { data: factorsData, error: factorsError } =
        await supabase.auth.mfa.listFactors();
      if (factorsError) throw factorsError;

      const verifiedTotp = factorsData.totp.find(
        (factor) => factor.status === "verified",
      );

      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setStep("mfa_verify");
      } else {
        const { data: enrollData, error: enrollError } =
          await supabase.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "MKS Admin Authenticator",
          });
        if (enrollError) throw enrollError;
        setFactorId(enrollData.id);
        setEnrollQr(enrollData.totp.qr_code);
        setEnrollSecret(enrollData.totp.secret);
        setStep("mfa_enroll");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTotpSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: totpCode.trim(),
      });
      if (verifyError) throw verifyError;

      await finalizeSupabaseSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid authentication code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full border border-border bg-bg p-5 sm:p-8">
      <div className="mb-3">
        <MksBrandLogo variant="dark" size="login" />
      </div>
      <h1 className="mt-2 font-serif text-4xl">Admin Sign In</h1>

      {!supabaseEnabled && (
        <div className="mt-4 border border-border bg-surface-alt p-3 text-xs text-text-muted">
          <p className="font-medium text-text">
            Standalone Admin Auth (No Supabase)
          </p>
          {devHint ? (
            <p className="mt-1">
              Local dev credentials: <span className="font-mono text-text">{devHint.email}</span> /{" "}
              <span className="font-mono text-text">{devHint.password}</span>
            </p>
          ) : (
            <p className="mt-1">
              Sign in with your configured admin email and password.
            </p>
          )}
        </div>
      )}

      {statusMessage && (
        <p className="mt-4 border border-border bg-surface-alt p-3 text-xs text-text-muted">
          {statusMessage}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 border border-text bg-surface-alt p-3 text-xs text-text">
          {error}
        </p>
      )}

      {step === "password" && (
        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 min-h-11 w-full border border-border bg-bg px-3 text-sm"
            />
          </label>
          <label className="block text-xs font-medium">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 min-h-11 w-full border border-border bg-bg px-3 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 w-full bg-text text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Signing in..." : supabaseEnabled ? "Continue" : "Sign In to Admin"}
          </button>
          <div className="pt-1 text-right">
            <Link
              href="/admin/reset-password"
              className="text-xs text-text-muted underline decoration-border underline-offset-4 hover:text-text"
            >
              Reset password
            </Link>
          </div>
        </form>
      )}

      {(step === "mfa_verify" || step === "mfa_enroll") && (
        <form onSubmit={handleTotpSubmit} className="mt-6 space-y-4">
          {step === "mfa_enroll" && (
            <div className="space-y-3 border border-border bg-surface-alt p-4 text-xs">
              <p className="font-medium text-text">Mandatory MFA Setup</p>
              <p className="text-text-muted">
                Scan this QR code in your authenticator app (1Password, Google Authenticator, or Authy), then enter the 6-digit code below.
              </p>
              {enrollQr && (
                <Image
                  src={enrollQr}
                  alt="Authenticator QR code"
                  width={160}
                  height={160}
                  unoptimized
                  className="mx-auto size-40 bg-white p-2"
                />
              )}
              {enrollSecret && (
                <p className="break-all font-mono text-[11px] text-text-muted">
                  Manual key: {enrollSecret}
                </p>
              )}
            </div>
          )}

          <label className="block text-xs font-medium">
            6-digit Authenticator Code
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              className="mt-2 min-h-11 w-full border border-border bg-bg px-3 text-center text-base tracking-[0.2em]"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 w-full bg-text text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "Verifying..." : "Verify & Enter Admin"}
          </button>
        </form>
      )}
    </div>
  );
}

export function AdminLoginForm({
  supabaseEnabled,
  devHint,
}: {
  supabaseEnabled: boolean;
  devHint: { email: string; password: string } | null;
}) {
  return (
    <Suspense fallback={<div className="h-96 w-full border border-border bg-surface-alt" />}>
      <LoginFormInner supabaseEnabled={supabaseEnabled} devHint={devHint} />
    </Suspense>
  );
}
