// Next.js 16: proxy.ts replaces middleware.ts, and the export must be named "proxy".
export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/settings",
    "/settings/:path*",
    "/assistants",
    "/assistants/:path*",
    "/leads",
    "/leads/:path*",
    "/call-history",
    "/call-history/:path*",
    "/projects",
    "/projects/:path*",
    "/profile",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
