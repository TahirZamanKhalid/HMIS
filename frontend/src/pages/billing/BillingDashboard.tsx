import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { DollarSign, FileText, Clock, TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';

export default function BillingDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['billing-stats'],
    queryFn: () => api.get('/billing/dashboard').then(r => r.data.data),
  });

  const cards = [
    { label: 'Total Invoices', value: stats?.totalInvoices ?? '-', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50', format: false },
    { label: 'Pending Invoices', value: stats?.pendingInvoices ?? '-', icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50', format: false },
    { label: 'Today\'s Revenue', value: stats?.todayRevenue ?? 0, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50', format: true },
    { label: 'Month Revenue', value: stats?.monthRevenue ?? 0, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50', format: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="text-sm text-gray-500 mt-1">Invoice and payment management</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg ${c.bg}`}>
                <c.icon className={`h-5 w-5 ${c.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {c.format ? formatCurrency(Number(c.value)) : c.value}
                </p>
                <p className="text-sm text-gray-500">{c.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link to="/billing/invoices" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <FileText className="h-8 w-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Invoices</h3>
          <p className="text-sm text-gray-500 mt-1">View and manage all patient invoices</p>
        </Link>
        <Link to="/billing/invoices/new" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <DollarSign className="h-8 w-8 text-green-600 mb-3" />
          <h3 className="font-semibold text-gray-900">New Invoice</h3>
          <p className="text-sm text-gray-500 mt-1">Create a new invoice for a patient</p>
        </Link>
      </div>
    </div>
  );
}
