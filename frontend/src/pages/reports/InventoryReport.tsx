import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Package, Clock, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, downloadCSV } from '../../lib/utils';

export default function InventoryReport() {
  const { data, isLoading } = useQuery({
    queryKey: ['report-inventory'],
    queryFn: () => api.get('/reports/inventory').then(r => r.data.data),
  });

  const cards = [
    { label: 'Total Items', value: data?.totalDrugs ?? '-', icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Low Stock (≤10)', value: data?.lowStock ?? '-', icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Expiring (90d)', value: data?.expiringSoon ?? '-', icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Expired', value: data?.expired ?? '-', icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Report</h1>
          <p className="text-sm text-gray-500 mt-1">Stock levels and expiry status</p>
        </div>
        <button
          onClick={() => data?.lowStockItems && downloadCSV(
            data.lowStockItems.map((i: any) => ({
              drug: i.drug?.name,
              batch: i.batchNumber,
              quantity: i.quantity,
              expiry: i.expiryDate,
            })),
            'low-stock-report'
          )}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
          Export CSV
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="spinner" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map(c => (
              <div key={c.label} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg ${c.bg}`}>
                    <c.icon className={`h-5 w-5 ${c.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{c.value}</p>
                    <p className="text-sm text-gray-500">{c.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {data?.lowStockItems?.length > 0 && (
            <div className="bg-white rounded-xl border border-orange-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-orange-200 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <h3 className="font-semibold text-orange-700">Low Stock Items</h3>
              </div>
              <table className="w-full">
                <thead className="bg-orange-50">
                  <tr>{['Drug', 'Batch', 'Qty Remaining', 'Unit', 'Expiry'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-orange-700 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-orange-100">
                  {data.lowStockItems.map((item: any) => (
                    <tr key={item.id} className="hover:bg-orange-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.drug?.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.batchNumber}</td>
                      <td className="px-4 py-3 text-sm font-bold text-red-600">{item.quantity}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.drug?.unit}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(item.expiryDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
