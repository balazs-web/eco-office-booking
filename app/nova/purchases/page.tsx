"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchPurchases } from "@/lib/purchases";
import { useAuth } from "@/components/AuthProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "success":
      return "bg-emerald-100 text-emerald-800";
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "fail":
      return "bg-rose-100 text-rose-800";
    case "timeout":
      return "bg-yellow-100 text-yellow-900";
    case "cancel":
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default function NovaPurchasesPage() {
  const { user, loading: authLoading } = useAuth();

  const { data: purchases, isLoading } = useQuery({
    queryKey: ["purchases"],
    queryFn: fetchPurchases,
    enabled: !!user,
  });

  if (authLoading) {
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
        <div className="rounded-2xl bg-white px-8 py-6 shadow-md">
          <p className="text-sm text-slate-600">
            You must be signed in to view purchases.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <header className="mb-8 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-900">Purchases</h1>
        <p className="text-sm text-slate-500">All ticket purchases.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Latest purchases</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading purchases...</p>
          ) : !purchases || purchases.length === 0 ? (
            <p className="text-sm text-slate-500">No purchases yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-2 text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-2">Created</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Ticket</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Total</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">OrderRef</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.map((p) => (
                    <tr
                      key={p.id}
                      className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200"
                    >
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {p.createdAt.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-slate-900">
                        {p.customerName || "-"}
                      </td>
                      <td className="px-3 py-2 text-slate-900">{p.customerEmail}</td>
                      <td className="px-3 py-2 text-slate-900">{p.ticketTitle}</td>
                      <td className="px-3 py-2 text-slate-900">{p.quantity}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                        {p.total.toLocaleString("hu-HU")} {p.currency}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${getStatusBadgeClass(
                            p.status
                          )}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">
                        {p.orderRef}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
