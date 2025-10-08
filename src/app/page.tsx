"use client";
import { UserButton, useUser } from "@stackframe/stack";

export default function Home() {
  const user = useUser();
  const loggedIn = user !== null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      {/* User authentication status and button */}
      <div className="absolute top-4 right-4">
        <UserButton />
      </div>
      
      {!loggedIn ? (
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Welcome to our App</h1>
          <p className="text-gray-600 mb-6">Please sign in to continue</p>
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
      ) : (
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Welcome back!</h1>
          <p className="text-gray-600">You are signed in as {user?.displayName || user?.primaryEmail}</p>
        </div>
      )}
    </div>
  );
}
