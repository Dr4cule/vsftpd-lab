"use client";
import { UserButton, useUser } from "@stackframe/stack";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const user = useUser();
  const router = useRouter();
  const loggedIn = user !== null;

  useEffect(() => {
    if (loggedIn) {
      // Redirect to dashboard immediately if user is logged in
      router.push("/dashboard");
    }
  }, [loggedIn, router]);

  if (loggedIn) {
    // Show loading state while redirecting
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      {/* User authentication status and button */}
      <div className="absolute top-4 right-4">
        <UserButton />
      </div>
      
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Welcome to CyberLearn</h1>
        <p className="text-gray-600 mb-6">Please sign in to access CTF challenges</p>
        <div className="flex gap-4 justify-center">
          <a
            href="/handler/signin"
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Sign In
          </a>
          <a
            href="/handler/signup"
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
          >
            Sign Up
          </a>
        </div>
      </div>
    </div>
  );
}