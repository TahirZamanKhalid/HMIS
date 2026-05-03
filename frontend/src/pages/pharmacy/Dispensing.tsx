import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Clock, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function Dispensing() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['pending-prescriptions', search],
    queryFn: () => api.get('/pharmacy/prescriptions/pending', { params: { search } }).then(r => r.data.data),
  });

  const dispense = useMutation({
    mutationFn: ({ prescriptionId, items }: { prescriptionId: string; items: any[] }) =>
      api.post('/pharmacy/dispensing', { prescriptionId, items }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pending-prescriptions'] });
      setSelected(null);
      toast.success('Prescription dispensed');
    },
    onError: () => toast.error('Dispensing failed'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dispensing</h1>
        <p className="text-sm text-gray-500 mt-1">Process pending prescriptions</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by patient or prescription..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-500" />
            <h3 className="font-semibold text-gray-900">Pending Prescriptions</h3>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-12"><div className="spinner" /></div>
          ) : data?.prescriptions?.length === 0 ? (
            <div className="text-center py-12 text-gray-500">No pending prescriptions</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {data?.prescriptions?.map((rx: any) => (
                <button key={rx.id} onClick={() => setSelected(rx)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${selected?.id === rx.id ? 'bg-primary-50 border-l-2 border-primary-500' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{rx.patient?.firstName} {rx.patient?.lastName}</p>
                      <p className="text-xs text-gray-500">{rx.patient?.patientId} · {formatDate(rx.createdAt)}</p>
                    </div>
                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">{rx.items?.length} items</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {selected ? (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Prescription Items</h3>
              <button onClick={() => dispense.mutate({ prescriptionId: selected.id, items: selected.items.map((i: any) => ({ itemId: i.id, dispensedQuantity: i.quantity })) })}
                disabled={dispense.isPending}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
                <CheckCircle className="h-4 w-4" />
                {dispense.isPending ? 'Processing...' : 'Dispense All'}
              </button>
            </div>
            <div className="space-y-3">
              {selected.items?.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.drug?.name}</p>
                    <p className="text-xs text-gray-500">{item.dosage} · {item.frequency} · {item.duration} days</p>
                  </div>
                  <span className="text-sm font-medium text-gray-700">Qty: {item.quantity}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                <strong>Doctor:</strong> {selected.doctor?.firstName} {selected.doctor?.lastName}
                {selected.notes && <> · <strong>Notes:</strong> {selected.notes}</>}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 min-h-48">
            <p className="text-sm">Select a prescription to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
