import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function LabTestCatalog() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { register, handleSubmit, reset } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['lab-tests', search],
    queryFn: () => api.get('/lab/tests', { params: { search, limit: 100 } }).then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: (d: any) => editing
      ? api.put(`/lab/tests/${editing.id}`, d)
      : api.post('/lab/tests', d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lab-tests'] });
      setShowModal(false); reset(); setEditing(null);
      toast.success(editing ? 'Test updated' : 'Test created');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Operation failed'),
  });

  const openEdit = (test: any) => {
    setEditing(test);
    reset({ ...test, price: Number(test.price), turnaroundHours: test.turnaroundHours || '' });
    setShowModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lab Test Catalog</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.tests?.length ?? 0} tests available</p>
        </div>
        <button onClick={() => { setEditing(null); reset({}); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Test
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tests..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Code', 'Name', 'Category', 'Sample Type', 'Normal Range', 'Price', 'TAT (hrs)', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.tests?.map((test: any) => (
                <tr key={test.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-mono text-gray-700">{test.code}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{test.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{test.category}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{test.sampleType}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{test.normalRange || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatCurrency(test.price)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{test.turnaroundHours || '-'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(test)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {!data?.tests?.length && (
                <tr><td colSpan={8} className="text-center py-8 text-gray-500 text-sm">No tests in catalog</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{editing ? 'Edit Test' : 'Add Test'}</h2>
            <form onSubmit={handleSubmit(d => mutation.mutate({
              ...d,
              price: Number(d.price),
              turnaroundHours: d.turnaroundHours ? Number(d.turnaroundHours) : undefined,
            }))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Test Name *</label>
                  <input {...register('name', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input {...register('code', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <input {...register('category', { required: true })} placeholder="e.g. Hematology" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sample Type *</label>
                  <input {...register('sampleType', { required: true })} placeholder="e.g. Blood, Urine" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price *</label>
                  <input type="number" step="0.01" {...register('price', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Turnaround (hrs)</label>
                  <input type="number" {...register('turnaroundHours')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Normal Range</label>
                  <input {...register('normalRange')} placeholder="e.g. 4.5-11.0" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                  <input {...register('unit')} placeholder="e.g. x10³/µL" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); setEditing(null); reset(); }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
                <button type="submit" disabled={mutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                  {mutation.isPending ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
