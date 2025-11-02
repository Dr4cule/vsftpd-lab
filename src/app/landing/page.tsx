"use client";

/* ROOT_ROUTE_CHANGED_TEMP
   ROLLBACK_INSTRUCTIONS: Move this page back to `/` and update header nav/link. */
/* AUTH_DISABLED_TEMPORARILY (Supabase/StackAuth)
   REASON: Temporarily disabling remote auth for local testing.
   ROLLBACK_INSTRUCTIONS:
     - Restore Stack auth buttons and provider when re-enabling auth.
*/

export default function LandingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-2xl">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-3 sm:mb-4">Welcome to Letushack</h1>
        <p className="text-gray-600 text-sm sm:text-base mb-4 sm:mb-6">Auth temporarily disabled — guest mode enabled</p>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
          <a
            href="/dashboard"
            className="px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 text-white text-sm sm:text-base rounded hover:bg-blue-700 transition-colors"
          >
            Go to Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}


