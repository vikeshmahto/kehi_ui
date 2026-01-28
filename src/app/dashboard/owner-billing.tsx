// Owner - Billing Tab (overview, business-wise, invoice history, payment status)
'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Loader2 } from 'lucide-react';

export default function OwnerBillingPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [billing, setBilling] = useState<any>({
    overview: '',
    businesses: [],
    invoices: [],
  });

  useEffect(() => {
    // TODO: Fetch billing data from backend
    setTimeout(() => {
      setBilling({
        overview: '$12,000 this month',
        businesses: [
          { name: 'Acme Health', total: '$3,000', status: 'Paid' },
          { name: 'Beta Clinic', total: '$2,500', status: 'Pending' },
        ],
        invoices: [
          { id: 1, business: 'Acme Health', amount: '$1,000', date: '2026-01-01', status: 'Paid' },
          { id: 2, business: 'Beta Clinic', amount: '$1,200', date: '2026-01-10', status: 'Pending' },
        ],
      });
      setIsLoading(false);
    }, 500);
  }, []);

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold flex items-center gap-2"><BarChart3 className="w-6 h-6" /> Billing Overview</h2>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[20vh]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-lg font-semibold mb-2">Platform Billing</div>
            <div className="text-2xl font-bold text-blue-700">{billing.overview}</div>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-lg font-semibold mb-2">Business-wise Billing</div>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left">Business</th>
                  <th className="px-4 py-3 text-left">Total</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {billing.businesses.map((b: any, i: number) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-4 py-2">{b.name}</td>
                    <td className="px-4 py-2">{b.total}</td>
                    <td className="px-4 py-2">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <div className="text-lg font-semibold mb-2">Invoice History</div>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left">Invoice #</th>
                  <th className="px-4 py-3 text-left">Business</th>
                  <th className="px-4 py-3 text-left">Amount</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {billing.invoices.map((inv: any) => (
                  <tr key={inv.id} className="border-b last:border-0">
                    <td className="px-4 py-2">{inv.id}</td>
                    <td className="px-4 py-2">{inv.business}</td>
                    <td className="px-4 py-2">{inv.amount}</td>
                    <td className="px-4 py-2">{inv.date}</td>
                    <td className="px-4 py-2">{inv.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
