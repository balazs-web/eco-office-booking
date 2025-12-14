"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Calendar, CreditCard, LogOut, Ticket } from "lucide-react";

import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { useAuth } from "@/components/AuthProvider";
import { signOutUser } from "@/lib/auth";

function NavItem({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "bg-emerald-600 text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <span className="text-base">{icon}</span>
      <span className="truncate">{label}</span>
    </Link>
  );
}

export default function NovaLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-2xl bg-white px-8 py-6 shadow-md">
          <p className="text-sm text-slate-600">Checking your session...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
          <div className="mb-4 flex items-center justify-center">
            <img
              src="https://firebasestorage.googleapis.com/v0/b/studio-6122235520-97e51.firebasestorage.app/o/logos%2Fecooffice.png?alt=media&token=afb2c00c-2a3a-438d-a441-0360266a2729"
              alt="EcoOffice"
              className="h-10 w-auto"
            />
          </div>
          <p className="mb-6 text-sm text-slate-500">
            Sign in with your Google account to access Nova.
          </p>
          <GoogleSignInButton />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen w-full">
        <aside className="hidden w-72 flex-shrink-0 border-r border-slate-200 bg-white md:block">
          <div className="flex h-full flex-col">
            <div className="border-b border-slate-200 p-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <img
                  src="https://firebasestorage.googleapis.com/v0/b/studio-6122235520-97e51.firebasestorage.app/o/logos%2Fecooffice.png?alt=media&token=afb2c00c-2a3a-438d-a441-0360266a2729"
                  alt="EcoOffice"
                  className="h-10 w-full object-contain"
                />
              </div>
            </div>

            <nav className="flex-1 space-y-1 p-4">
              <NavItem href="/nova" icon={<Building2 className="h-4 w-4" />} label="Overview" />
              <NavItem href="/nova/bookings" icon={<Calendar className="h-4 w-4" />} label="Bookings" />
              <NavItem href="/nova/tickets" icon={<Ticket className="h-4 w-4" />} label="Tickets" />
              <NavItem href="/nova/purchases" icon={<CreditCard className="h-4 w-4" />} label="Purchases" />
            </nav>

            <div className="border-t border-slate-200 p-4">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user.displayName ?? user.email}
              </p>
              <p className="truncate text-xs text-slate-500">Signed in</p>

              <button
                type="button"
                onClick={() => signOutUser()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-4 md:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
