import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Search, Eye } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatCurrency } from '../../lib/utils';

export default function InvoiceList() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', search, status, page],
    queryFn: () => api.get('/billing/invoices', { params: { search, status: status || undefined, page, limit: 20 } }).then(r => r.data.data),
  });

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    PARTIALLY_PAID: 'bg-blue-100 text-blue-700',
    PAID: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
    OVERDUE: 'bg-red-100 text-red-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.meta?.total ?? 0} invoices</p>
        </div>
        <Link to="/billing/invoices/new"
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> New Invoice
        </Link>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by patient or invoice number..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm" />
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm">
          <option value="">All Status</option>
          {['PENDING', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'OVERDUE'].map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Invoice #', 'Patient', 'Type', 'Total', 'Paid', 'Balance', 'Status', 'Date', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.invoices?.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">{inv.patient?.firstName} {inv.patient?.lastName}</p>
                    <p className="text-xs text-gray-500">{inv.patient?.patientId}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{inv.visitType}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{formatCurrency(inv.totalAmount)}</td>
                  <td className="px-4 py-3 text-sm text-green-600">{formatCurrency(inv.paidAmount)}</td>
                  <td className="px-4 py-3 text-sm text-red-600">{formatCurrency(inv.balanceAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[inv.status] || 'bg-gray-100 text-gray-700'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatDate(inv.invoiceDate)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/billing/invoices/${inv.id}`} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 inline-flex">
                      <Eye className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
