import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';
import { downloadCSV } from '../../lib/utils';

export default function MorbidityReport() {
  const [startDate, setStartDate] = useState(new Date(new Date().setDate(1)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const { data, isLoading } = useQuery({
    queryKey: ['report-morbidity', startDate, endDate],
    queryFn: () => api.get('/reports/morbidity', { params: { startDate, endDate } }).then(r => r.data.data),
  });

  const chartData = data?.topDiagnoses?.slice(0, 10).map((d: any) => ({
    name: d.icdCode || d.description?.slice(0, 15),
    count: d.count,
    full: d.description,
  })) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Morbidity Report</h1>
          <p className="text-sm text-gray-500 mt-1">Top diagnoses and disease patterns</p>
        </div>
        <button onClick={() => data?.topDiagnoses && downloadCSV(data.topDiagnoses, 'morbidity-report')}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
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
        <div className="space-y-6">
          {chartData.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Top 10 Diagnoses</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} />
                  <Tooltip labelFormatter={(l) => chartData.find((d: any) => d.name === l)?.full || l} />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">All Diagnoses</h3>
            </div>
            {!data?.topDiagnoses?.length ? (
              <div className="text-center py-8 text-gray-500 text-sm">No data for selected period</div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>{['Rank', 'ICD Code', 'Description', 'Cases'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.topDiagnoses.map((d: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-500">#{i + 1}</td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-900">{d.icdCode || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{d.description}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-primary-600">{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
