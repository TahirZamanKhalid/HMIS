import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Stethoscope, Clock, CheckCircle, Calendar, Plus, List } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import api from '../../lib/api';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Table } from '../../components/ui/Table';
import { Badge, statusBadge } from '../../components/ui/Badge';
import { formatDate, formatTime } from '../../lib/utils';
import type { Appointment } from '../../types';

const mockData = {
  stats: { total: 142, waiting: 28, inConsultation: 5, completed: 109, todayAppointments: 38 },
  appointments: Array.from({ length: 6 }, (_, i) => ({
    id: `${i + 1}`,
    patientId: `p${i}`,
    patient: { firstName: ['John', 'Mary', 'James', 'Grace', 'Peter', 'Amina'][i], lastName: ['Doe', 'Smith', 'Brown', 'Njoroge', 'Omondi', 'Hassan'][i], patientId: `PT-2024-${1000 + i}`, phone: '0712345678' },
    doctorId: 'd1',
    doctorName: 'Dr. Kamau',
    departmentId: 'dep1',
    departmentName: ['General Medicine', 'Pediatrics', 'Surgery', 'Obs/Gynae', 'Orthopedics', 'ENT'][i],
    appointmentDate: new Date().toISOString().split('T')[0],
    appointmentTime: `${8 + i}:00`,
    type: (['walk_in', 'scheduled', 'emergency', 'walk_in', 'scheduled', 'walk_in'] as const)[i],
    status: (['waiting', 'in_consultation', 'completed', 'waiting', 'scheduled', 'completed'] as const)[i],
    token: i + 1,
    createdAt: new Date().toISOString(),
  } satisfies Appointment)),
  byDept: [
    { dept: 'Gen. Med', count: 48 },
    { dept: 'Pediatrics', count: 32 },
    { dept: 'Surgery', count: 21 },
    { dept: 'Obs/Gyn', count: 18 },
    { dept: 'Orthop.', count: 14 },
    { dept: 'ENT', count: 9 },
  ],
};

export default function OPDDashboard() {
  const { data } = useQuery({
    queryKey: ['opd-dashboard'],
    queryFn: () => api.get('/opd/dashboard').then((r) => r.data.data),
    placeholderData: mockData,
  });

  const stats = data?.stats ?? mockData.stats;
  const appointments = data?.appointments ?? mockData.appointments;
  const byDept = data?.byDept ?? mockData.byDept;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">OPD Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">{formatDate(new Date())}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/opd/queue">
            <Button variant="outline" leftIcon={<List className="h-4 w-4" />}>Queue</Button>
          </Link>
          <Link to="/opd/appointment/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>New Appointment</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Patients" value={stats.total} icon={<Stethoscope className="h-6 w-6" />} color="blue" />
        <StatCard label="Waiting" value={stats.waiting} icon={<Clock className="h-6 w-6" />} color="yellow" />
        <StatCard label="In Consultation" value={stats.inConsultation} icon={<Stethoscope className="h-6 w-6" />} color="purple" />
        <StatCard label="Completed" value={stats.completed} icon={<CheckCircle className="h-6 w-6" />} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's appointments */}
        <div className="lg:col-span-2">
          <Card padding={false}>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Today's Appointments</h3>
              <Link to="/opd/queue">
                <Button variant="ghost" size="sm">View Queue</Button>
              </Link>
            </div>
            <Table
              columns={[
                { key: 'token', header: '#', render: (row) => <span className="font-bold text-primary-700">#{row.token}</span> },
                {
                  key: 'patient',
                  header: 'Patient',
                  render: (row) => (
                    <div>
                      <p className="font-medium text-sm">{row.patient.firstName} {row.patient.lastName}</p>
                      <p className="text-xs text-gray-500">{row.patient.patientId}</p>
                    </div>
                  ),
                },
                { key: 'departmentName', header: 'Department' },
                { key: 'appointmentTime', header: 'Time', render: (row) => row.appointmentTime },
                { key: 'type', header: 'Type', render: (row) => statusBadge(row.type) },
                { key: 'status', header: 'Status', render: (row) => statusBadge(row.status) },
              ]}
              data={appointments}
            />
          </Card>
        </div>

        {/* By Department */}
        <Card>
          <CardHeader title="By Department" subtitle="Today's visits" />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDept} layout="vertical" barSize={14}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="dept" tick={{ fontSize: 11 }} width={55} />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Patients" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
