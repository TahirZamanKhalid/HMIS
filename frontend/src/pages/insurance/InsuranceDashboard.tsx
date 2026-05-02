import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Shield, FileCheck, Clock, CheckCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';

export default function InsuranceDashboard() {
  const { data: claims } = useQuery({
    queryKey: ['insurance-claims-summary'],
    queryFn: () => api.get('/insurance/claims', { params: { limit: 5 } }).then(r => r.data.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Insurance</h1>
        <p className="text-sm text-gray-500 mt-1">Claims management and insurance schemes</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link to="/insurance/schemes" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <Shield className="h-8 w-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Insurance Schemes</h3>
          <p className="text-sm text-gray-500 mt-1">NHIF, private, and government schemes</p>
        </Link>
        <Link to="/insurance/claims" className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all">
          <FileCheck className="h-8 w-8 text-green-600 mb-3" />
          <h3 className="font-semibold text-gray-900">Claims</h3>
          <p className="text-sm text-gray-500 mt-1">Submit and track insurance claims</p>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Recent Claims</h3>
          <Link to="/insurance/claims" className="text-sm text-primary-600 hover:text-primary-700">View all</Link>
        </div>
        {!claims?.claims?.length ? (
          <div className="text-center py-8 text-gray-500 text-sm">No claims yet</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>{['Claim #', 'Patient', 'Scheme', 'Amount', 'Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {claims.claims.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">{c.claimNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{c.patient?.firstName} {c.patient?.lastName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.scheme?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{formatCurrency(c.claimedAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      c.status === 'PAID' ? 'bg-green-100 text-green-700' :
                      c.status === 'APPROVED' ? 'bg-blue-100 text-blue-700' :
                      c.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{c.status}</span>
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
