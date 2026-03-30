export { auth as middleware } from "@/lib/auth";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/assistants/:path*",
    "/projects/:path*",
    "/leads/:path*",
    "/call-history/:path*",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
