import type { DefaultSession } from "next-auth";

// Augment Auth.js types so `session.user.role`/`id` and the JWT `role`/`id`
// are typed across the app.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
    } & DefaultSession["user"];
  }

  interface User {
    role?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
  }
}
