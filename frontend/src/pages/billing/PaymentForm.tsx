import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function PaymentForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: invoice } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.get(`/billing/invoices/${id}`).then(r => r.data.data),
    enabled: !!id,
  });

  const { register, handleSubmit, formState: { errors } } = useForm();

  const mutation = useMutation({
    mutationFn: (data: any) => api.post(`/billing/invoices/${id}/payments`, {
      ...data,
      amount: Number(data.amount),
      patientId: invoice?.patient?.id,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoice', id] });
      toast.success('Payment recorded');
      navigate(`/billing/invoices/${id}`);
    },
    onError: () => toast.error('Payment failed'),
  });

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Record Payment</h1>
        {invoice && (
          <p className="text-sm text-gray-500 mt-1">
            Invoice {invoice.invoiceNumber} · Balance: {formatCurrency(invoice.balanceAmount)}
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        {invoice && (
          <div className="grid grid-cols-3 gap-4 mb-5 pb-4 border-b border-gray-100 text-sm">
            <div>
              <p className="text-gray-500">Total</p>
              <p className="font-semibold text-gray-900">{formatCurrency(invoice.totalAmount)}</p>
            </div>
            <div>
              <p className="text-gray-500">Paid</p>
              <p className="font-semibold text-green-600">{formatCurrency(invoice.paidAmount)}</p>
            </div>
            <div>
              <p className="text-gray-500">Balance</p>
              <p className="font-semibold text-red-600">{formatCurrency(invoice.balanceAmount)}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
            <input type="number" step="0.01" {...register('amount', { required: true, valueAsNumber: true })}
              max={invoice?.balanceAmount}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
            <select {...register('paymentMethod', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">Select method</option>
              {['CASH', 'CARD', 'MOBILE_MONEY', 'INSURANCE', 'CHEQUE', 'BANK_TRANSFER'].map(m => (
                <option key={m} value={m}>{m.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reference Number</label>
            <input {...register('referenceNumber')} placeholder="Transaction / cheque number"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <input {...register('notes')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              {mutation.isPending ? 'Processing...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
