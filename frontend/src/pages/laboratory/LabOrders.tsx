import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Search, CheckCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function LabOrders() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['lab-orders', search, statusFilter],
    queryFn: () => api.get('/laboratory/orders', { params: { search, status: statusFilter || undefined, limit: 50 } }).then(r => r.data.data),
  });

  const collect = useMutation({
    mutationFn: (id: string) => api.post(`/laboratory/orders/${id}/collect`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lab-orders'] }); toast.success('Sample marked as collected'); },
    onError: () => toast.error('Operation failed'),
  });

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    SAMPLE_COLLECTED: 'bg-blue-100 text-blue-700',
    IN_PROGRESS: 'bg-purple-100 text-purple-700',
    COMPLETED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Lab Orders</h1>
        <p className="text-sm text-gray-500 mt-1">{data?.meta?.total ?? 0} total orders</p>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by patient..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm">
          <option value="">All Status</option>
          {['PENDING', 'SAMPLE_COLLECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>{['Patient', 'Tests', 'Priority', 'Status', 'Ordered', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.orders?.map((order: any) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">{order.patient?.firstName} {order.patient?.lastName}</p>
                    <p className="text-xs text-gray-500">{order.patient?.patientId}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {order.items?.slice(0, 2).map((item: any) => (
                        <span key={item.id} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{item.test?.name}</span>
                      ))}
                      {order.items?.length > 2 && <span className="text-xs text-gray-500">+{order.items.length - 2}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      order.priority === 'STAT' ? 'bg-red-100 text-red-700' :
                      order.priority === 'URGENT' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>{order.priority || 'ROUTINE'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-700'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-3">
                    {order.status === 'PENDING' && (
                      <button onClick={() => collect.mutate(order.id)}
                        className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-blue-700">
                        <FlaskConical className="h-3.5 w-3.5" /> Collect
                      </button>
                    )}
                    {order.status === 'SAMPLE_COLLECTED' && (
                      <a href={`/laboratory/results/${order.id}`} className="flex items-center gap-1 text-xs bg-green-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-green-700">
                        <CheckCircle className="h-3.5 w-3.5" /> Enter Results
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
