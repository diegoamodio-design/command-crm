import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Providers } from "@/components/Providers";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/session";

async function getShellData() {
  // The current user comes from the authenticated session (middleware guards
  // every app route, so a session is expected here).
  const sessionUser = await getSessionUser();
  const dbUser = sessionUser?.id
    ? await prisma.user.findUnique({ where: { id: sessionUser.id } })
    : null;

  const user = dbUser
    ? { name: dbUser.name, role: dbUser.role, title: dbUser.title, id: dbUser.id }
    : sessionUser
      ? { name: sessionUser.name ?? "Legacy User", role: sessionUser.role, title: null, id: sessionUser.id }
      : null;

  const notifications = user
    ? await prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : [];
  return { user, notifications };
}

export async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, notifications } = await getShellData();

  return (
    <div className="flex h-screen overflow-hidden bg-ivory-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          user={
            user
              ? { name: user.name, role: user.role, title: user.title }
              : { name: "Legacy User", role: "Admin", title: null }
          }
          notifications={notifications.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.type,
            read: n.read,
            createdAt: n.createdAt,
            linkedUrl: n.linkedUrl,
          }))}
        />
        <main className="flex-1 overflow-y-auto">
          <Providers>
            <div className="mx-auto max-w-[1400px] px-6 py-7">{children}</div>
          </Providers>
        </main>
      </div>
    </div>
  );
}
