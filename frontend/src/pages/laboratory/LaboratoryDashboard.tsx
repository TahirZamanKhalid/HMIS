import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FlaskConical, ClipboardList, CheckCircle, Clock } from 'lucide-react';
import { api } from '../../lib/api';

export default function LaboratoryDashboard() {
  const { data: orders } = useQuery({
    queryKey: ['lab-orders-today'],
    queryFn: () => api.get('/laboratory/orders', { params: { limit: 5 } }).then(r => r.data.data),
  });

  const stats = [
    { label: 'Today\'s Orders', value: orders?.meta?.total ?? '-', icon: ClipboardList, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Collection', value: '-', icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'In Progress', value: '-', icon: FlaskConical, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Completed Today', value: '-', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Laboratory</h1>
        <p className="text-sm text-gray-500 mt-1">Test management and results</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-sm text-gray-500">{s.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/laboratory/orders" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <ClipboardList className="h-8 w-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Lab Orders</h3>
          <p className="text-sm text-gray-500 mt-1">View and process test orders</p>
        </Link>
        <Link to="/laboratory/results" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <CheckCircle className="h-8 w-8 text-green-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Enter Results</h3>
          <p className="text-sm text-gray-500 mt-1">Enter and review test results</p>
        </Link>
        <Link to="/laboratory/tests" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <FlaskConical className="h-8 w-8 text-purple-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Test Catalog</h3>
          <p className="text-sm text-gray-500 mt-1">Manage available lab tests</p>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Recent Orders</h3>
        </div>
        {!orders?.orders?.length ? (
          <div className="text-center py-8 text-gray-500 text-sm">No orders yet</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>{['Patient', 'Tests', 'Priority', 'Status', 'Date'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.orders.map((o: any) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{o.patient?.firstName} {o.patient?.lastName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{o._count?.items ?? 0} tests</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      o.priority === 'STAT' ? 'bg-red-100 text-red-700' :
                      o.priority === 'URGENT' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>{o.priority}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      o.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      o.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
