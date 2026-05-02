import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { api } from '../../lib/api';
import toast from 'react-hot-toast';

export default function LabResults() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['lab-order', id],
    queryFn: () => api.get(`/laboratory/orders/${id}/results`).then(r => r.data.data),
    enabled: !!id,
  });

  const { register, handleSubmit, control } = useForm({
    defaultValues: {
      results: order?.items?.map((item: any) => ({
        labOrderItemId: item.id,
        result: item.results?.[0]?.result || '',
        referenceRange: item.test?.normalRange || '',
        unit: item.test?.unit || '',
        isAbnormal: false,
        remarks: '',
      })) || [],
    },
  });

  const { fields } = useFieldArray({ control, name: 'results' });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post(`/laboratory/orders/${id}/results`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lab-orders'] }); toast.success('Results saved'); navigate('/laboratory/orders'); },
    onError: () => toast.error('Failed to save results'),
  });

  if (isLoading) return <div className="flex justify-center py-12"><div className="spinner" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Enter Lab Results</h1>
        <p className="text-sm text-gray-500 mt-1">
          {order?.patient?.firstName} {order?.patient?.lastName} · {order?.orderNumber}
        </p>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
        {order?.items?.map((item: any, idx: number) => (
          <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <input type="hidden" {...register(`results.${idx}.labOrderItemId`)} value={item.id} />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">{item.test?.name}</h3>
              <span className="text-xs text-gray-500">{item.test?.sampleType}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Result *</label>
                <input {...register(`results.${idx}.result`, { required: true })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Enter result" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reference Range</label>
                <input {...register(`results.${idx}.referenceRange`)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                <input {...register(`results.${idx}.unit`)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" {...register(`results.${idx}.isAbnormal`)} className="rounded" />
                  <span className="text-red-600 font-medium">Abnormal</span>
                </label>
              </div>
              <div className="col-span-2 md:col-span-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                <input {...register(`results.${idx}.remarks`)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
          </div>
        ))}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
          <button type="submit" disabled={mutation.isPending}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
            {mutation.isPending ? 'Saving...' : 'Save Results'}
          </button>
        </div>
      </form>
    </div>
  );
}
