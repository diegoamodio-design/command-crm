import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Plane } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { env, isCognitoConfigured, isLocalAuthEnabled } from "@/lib/env";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  // Already signed in → go to the app.
  const session = await auth();
  if (session?.user) redirect("/");

  const authSecretReady = !env.isProduction || Boolean(env.auth.secret);
  const mode: "cognito" | "local" | "none" = !authSecretReady
    ? "none"
    : isCognitoConfigured()
    ? "cognito"
    : isLocalAuthEnabled()
      ? "local"
      : "none";

  const users =
    mode === "local"
      ? (await prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, role: true, email: true } }))
      : [];

  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-charcoal-950 p-12 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-charcoal-900 via-navy-800 to-charcoal-950" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-champagne-300 to-champagne-600">
            <Plane className="h-5 w-5 text-charcoal-950" />
          </div>
          <div>
            <div className="font-serif text-lg font-semibold text-ivory-50">Legacy</div>
            <div className="text-[10px] font-medium uppercase tracking-[0.25em] text-champagne-300">Command CRM</div>
          </div>
        </div>
        <div className="relative">
          <h1 className="font-serif text-4xl font-semibold leading-tight text-ivory-50">
            The private aviation operating system.
          </h1>
          <p className="mt-4 max-w-md text-ivory-200/70">
            Charter, jet cards, fractional ownership, management, sales, and concierge — every relationship, discreet and elevated.
          </p>
        </div>
        <div className="relative text-xs text-charcoal-600/80">© Legacy Aviation Group. Internal use only.</div>
      </div>

      {/* Login form */}
      <div className="flex w-full items-center justify-center bg-ivory-100 p-8 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-champagne-300 to-champagne-600">
                <Plane className="h-5 w-5 text-charcoal-950" />
              </div>
              <span className="font-serif text-lg font-semibold">Legacy Command CRM</span>
            </div>
          </div>

          <Suspense fallback={<p className="text-sm text-charcoal-600">Loading sign-in…</p>}>
            <LoginForm mode={mode} users={users} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
