import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/Avatar";
import { Plane, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const users = await prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } });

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
          <p className="mt-4 max-w-md text-charcoal-600/90 text-ivory-200/70">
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

          <h2 className="text-2xl font-semibold text-charcoal-900">Welcome back</h2>
          <p className="mt-1 text-sm text-charcoal-600">Sign in to your Legacy Command workspace.</p>

          <form className="mt-6 space-y-4">
            <div>
              <span className="label">Email</span>
              <input className="input" type="email" defaultValue="eleanor.vance@legacyaviationgroup.com" />
            </div>
            <div>
              <span className="label">Password</span>
              <input className="input" type="password" defaultValue="demo" />
            </div>
            <Link href="/" className="btn-primary w-full">Sign In <ArrowRight className="h-4 w-4" /></Link>
          </form>

          <div className="mt-8">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-charcoal-600">Demo users — click to enter</div>
            <div className="space-y-1.5">
              {users.map((u) => (
                <Link key={u.id} href="/" className="flex items-center gap-3 rounded-lg border border-ivory-300 bg-white px-3 py-2 transition hover:border-navy-300 hover:bg-white">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-charcoal-800">{u.name}</div>
                    <div className="truncate text-xs text-charcoal-600">{u.role}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-charcoal-600/40" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
