"use client";

import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { useAuth } from "@/components/AuthProvider";

export default function NovaPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-2xl bg-white px-8 py-6 shadow-md">
          <p className="text-sm text-slate-600">Checking your session</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="mb-2 text-2xl font-semibold text-slate-900">
            Nova workspace
          </h1>
          <p className="mb-6 text-sm text-slate-500">
            Sign in with your Google account to access the Nova area.
          </p>
          <GoogleSignInButton />
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-emerald-50">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-4 text-sm text-slate-500">/nova</div>
        <h1 className="mb-2 text-2xl font-semibold text-slate-900">
          Welcome to Nova, {user.displayName ?? user.email}
        </h1>
        <p className="mb-4 text-sm text-slate-600">
          This is your authenticated eco office area. Only signed-in users can
          see this content.
        </p>
        <p className="text-xs text-slate-400">
          (We can expand this with storage, documents, dashboards, etc.)
        </p>
      </div>
    </main>
  );
}
