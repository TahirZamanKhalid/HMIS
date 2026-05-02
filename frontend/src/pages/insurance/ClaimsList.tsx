import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import { formatDate, formatCurrency } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function ClaimsList() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['insurance-claims', statusFilter],
    queryFn: () => api.get('/insurance/claims', { params: { status: statusFilter || undefined, limit: 50 } }).then(r => r.data.data),
  });

  const { data: schemes } = useQuery({
    queryKey: ['insurance-schemes'],
    queryFn: () => api.get('/insurance/schemes').then(r => r.data.data),
  });

  const submit = useMutation({
    mutationFn: (d: any) => api.post('/insurance/claims', d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['insurance-claims'] }); setShowModal(false); reset(); toast.success('Claim submitted'); },
    onError: () => toast.error('Failed to submit claim'),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/insurance/claims/${id}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['insurance-claims'] }); toast.success('Status updated'); },
    onError: () => toast.error('Failed to update status'),
  });

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    SUBMITTED: 'bg-blue-100 text-blue-700',
    APPROVED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    PAID: 'bg-emerald-100 text-emerald-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Insurance Claims</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.meta?.total ?? 0} total claims</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Submit Claim
        </button>
      </div>

      <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm">
        <option value="">All Status</option>
        {['PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PAID'].map(s => <option key={s} value={s}>{s}</option>)}
      </select>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Claim #', 'Patient', 'Scheme', 'Claimed', 'Approved', 'Status', 'Submitted', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.claims?.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">{c.claimNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{c.patient?.firstName} {c.patient?.lastName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.scheme?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{formatCurrency(c.claimedAmount)}</td>
                  <td className="px-4 py-3 text-sm text-green-600">{c.approvedAmount ? formatCurrency(c.approvedAmount) : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[c.status] || 'bg-gray-100 text-gray-700'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatDate(c.submittedAt)}</td>
                  <td className="px-4 py-3">
                    {c.status === 'PENDING' && (
                      <button onClick={() => updateStatus.mutate({ id: c.id, status: 'SUBMITTED' })}
                        className="text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700">Submit</button>
                    )}
                    {c.status === 'SUBMITTED' && (
                      <div className="flex gap-1">
                        <button onClick={() => updateStatus.mutate({ id: c.id, status: 'APPROVED' })}
                          className="text-xs bg-green-600 text-white px-2 py-1.5 rounded-lg">Approve</button>
                        <button onClick={() => updateStatus.mutate({ id: c.id, status: 'REJECTED' })}
                          className="text-xs bg-red-600 text-white px-2 py-1.5 rounded-lg">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Submit Claim</h2>
            <form onSubmit={handleSubmit(d => submit.mutate(d))} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Invoice ID *</label>
                <input {...register('invoiceId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID *</label>
                <input {...register('patientId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Insurance Scheme *</label>
                <select {...register('schemeId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select scheme</option>
                  {schemes?.schemes?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea {...register('notes')} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); reset(); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
                <button type="submit" disabled={submit.isPending} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                  {submit.isPending ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
