import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Building2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../lib/api';
import toast from 'react-hot-toast';

export default function FacilityManagement() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { register, handleSubmit, reset } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['facilities'],
    queryFn: () => api.get('/facilities').then(r => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: (d: any) => editing
      ? api.put(`/facilities/${editing.id}`, d)
      : api.post('/facilities', d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['facilities'] });
      setShowModal(false); reset(); setEditing(null);
      toast.success(editing ? 'Facility updated' : 'Facility created');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Operation failed'),
  });

  const typeColors: Record<string, string> = {
    HOSPITAL: 'bg-blue-100 text-blue-700',
    CLINIC: 'bg-green-100 text-green-700',
    HEALTH_CENTER: 'bg-purple-100 text-purple-700',
    DISPENSARY: 'bg-orange-100 text-orange-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Facility Management</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.facilities?.length ?? 0} facilities registered</p>
        </div>
        <button onClick={() => { setEditing(null); reset({}); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="h-4 w-4" /> Add Facility
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 flex justify-center py-12"><div className="spinner" /></div>
        ) : data?.facilities?.map((facility: any) => (
          <div key={facility.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-primary-50 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-primary-600" />
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[facility.type] || 'bg-gray-100 text-gray-700'}`}>
                  {facility.type}
                </span>
              </div>
              <button onClick={() => { setEditing(facility); reset(facility); setShowModal(true); }}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <Edit2 className="h-4 w-4" />
              </button>
            </div>
            <h3 className="font-semibold text-gray-900">{facility.name}</h3>
            {facility.code && <p className="text-xs text-gray-500 font-mono mt-0.5">{facility.code}</p>}
            {facility.address && <p className="text-sm text-gray-500 mt-2">{facility.address}</p>}
            <div className="mt-3 pt-3 border-t border-gray-100 flex gap-4 text-xs text-gray-500">
              <span>{facility._count?.users ?? 0} staff</span>
              <span>{facility._count?.wards ?? 0} wards</span>
              <span>{facility._count?.departments ?? 0} depts</span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{editing ? 'Edit Facility' : 'Add Facility'}</h2>
            <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input {...register('name', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                  <input {...register('code')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select {...register('type', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select</option>
                    {['HOSPITAL', 'CLINIC', 'HEALTH_CENTER', 'DISPENSARY'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input {...register('address')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input {...register('phone')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" {...register('email')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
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
