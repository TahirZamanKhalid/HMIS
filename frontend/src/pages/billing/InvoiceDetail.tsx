import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, DollarSign, Printer, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatCurrency } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.get(`/billing/invoices/${id}`).then(r => r.data.data),
    enabled: !!id,
  });

  const cancel = useMutation({
    mutationFn: () => api.patch(`/billing/invoices/${id}/cancel`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoice', id] }); toast.success('Invoice cancelled'); },
    onError: () => toast.error('Failed to cancel invoice'),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="spinner" /></div>;
  if (!invoice) return null;

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    PARTIALLY_PAID: 'bg-blue-100 text-blue-700',
    PAID: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
    OVERDUE: 'bg-red-100 text-red-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/billing/invoices" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">Invoice {invoice.invoiceNumber}</h1>
          <p className="text-sm text-gray-500">{formatDate(invoice.invoiceDate)}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[invoice.status] || 'bg-gray-100 text-gray-700'}`}>
          {invoice.status}
        </span>
        <div className="flex gap-2">
          {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
            <Link to={`/billing/invoices/${id}/payment`}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700">
              <DollarSign className="h-4 w-4" /> Record Payment
            </Link>
          )}
          <button onClick={() => window.print()} className="flex items-center gap-2 border border-gray-300 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
            <Printer className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Invoice Items</h3>
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>{['Description', 'Type', 'Qty', 'Unit Price', 'Discount', 'Amount'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoice.items?.map((item: any) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 text-sm text-gray-900">{item.description}</td>
                    <td className="px-3 py-2 text-xs text-gray-500">{item.itemType}</td>
                    <td className="px-3 py-2 text-sm text-gray-700">{item.quantity}</td>
                    <td className="px-3 py-2 text-sm text-gray-700">{formatCurrency(item.unitPrice)}</td>
                    <td className="px-3 py-2 text-sm text-gray-500">{item.discount ? formatCurrency(item.discount) : '-'}</td>
                    <td className="px-3 py-2 text-sm font-medium text-gray-900">{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
              <div className="w-64 space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span><span>{formatCurrency(invoice.subtotal)}</span>
                </div>
                {Number(invoice.discount) > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Discount</span><span>-{formatCurrency(invoice.discount)}</span>
                  </div>
                )}
                {Number(invoice.taxAmount) > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Tax</span><span>{formatCurrency(invoice.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-200 text-base">
                  <span>Total</span><span>{formatCurrency(invoice.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>Paid</span><span>{formatCurrency(invoice.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-red-600 font-semibold">
                  <span>Balance</span><span>{formatCurrency(invoice.balanceAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {invoice.payments?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Payment History</h3>
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>{['Date', 'Method', 'Amount', 'Reference', 'Received By'].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.payments.map((p: any) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 text-sm text-gray-600">{formatDate(p.paymentDate)}</td>
                      <td className="px-3 py-2 text-sm text-gray-600">{p.paymentMethod}</td>
                      <td className="px-3 py-2 text-sm font-medium text-green-600">{formatCurrency(p.amount)}</td>
                      <td className="px-3 py-2 text-sm text-gray-500">{p.referenceNumber || '-'}</td>
                      <td className="px-3 py-2 text-sm text-gray-600">{p.receiver?.firstName} {p.receiver?.lastName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Patient</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <Link to={`/patients/${invoice.patient?.id}`} className="font-medium text-primary-600 hover:underline">
                  {invoice.patient?.firstName} {invoice.patient?.lastName}
                </Link>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">ID</span>
                <span className="font-medium">{invoice.patient?.patientId}</span>
              </div>
              {invoice.patient?.phone && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Phone</span>
                  <span>{invoice.patient.phone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Visit Type</span>
                <span className="font-medium">{invoice.visitType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Facility</span>
                <span className="font-medium">{invoice.facility?.name}</span>
              </div>
              {invoice.dueDate && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Due Date</span>
                  <span className="font-medium">{formatDate(invoice.dueDate)}</span>
                </div>
              )}
            </div>
          </div>

          {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
            <button onClick={() => { if (confirm('Cancel this invoice?')) cancel.mutate(); }}
              disabled={cancel.isPending}
              className="w-full flex items-center justify-center gap-2 border border-red-300 text-red-600 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-red-50 disabled:opacity-50">
              <XCircle className="h-4 w-4" />
              {cancel.isPending ? 'Cancelling...' : 'Cancel Invoice'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
