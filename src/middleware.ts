import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/",
    "/teams/:path*",
    "/pulses",
    "/pulses/configure",
    "/pulses/respond",
    "/alerts",
    "/insights",
    "/settings",
    "/analytics",
    "/reviews",
  ],
};
