import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BedDouble, UserPlus, Activity, Clock } from 'lucide-react';
import api from '../../lib/api';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Table } from '../../components/ui/Table';
import { Badge, statusBadge } from '../../components/ui/Badge';
import { formatDate } from '../../lib/utils';
import type { Admission } from '../../types';

const mockAdmissions: Admission[] = Array.from({ length: 8 }, (_, i) => ({
  id: `${i + 1}`,
  admissionNumber: `ADM-2024-${1000 + i}`,
  patientId: `p${i}`,
  patient: {
    firstName: ['John', 'Mary', 'James', 'Grace', 'Peter', 'Amina', 'Robert', 'Fatuma'][i],
    lastName: ['Doe', 'Smith', 'Brown', 'Njoroge', 'Omondi', 'Hassan', 'Kamau', 'Mwangi'][i],
    patientId: `PT-2024-${1000 + i}`,
    dateOfBirth: `${1970 + i}-06-15`,
    gender: (i % 2 === 0 ? 'male' : 'female') as 'male' | 'female',
  },
  wardId: `w${(i % 3) + 1}`,
  wardName: ['General Ward A', 'Maternity Ward', 'ICU', 'Pediatric Ward', 'Surgical Ward', 'General Ward B', 'Medical Ward', 'Orthopedic Ward'][i],
  bedId: `b${i + 1}`,
  bedNumber: `${(i % 10) + 1}A`,
  admittingDoctorId: 'd1',
  admittingDoctorName: 'Dr. Kamau',
  admissionDate: new Date(Date.now() - i * 24 * 60 * 60 * 1000 * 2).toISOString(),
  admissionType: (['emergency', 'elective', 'maternity', 'transfer', 'emergency', 'elective', 'maternity', 'transfer'] as const)[i],
  diagnosis: ['Malaria', 'Appendicitis', 'Normal delivery', 'Pneumonia', 'Fracture', 'Typhoid', 'Labour', 'Knee injury'][i],
  status: 'active',
  createdAt: new Date().toISOString(),
}));

export default function IPDDashboard() {
  const { data } = useQuery({
    queryKey: ['ipd-dashboard'],
    queryFn: () => api.get('/ipd/dashboard').then((r) => r.data.data),
    placeholderData: {
      stats: { totalAdmissions: 87, availableBeds: 43, criticalPatients: 5, avgStay: 4.2 },
      recentAdmissions: mockAdmissions,
    },
  });

  const stats = data?.stats ?? { totalAdmissions: 87, availableBeds: 43, criticalPatients: 5, avgStay: 4.2 };
  const admissions = data?.recentAdmissions ?? mockAdmissions;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">IPD Management</h1>
          <p className="text-sm text-gray-500">Inpatient Department Overview</p>
        </div>
        <div className="flex gap-2">
          <Link to="/ipd/beds">
            <Button variant="outline" leftIcon={<BedDouble className="h-4 w-4" />}>Bed Map</Button>
          </Link>
          <Link to="/ipd/admission/new">
            <Button leftIcon={<UserPlus className="h-4 w-4" />}>New Admission</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Admissions" value={stats.totalAdmissions} icon={<BedDouble className="h-6 w-6" />} color="blue" />
        <StatCard label="Available Beds" value={stats.availableBeds} icon={<BedDouble className="h-6 w-6" />} color="green" />
        <StatCard label="Critical Patients" value={stats.criticalPatients} icon={<Activity className="h-6 w-6" />} color="red" />
        <StatCard label="Avg. Stay (days)" value={stats.avgStay} icon={<Clock className="h-6 w-6" />} color="purple" />
      </div>

      <Card padding={false}>
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Recent Admissions</h3>
          <Link to="/ipd/beds">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </div>
        <Table
          columns={[
            { key: 'admissionNumber', header: 'Admission #', render: (row) => <span className="font-mono text-xs font-semibold text-primary-700">{row.admissionNumber}</span> },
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
            { key: 'wardName', header: 'Ward / Bed', render: (row) => `${row.wardName} · Bed ${row.bedNumber}` },
            { key: 'admissionType', header: 'Type', render: (row) => statusBadge(row.admissionType) },
            { key: 'diagnosis', header: 'Diagnosis' },
            { key: 'admissionDate', header: 'Admitted', render: (row) => formatDate(row.admissionDate) },
            { key: 'admittingDoctorName', header: 'Doctor' },
            { key: 'status', header: 'Status', render: (row) => statusBadge(row.status) },
          ]}
          data={admissions}
        />
      </Card>
    </div>
  );
}
