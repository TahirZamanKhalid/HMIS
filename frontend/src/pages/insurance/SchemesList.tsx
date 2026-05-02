import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import toast from 'react-hot-toast';

export default function SchemesList() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { register, handleSubmit, reset } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['insurance-schemes'],
    queryFn: () => api.get('/insurance/schemes').then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: (d: any) => editing
      ? api.put(`/insurance/schemes/${editing.id}`, d)
      : api.post('/insurance/schemes', d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['insurance-schemes'] });
      setShowModal(false); reset(); setEditing(null);
      toast.success(editing ? 'Scheme updated' : 'Scheme created');
    },
    onError: () => toast.error('Operation failed'),
  });

  const openEdit = (s: any) => { setEditing(s); reset({ ...s, coveragePercentage: Number(s.coveragePercentage) }); setShowModal(true); };

  const typeColors: Record<string, string> = {
    NHIF: 'bg-blue-100 text-blue-700',
    PRIVATE: 'bg-purple-100 text-purple-700',
    GOVERNMENT: 'bg-green-100 text-green-700',
    DONOR: 'bg-orange-100 text-orange-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Insurance Schemes</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.schemes?.length ?? 0} schemes registered</p>
        </div>
        <button onClick={() => { setEditing(null); reset({}); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Scheme
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 flex justify-center py-12"><div className="spinner" /></div>
        ) : data?.schemes?.map((scheme: any) => (
          <div key={scheme.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary-600" />
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[scheme.type]}`}>{scheme.type}</span>
              </div>
              <button onClick={() => openEdit(scheme)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <Edit2 className="h-4 w-4" />
              </button>
            </div>
            <h3 className="font-semibold text-gray-900">{scheme.name}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Code: {scheme.code}</p>
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Coverage</span>
                <span className="font-semibold text-green-600">{scheme.coveragePercentage}%</span>
              </div>
              {scheme.contactEmail && (
                <p className="text-xs text-gray-500 mt-1">{scheme.contactEmail}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{editing ? 'Edit Scheme' : 'Add Scheme'}</h2>
            <form onSubmit={handleSubmit(d => mutation.mutate({ ...d, coveragePercentage: Number(d.coveragePercentage) }))} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input {...register('name', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input {...register('code', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select {...register('type', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select</option>
                    {['NHIF', 'PRIVATE', 'GOVERNMENT', 'DONOR'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Coverage % *</label>
                  <input type="number" min="0" max="100" {...register('coveragePercentage', { required: true })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                  <input type="email" {...register('contactEmail')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                  <input {...register('contactPhone')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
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
