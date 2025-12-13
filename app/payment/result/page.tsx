"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function PaymentResultContent() {
  const searchParams = useSearchParams();

  const status = (searchParams.get("status") || "unknown").toLowerCase();
  const ticketTitle = searchParams.get("ticketTitle") || "";
  const customerName = searchParams.get("customerName") || "";
  const orderRef = searchParams.get("orderRef") || "";
  const transactionId = searchParams.get("transactionId") || "";
  const responseCode = searchParams.get("responseCode") || "";
  const message = searchParams.get("message") || "";

  const logoUrl =
    "https://firebasestorage.googleapis.com/v0/b/studio-6122235520-97e51.firebasestorage.app/o/logos%2Fecooffice.png?alt=media&token=afb2c00c-2a3a-438d-a441-0360266a2729";

  const getStatusInfo = () => {
    switch (status) {
      case "success":
        return {
          icon: <CheckCircle className="h-16 w-16 text-green-500" />,
          title: "Sikeres fizetés!",
          description:
            "A fizetésed sikeresen megtörtént. Küldtünk egy visszaigazoló e-mailt, valamint egy “hogyan használd” útmutatót is hasznos információkkal a coworking terünkről.",
          bgColor: "bg-green-50",
          borderColor: "border-green-200",
        };
      case "fail":
        return {
          icon: <XCircle className="h-16 w-16 text-red-500" />,
          title: "Sikertelen fizetés",
          description:
            "A fizetés nem sikerült. Kérjük próbáld meg újra, vagy válassz másik fizetési módot.",
          bgColor: "bg-red-50",
          borderColor: "border-red-200",
        };
      case "timeout":
        return {
          icon: <Clock className="h-16 w-16 text-yellow-500" />,
          title: "Időtúllépés",
          description:
            "A fizetési folyamat időtúllépés miatt megszakadt. Kérjük indítsd el újra a fizetést.",
          bgColor: "bg-yellow-50",
          borderColor: "border-yellow-200",
        };
      case "cancel":
        return {
          icon: <AlertCircle className="h-16 w-16 text-gray-500" />,
          title: "Fizetés megszakítva",
          description: "A fizetést megszakítottad. Ha szeretnéd, bármikor újraindíthatod.",
          bgColor: "bg-gray-50",
          borderColor: "border-gray-200",
        };
      default:
        return {
          icon: <AlertCircle className="h-16 w-16 text-gray-500" />,
          title: "Ismeretlen állapot",
          description:
            message ||
            "Ismeretlen hiba történt. Kérjük próbáld meg később, vagy vedd fel velünk a kapcsolatot.",
          bgColor: "bg-gray-50",
          borderColor: "border-gray-200",
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-emerald-50">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gradient-to-br from-emerald-200/40 to-teal-200/40 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-gradient-to-br from-sky-200/40 to-blue-200/40 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto max-w-lg px-4 py-10">
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-slate-200/60 backdrop-blur">
            <img src={logoUrl} alt="Eco Office" className="h-20 w-auto sm:h-24" />
          </div>
          <p className="text-sm text-slate-600">Fizetés státusza</p>
        </div>

        <Card className={`${statusInfo.bgColor} ${statusInfo.borderColor} border-2` }>
          <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">{statusInfo.icon}</div>
            <CardTitle>{statusInfo.title}</CardTitle>
            <CardDescription>{statusInfo.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(ticketTitle || customerName || orderRef || transactionId || responseCode) && (
              <div className="space-y-2 rounded-xl bg-white p-4 text-sm shadow-sm ring-1 ring-slate-200/60">
                {ticketTitle && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Jegy</span>
                    <span className="text-right font-medium text-slate-900">{ticketTitle}</span>
                  </div>
                )}
                {customerName && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Név</span>
                    <span className="text-right font-medium text-slate-900">{customerName}</span>
                  </div>
                )}
                {orderRef && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Technikai azonosító</span>
                    <span className="break-all font-mono text-slate-900">{orderRef}</span>
                  </div>
                )}
                {transactionId && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Tranzakció azonosító</span>
                    <span className="break-all font-mono text-slate-900">{transactionId}</span>
                  </div>
                )}
                {responseCode !== "" && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Válaszkód</span>
                    <span className="break-all font-mono text-slate-900">{responseCode}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Vissza a főoldalra
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-md py-10">
          <Card>
            <CardContent className="py-10 text-center">
              Betöltés...
            </CardContent>
          </Card>
        </div>
      }
    >
      <PaymentResultContent />
    </Suspense>
  );
}
