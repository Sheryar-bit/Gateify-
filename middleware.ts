import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define which routes require Clerk session authentication
const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)" ],
};
