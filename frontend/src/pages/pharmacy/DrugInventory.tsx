import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, AlertTriangle, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function DrugInventory() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', search],
    queryFn: () => api.get('/pharmacy/inventory', { params: { search, limit: 50 } }).then(r => r.data.data),
  });

  const { data: drugsData } = useQuery({
    queryKey: ['drugs-simple'],
    queryFn: () => api.get('/pharmacy/drugs', { params: { limit: 200 } }).then(r => r.data.data),
  });

  const { data: facilitiesData } = useQuery({
    queryKey: ['facilities-list'],
    queryFn: () => api.get('/facilities').then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: (d: any) => api.post('/pharmacy/inventory', d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      setShowModal(false);
      reset();
      toast.success('Stock added');
    },
    onError: () => toast.error('Failed to add stock'),
  });

  const isExpiringSoon = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    return d > now && (d.getTime() - now.getTime()) < 30 * 24 * 60 * 60 * 1000;
  };

  const isExpired = (date: string) => new Date(date) < new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Drug Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">Batch and expiry tracking</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Stock
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by drug name..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Drug', 'Batch No', 'Quantity', 'Selling Price', 'Expiry Date', 'Supplier', 'Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.inventory?.map((item: any) => {
                const expired = isExpired(item.expiryDate);
                const expiring = !expired && isExpiringSoon(item.expiryDate);
                const low = item.isLowStock;
                return (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.drug?.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.batchNumber}</td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-medium ${low ? 'text-red-600' : 'text-gray-900'}`}>
                        {item.quantity} {item.drug?.unit}
                        {low && <AlertTriangle className="inline h-3.5 w-3.5 ml-1 text-red-500" />}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {Number(item.sellingPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(item.expiryDate)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.supplier || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        expired ? 'bg-red-100 text-red-700' :
                        expiring ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {expired ? 'Expired' : expiring ? 'Expiring Soon' : 'OK'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!data?.inventory?.length && (
                <tr><td colSpan={7} className="text-center py-8 text-gray-500 text-sm">No inventory records</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Stock</h2>
            <form onSubmit={handleSubmit(d => mutation.mutate({
              ...d,
              quantity: Number(d.quantity),
              unitCost: Number(d.unitCost),
              sellingPrice: Number(d.sellingPrice),
            }))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Drug *</label>
                  <select {...register('drugId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select drug</option>
                    {drugsData?.drugs?.map((d: any) => <option key={d.id} value={d.id}>{d.name} ({d.strength})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Facility *</label>
                  <select {...register('facilityId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select facility</option>
                    {facilitiesData?.facilities?.map((f: any) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number *</label>
                  <input {...register('batchNumber', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                  <input type="number" min="1" {...register('quantity', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date *</label>
                  <input type="date" {...register('expiryDate', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit Cost *</label>
                  <input type="number" step="0.01" {...register('unitCost', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price *</label>
                  <input type="number" step="0.01" {...register('sellingPrice', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
                  <input {...register('supplier')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); reset(); }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
                <button type="submit" disabled={mutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                  {mutation.isPending ? 'Saving...' : 'Add Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
