import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export default function IPDReport() {
  const [startDate, setStartDate] = useState(new Date(new Date().setDate(1)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const { data, isLoading } = useQuery({
    queryKey: ['report-ipd', startDate, endDate],
    queryFn: () => api.get('/reports/ipd', { params: { startDate, endDate } }).then(r => r.data.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">IPD Report</h1>
        <p className="text-sm text-gray-500 mt-1">Inpatient department analytics</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-1">Total Admissions</h3>
            <p className="text-4xl font-bold text-primary-600">{data?.totalAdmissions ?? 0}</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">By Status</h3>
            <div className="space-y-2">
              {data?.byStatus?.map((s: any) => (
                <div key={s.status} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{s.status}</span>
                  <span className="font-semibold text-gray-900">{s._count.id}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4">By Ward</h3>
            <div className="space-y-2">
              {data?.byWard?.map((w: any) => (
                <div key={w.wardId} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Ward {w.wardId?.slice(-8)}</span>
                  <span className="font-semibold text-gray-900">{w._count.id} admissions</span>
                </div>
              ))}
              {!data?.byWard?.length && <p className="text-sm text-gray-500">No data for selected period</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
