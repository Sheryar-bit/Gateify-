import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define which routes require Clerk session authentication
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/keys(.*)",
  "/api/usage(.*)"
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Matcher for clerk authentication
    '/((?!_next|[^?]*\\.[\\w]+$|_next/image|_next/static|favicon.ico).*)',
    '/api/keys/:path*',
    '/api/usage/:path*',
  ],
};
