import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "@/lib/validations/auth";

import { BACKEND_URL as API_URL } from "@/lib/config";

export const { auth, handlers, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,

  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        // Hidden fields used for backend Google OAuth callback
        type: { label: "Type", type: "text" },
        accessToken: { label: "Access Token", type: "text" },
        id: { label: "ID", type: "text" },
        name: { label: "Name", type: "text" },
        avatar: { label: "Avatar", type: "text" },
      },
      async authorize(credentials) {
        // ── Google OAuth callback (token issued by our backend) ──────
        if (credentials?.type === "google-callback") {
          try {
            const res = await fetch(`${API_URL}/api/auth/me`, {
              headers: { Authorization: `Bearer ${credentials.accessToken}` },
            });
            if (!res.ok) return null;
            const data = await res.json();
            if (!data.success || !data.user) return null;
            return {
              id: data.user.id,
              email: data.user.email,
              name: data.user.name,
              image: data.user.avatar ?? null,
              accessToken: credentials.accessToken as string,
              hasToken: data.user.hasToken ?? false,
            };
          } catch {
            return null;
          }
        }

        // ── Regular email + password login ───────────────────────────
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        try {
          const res = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });

          if (!res.ok) return null;

          const data = await res.json();
          if (!data.success || !data.user) return null;

          return {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            image: data.user.avatar ?? null,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            hasToken: data.user.hasToken ?? false,
          };
        } catch {
          return null;
        }
      },
    }),
  ],

  callbacks: {
    /** Persist user id + backend tokens into the JWT */
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.accessToken = (user as { accessToken?: string }).accessToken;
        token.refreshToken = (user as { refreshToken?: string }).refreshToken;
        token.hasToken = (user as { hasToken?: boolean }).hasToken ?? false;
      }
      // Allow server/client update() calls to patch stored tokens
      if (trigger === "update" && session) {
        if (session.accessToken) token.accessToken = session.accessToken as string;
        if (session.refreshToken) token.refreshToken = session.refreshToken as string;
        if (typeof session.hasToken === "boolean") token.hasToken = session.hasToken;
      }
      return token;
    },

    /** Expose id, accessToken, refreshToken and hasToken to the session */
    async session({ session, token }) {
      session.user.id = token.id as string;
      session.accessToken = token.accessToken as string | undefined;
      session.refreshToken = token.refreshToken as string | undefined;
      session.hasToken = token.hasToken as boolean | undefined;
      return session;
    },

    /** Middleware / proxy route protection */
    authorized({ auth: session, request }) {
      const isAuthenticated = !!session?.user;
      const { pathname } = request.nextUrl;

      const isProtected =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/assistants") ||
        pathname.startsWith("/projects") ||
        pathname.startsWith("/leads") ||
        pathname.startsWith("/call-history") ||
        pathname.startsWith("/profile");
      const isAuthPage = pathname === "/login" || pathname === "/register";

      if (isProtected && !isAuthenticated) {
        const url = new URL("/login", request.url);
        url.searchParams.set("from", pathname);
        return Response.redirect(url);
      }

      if (isAuthPage && isAuthenticated) {
        return Response.redirect(new URL("/dashboard", request.url));
      }

      return true;
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
});
