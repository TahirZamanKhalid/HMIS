import React, { useEffect } from 'react';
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
    queryFn: () => api.get(`/lab/orders/${id}/results`).then(r => r.data.data),
    enabled: !!id,
  });

  const { register, handleSubmit, control, reset } = useForm<{ results: any[] }>({
    defaultValues: { results: [] },
  });

  const { fields } = useFieldArray({ control, name: 'results' });

  useEffect(() => {
    if (order?.items) {
      reset({
        results: order.items.map((item: any) => ({
          labOrderItemId: item.id,
          result: item.results?.[0]?.result || '',
          referenceRange: item.results?.[0]?.referenceRange || item.test?.normalRange || '',
          unit: item.results?.[0]?.unit || item.test?.unit || '',
          isAbnormal: item.results?.[0]?.isAbnormal || false,
          remarks: item.results?.[0]?.remarks || '',
        })),
      });
    }
  }, [order, reset]);

  const mutation = useMutation({
    mutationFn: (data: any) => api.post(`/lab/orders/${id}/results`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lab-orders'] });
      toast.success('Results saved');
      navigate('/laboratory/orders');
    },
    onError: () => toast.error('Failed to save results'),
  });

  if (isLoading) return <div className="flex justify-center py-12"><div className="spinner" /></div>;
  if (!order) return <div className="text-center py-12 text-gray-500">Order not found</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Enter Lab Results</h1>
        <p className="text-sm text-gray-500 mt-1">
          {order.patient?.firstName} {order.patient?.lastName} · {order.orderNumber}
        </p>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
        {fields.map((field, idx) => {
          const item = order.items?.[idx];
          return (
            <div key={field.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <input type="hidden" {...register(`results.${idx}.labOrderItemId`)} />
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">{item?.test?.name}</h3>
                <span className="text-xs text-gray-500">{item?.test?.sampleType}</span>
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
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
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
          );
        })}

        {fields.length === 0 && (
          <div className="text-center py-8 text-gray-500">No test items found for this order</div>
        )}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
          <button type="submit" disabled={mutation.isPending || fields.length === 0}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
            {mutation.isPending ? 'Saving...' : 'Save Results'}
          </button>
        </div>
      </form>
    </div>
  );
}
