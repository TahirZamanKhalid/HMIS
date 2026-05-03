import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import toast from 'react-hot-toast';

export default function DrugCatalog() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { register, handleSubmit, reset } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['drugs', search],
    queryFn: () => api.get('/pharmacy/drugs', { params: { search, limit: 50 } }).then(r => r.data.data),
  });

  const { data: categories } = useQuery({
    queryKey: ['drug-categories'],
    queryFn: () => api.get('/pharmacy/categories').then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: (d: any) => editing
      ? api.put(`/pharmacy/drugs/${editing.id}`, d)
      : api.post('/pharmacy/drugs', d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drugs'] });
      setShowModal(false); reset(); setEditing(null);
      toast.success(editing ? 'Drug updated' : 'Drug created');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Operation failed'),
  });

  const openEdit = (drug: any) => { setEditing(drug); reset(drug); setShowModal(true); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Drug Catalog</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.drugs?.length ?? 0} drugs registered</p>
        </div>
        <button onClick={() => { setEditing(null); reset({}); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Drug
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search drugs..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Name', 'Generic Name', 'Category', 'Form', 'Strength', 'Unit', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.drugs?.map((drug: any) => (
                <tr key={drug.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{drug.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{drug.genericName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{drug.category?.name || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{drug.form}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{drug.strength}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{drug.unit}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(drug)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {!data?.drugs?.length && (
                <tr><td colSpan={7} className="text-center py-8 text-gray-500 text-sm">No drugs registered yet</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{editing ? 'Edit Drug' : 'Add Drug'}</h2>
            <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input {...register('name', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Generic Name *</label>
                  <input {...register('genericName', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Form *</label>
                  <select {...register('form', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select form</option>
                    {['TABLET', 'CAPSULE', 'SYRUP', 'INJECTION', 'CREAM', 'DROPS', 'INHALER', 'SUPPOSITORY'].map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Strength *</label>
                  <input {...register('strength', { required: true })} placeholder="e.g. 500mg" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit *</label>
                  <input {...register('unit', { required: true })} placeholder="e.g. tablets, ml" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select {...register('categoryId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select category</option>
                    {categories?.categories?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Brand Name</label>
                  <input {...register('brandName')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input type="checkbox" {...register('isControlled')} id="isControlled" className="rounded" />
                  <label htmlFor="isControlled" className="text-sm text-gray-700">Controlled substance</label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea {...register('description')} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); setEditing(null); reset(); }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700">Cancel</button>
                <button type="submit" disabled={mutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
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
