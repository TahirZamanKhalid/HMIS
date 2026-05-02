import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import toast from 'react-hot-toast';

const ITEM_TYPES = ['CONSULTATION', 'PROCEDURE', 'MEDICATION', 'LAB_TEST', 'BED_CHARGE', 'NURSING_CHARGE', 'OTHER'];

export default function InvoiceForm() {
  const navigate = useNavigate();
  const { register, handleSubmit, watch, control, formState: { errors } } = useForm({
    defaultValues: {
      visitType: 'OPD',
      items: [{ itemType: 'CONSULTATION', description: '', quantity: 1, unitPrice: 0, discount: 0 }],
      discount: 0,
      taxAmount: 0,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const items = watch('items');
  const discount = watch('discount') || 0;
  const taxAmount = watch('taxAmount') || 0;

  const subtotal = items.reduce((sum: number, item: any) => {
    return sum + ((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) - (Number(item.discount) || 0));
  }, 0);
  const total = subtotal - Number(discount) + Number(taxAmount);

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/billing/invoices', {
      ...data,
      discount: Number(data.discount),
      taxAmount: Number(data.taxAmount),
      items: data.items.map((i: any) => ({
        ...i,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        discount: Number(i.discount) || 0,
      })),
    }),
    onSuccess: (res) => {
      toast.success('Invoice created');
      navigate(`/billing/invoices/${res.data.data.id}`);
    },
    onError: () => toast.error('Failed to create invoice'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">New Invoice</h1>
        <p className="text-sm text-gray-500 mt-1">Create a new patient invoice</p>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Patient & Visit Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID *</label>
              <input {...register('patientId', { required: true })} placeholder="PAT-2024-000001 or UUID"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Facility ID *</label>
              <input {...register('facilityId', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Visit Type *</label>
              <select {...register('visitType')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                {['OPD', 'IPD', 'EMERGENCY'].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input type="date" {...register('dueDate')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input {...register('notes')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Invoice Items</h3>
            <button type="button" onClick={() => append({ itemType: 'OTHER', description: '', quantity: 1, unitPrice: 0, discount: 0 })}
              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, idx) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-2">
                  {idx === 0 && <label className="block text-xs text-gray-500 mb-1">Type</label>}
                  <select {...register(`items.${idx}.itemType`)} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm">
                    {ITEM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-4">
                  {idx === 0 && <label className="block text-xs text-gray-500 mb-1">Description *</label>}
                  <input {...register(`items.${idx}.description`, { required: true })} placeholder="Description"
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
                </div>
                <div className="col-span-1">
                  {idx === 0 && <label className="block text-xs text-gray-500 mb-1">Qty</label>}
                  <input type="number" min="1" {...register(`items.${idx}.quantity`, { valueAsNumber: true })}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
                </div>
                <div className="col-span-2">
                  {idx === 0 && <label className="block text-xs text-gray-500 mb-1">Unit Price</label>}
                  <input type="number" step="0.01" {...register(`items.${idx}.unitPrice`, { valueAsNumber: true })}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
                </div>
                <div className="col-span-2">
                  {idx === 0 && <label className="block text-xs text-gray-500 mb-1">Discount</label>}
                  <input type="number" step="0.01" {...register(`items.${idx}.discount`, { valueAsNumber: true })}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm" />
                </div>
                <div className="col-span-1 flex items-end justify-end">
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(idx)} className="p-2 text-red-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-4">
            <div className="flex justify-end">
              <div className="w-64 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Discount</span>
                  <input type="number" step="0.01" {...register('discount', { valueAsNumber: true })}
                    className="w-28 border border-gray-300 rounded px-2 py-1 text-sm text-right" />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Tax</span>
                  <input type="number" step="0.01" {...register('taxAmount', { valueAsNumber: true })}
                    className="w-28 border border-gray-300 rounded px-2 py-1 text-sm text-right" />
                </div>
                <div className="flex justify-between font-semibold text-gray-900 pt-2 border-t border-gray-200">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium">Cancel</button>
          <button type="submit" disabled={mutation.isPending} className="px-6 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
            {mutation.isPending ? 'Creating...' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
