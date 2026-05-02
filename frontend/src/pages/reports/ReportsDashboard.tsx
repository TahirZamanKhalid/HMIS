import React from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, Users, Bed, DollarSign, Activity, Package } from 'lucide-react';

const reportCards = [
  { title: 'OPD Report', desc: 'Outpatient appointments and consultations', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', to: '/reports/opd' },
  { title: 'IPD Report', desc: 'Inpatient admissions and bed occupancy', icon: Bed, color: 'text-purple-600', bg: 'bg-purple-50', to: '/reports/ipd' },
  { title: 'Financial Report', desc: 'Revenue, payments, and outstanding balances', icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50', to: '/reports/financial' },
  { title: 'Morbidity Report', desc: 'Disease patterns and top diagnoses', icon: Activity, color: 'text-red-600', bg: 'bg-red-50', to: '/reports/morbidity' },
  { title: 'Inventory Report', desc: 'Stock levels, expiry, and reorder alerts', icon: Package, color: 'text-orange-600', bg: 'bg-orange-50', to: '/reports/inventory' },
];

export default function ReportsDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Analytics and reporting for all hospital departments</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCards.map(card => (
          <Link key={card.title} to={card.to}
            className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
            <div className={`w-12 h-12 rounded-xl ${card.bg} flex items-center justify-center mb-4`}>
              <card.icon className={`h-6 w-6 ${card.color}`} />
            </div>
            <h3 className="font-semibold text-gray-900">{card.title}</h3>
            <p className="text-sm text-gray-500 mt-1">{card.desc}</p>
            <div className="mt-4 flex items-center gap-1 text-sm text-primary-600 font-medium">
              <BarChart2 className="h-4 w-4" /> View Report
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
