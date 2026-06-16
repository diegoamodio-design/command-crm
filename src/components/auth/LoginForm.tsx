"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Avatar } from "@/components/ui/Avatar";
import { ArrowRight, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";

type DemoUser = { name: string; role: string; email: string };

export function LoginForm({
  mode,
  users,
  localPassword,
}: {
  mode: "cognito" | "local" | "none";
  users: DemoUser[];
  localPassword: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [email, setEmail] = useState(users[0]?.email ?? "");
  const [password, setPassword] = useState(localPassword);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function localSignIn(targetEmail: string) {
    setError("");
    setBusy(targetEmail);
    const res = await signIn("local", { email: targetEmail, password, redirect: false });
    if (res?.error) {
      setBusy(null);
      setError("Sign-in failed. Check the email and demo password.");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  if (mode === "none") {
    return (
      <div>
        <h2 className="text-2xl font-semibold text-charcoal-900">Sign-in unavailable</h2>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Authentication is not configured for this production environment. Set the Cognito environment variables (or enable local auth) before signing in. The app fails closed by design — no insecure fallback.</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-charcoal-900">Welcome back</h2>
      <p className="mt-1 text-sm text-charcoal-600">Sign in to your Legacy Command workspace.</p>

      {mode === "cognito" ? (
        <button onClick={() => { setBusy("cognito"); signIn("cognito", { redirectTo: callbackUrl }); }} className="btn-primary mt-6 w-full">
          {busy === "cognito" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Sign in with Amazon Cognito
        </button>
      ) : (
        <>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-champagne-100 px-3 py-1 text-xs font-medium text-champagne-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Local demo auth mode — not production Cognito
          </div>

          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => { e.preventDefault(); localSignIn(email); }}
          >
            <div>
              <span className="label">Email</span>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            </div>
            <div>
              <span className="label">Demo Password</span>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
            <button type="submit" disabled={!!busy} className="btn-primary w-full">
              {busy === email ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign In <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {users.length > 0 && (
            <div className="mt-8">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-charcoal-600">Demo users — click to enter</div>
              <div className="space-y-1.5">
                {users.map((u) => (
                  <button
                    key={u.email}
                    onClick={() => { setEmail(u.email); localSignIn(u.email); }}
                    disabled={!!busy}
                    className="flex w-full items-center gap-3 rounded-lg border border-ivory-300 bg-white px-3 py-2 text-left transition hover:border-navy-300 disabled:opacity-60"
                  >
                    <Avatar name={u.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-charcoal-800">{u.name}</div>
                      <div className="truncate text-xs text-charcoal-600">{u.role}</div>
                    </div>
                    {busy === u.email ? <Loader2 className="h-4 w-4 animate-spin text-charcoal-600/50" /> : <ArrowRight className="h-4 w-4 text-charcoal-600/40" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
