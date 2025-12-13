'use client';

import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Clock, AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

function PaymentResultContent() {
  const searchParams = useSearchParams();
  
  const status = (searchParams.get('status') || 'unknown').toLowerCase();
  const orderRef = searchParams.get('orderRef') || '';
  const transactionId = searchParams.get('transactionId') || '';
  const responseCode = searchParams.get('responseCode') || '';
  const message = searchParams.get('message') || '';

  const getStatusInfo = () => {
    switch (status) {
      case 'success':
        return {
          icon: <CheckCircle className="h-16 w-16 text-green-500" />,
          title: 'Payment Successful!',
          description: 'Your payment has been processed successfully.',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
        };
      case 'fail':
        return {
          icon: <XCircle className="h-16 w-16 text-red-500" />,
          title: 'Payment Failed',
          description: 'Your payment could not be processed. Please try again.',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
        };
      case 'timeout':
        return {
          icon: <Clock className="h-16 w-16 text-yellow-500" />,
          title: 'Payment Timeout',
          description: 'The payment session has expired. Please try again.',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
        };
      case 'cancel':
        return {
          icon: <AlertCircle className="h-16 w-16 text-gray-500" />,
          title: 'Payment Cancelled',
          description: 'You have cancelled the payment.',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
        };
      default:
        return {
          icon: <AlertCircle className="h-16 w-16 text-gray-500" />,
          title: 'Unknown Status',
          description: message || 'An unknown error occurred.',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="container mx-auto py-10 max-w-md">
      <Card className={`${statusInfo.bgColor} ${statusInfo.borderColor} border-2`}>
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {statusInfo.icon}
          </div>
          <CardTitle>{statusInfo.title}</CardTitle>
          <CardDescription>{statusInfo.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(orderRef || transactionId) && (
            <div className="bg-white p-4 rounded-lg space-y-2 text-sm">
              {orderRef && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order Reference:</span>
                  <span className="font-mono">{orderRef}</span>
                </div>
              )}
              {transactionId && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transaction ID:</span>
                  <span className="font-mono">{transactionId}</span>
                </div>
              )}
              {responseCode && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Response Code:</span>
                  <span className="font-mono">{responseCode}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <Button asChild variant="outline" className="flex-1">
              <Link href="/payment/test">
                <ArrowLeft className="mr-2 h-4 w-4" />
                New Payment
              </Link>
            </Button>
            <Button asChild className="flex-1">
              <Link href="/">
                Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto py-10 max-w-md">
        <Card>
          <CardContent className="py-10 text-center">
            Loading payment result...
          </CardContent>
        </Card>
      </div>
    }>
      <PaymentResultContent />
    </Suspense>
  );
}
