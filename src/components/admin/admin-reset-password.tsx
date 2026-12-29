"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminResetPasswordClient({
  supabaseEnabled,
}: {
  supabaseEnabled: boolean;
}) {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const tokenParam = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [exchangeReady, setExchangeReady] = useState(!code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!code || !supabaseEnabled) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    supabase.auth.exchangeCodeForSession(code).then(({ error: exchangeErr }) => {
      if (cancelled) return;
      if (exchangeErr) {
        setError("This reset link has already been used or expired. Request a new one.");
      } else {
        setExchangeReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [code, supabaseEnabled]);

  async function handleRequestReset(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(data.error || "Could not request reset.");
      setMessage(
        data.message ?? "If this account exists, a single-use reset link was sent.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCompleteReset(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          token: tokenParam ?? undefined,
          newPassword,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(data.error || "Password reset failed.");
      setMessage(data.message ?? "Password updated. You may now sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setBusy(false);
    }
  }

  const showCompleteForm = Boolean(tokenParam || (code && exchangeReady));

  return (
    <div className="border border-border bg-bg p-6 sm:p-8">
      {error && (
        <p role="alert" className="mb-4 border border-danger bg-danger-bg p-3 text-xs text-danger">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 border border-border bg-surface-alt p-3 text-xs text-text">
          {message}
        </p>
      )}

      {showCompleteForm ? (
        <form onSubmit={handleCompleteReset} className="space-y-4">
          <label className="block text-xs font-medium">
            New Password (min 12 characters)
            <input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mks-field mt-1.5"
            />
          </label>
          <label className="block text-xs font-medium">
            Confirm Password
            <input
              type="password"
              required
              minLength={12}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mks-field mt-1.5"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mks-btn-primary min-h-11 w-full text-sm"
          >
            {busy ? "Updating..." : "Update Password"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequestReset} className="space-y-4">
          <label className="block text-xs font-medium">
            Admin Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mks-field mt-1.5"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mks-btn-primary min-h-11 w-full text-sm"
          >
            {busy ? "Sending..." : "Send Single-Use Reset Link"}
          </button>
        </form>
      )}

      <div className="mt-5 border-t border-border pt-4 text-center text-xs">
        <Link href="/admin/login" className="text-text-muted underline hover:text-text">
          ← Back to Admin Sign In
        </Link>
      </div>
    </div>
  );
}
