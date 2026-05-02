import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';
import { downloadCSV } from '../../lib/utils';

export default function OPDReport() {
  const [startDate, setStartDate] = useState(new Date(new Date().setDate(1)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['report-opd', startDate, endDate],
    queryFn: () => api.get('/reports/opd', { params: { startDate, endDate } }).then(r => r.data.data),
  });

  const handleExport = () => {
    if (!data?.byStatus) return;
    downloadCSV(data.byStatus.map((s: any) => ({ status: s.status, count: s._count.id })), 'opd-report');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">OPD Report</h1>
          <p className="text-sm text-gray-500 mt-1">Outpatient department analytics</p>
        </div>
        <button onClick={handleExport} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
          Export CSV
        </button>
      </div>

      <div className="flex gap-4 bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Start Date</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">End Date</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="spinner" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-1">Total Appointments</h3>
              <p className="text-4xl font-bold text-primary-600">{data?.totalAppointments ?? 0}</p>
              <p className="text-sm text-gray-500 mt-1">
                {new Date(startDate).toLocaleDateString()} — {new Date(endDate).toLocaleDateString()}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">By Status</h3>
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={data?.byStatus?.map((s: any) => ({ name: s.status, count: s._count.id }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Status Breakdown</h3>
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>{['Status', 'Count', 'Percentage'].map(h => (
                  <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.byStatus?.map((s: any) => (
                  <tr key={s.status}>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900">{s.status}</td>
                    <td className="px-4 py-2 text-sm text-gray-600">{s._count.id}</td>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      {data.totalAppointments ? ((s._count.id / data.totalAppointments) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
