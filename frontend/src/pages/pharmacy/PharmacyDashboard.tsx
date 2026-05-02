import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Package, AlertTriangle, ClipboardList, TrendingDown } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';

export default function PharmacyDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['pharmacy-stats'],
    queryFn: () => api.get('/pharmacy/dashboard').then(r => r.data.data),
  });

  const cards = [
    { label: 'Total Drugs', value: stats?.totalDrugs ?? '-', icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Low Stock', value: stats?.lowStock ?? '-', icon: TrendingDown, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Expiring (90d)', value: stats?.expiringSoon ?? '-', icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Pending Dispensing', value: stats?.pendingPrescriptions ?? '-', icon: ClipboardList, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pharmacy</h1>
        <p className="text-sm text-gray-500 mt-1">Drug management and dispensing</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/pharmacy/catalog" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <Package className="h-8 w-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Drug Catalog</h3>
          <p className="text-sm text-gray-500 mt-1">Manage drug database and categories</p>
        </Link>
        <Link to="/pharmacy/inventory" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <AlertTriangle className="h-8 w-8 text-orange-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Inventory</h3>
          <p className="text-sm text-gray-500 mt-1">Track stock levels, batches, and expiry</p>
        </Link>
        <Link to="/pharmacy/dispensing" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <ClipboardList className="h-8 w-8 text-purple-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Dispensing</h3>
          <p className="text-sm text-gray-500 mt-1">Process prescriptions and dispense drugs</p>
        </Link>
      </div>

      {stats?.lowStockItems?.length > 0 && (
        <div className="bg-white rounded-xl border border-orange-200 p-5">
          <h3 className="font-semibold text-orange-700 mb-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4" /> Low Stock Alerts
          </h3>
          <div className="space-y-2">
            {stats.lowStockItems.slice(0, 5).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{item.drug?.name}</span>
                <span className="text-orange-600 font-medium">{item.currentStock} {item.unit} remaining</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
