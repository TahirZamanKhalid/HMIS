import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye } from 'lucide-react';
import api from '../../lib/api';
import type { Patient, PaginatedResponse } from '../../types';
import { Table, Column } from '../../components/ui/Table';
import { SearchInput } from '../../components/ui/SearchInput';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Card } from '../../components/ui/Card';
import { formatDate, calculateAge } from '../../lib/utils';
import { ITEMS_PER_PAGE } from '../../lib/constants';

export default function PatientsList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery<PaginatedResponse<Patient>>({
    queryKey: ['patients', page, search],
    queryFn: () =>
      api
        .get('/patients', { params: { page, limit: ITEMS_PER_PAGE, search } })
        .then((r) => r.data),
    placeholderData: {
      success: true,
      data: Array.from({ length: 10 }, (_, i) => ({
        id: `${i + 1}`,
        patientId: `PT-2024-${1000 + i}`,
        firstName: ['John', 'Mary', 'James', 'Grace', 'Peter', 'Amina', 'Robert', 'Fatuma', 'David', 'Rose'][i],
        lastName: ['Doe', 'Smith', 'Brown', 'Njoroge', 'Omondi', 'Hassan', 'Kamau', 'Mwangi', 'Otieno', 'Wanjiku'][i],
        dateOfBirth: `${1980 + i}-0${(i % 9) + 1}-15`,
        gender: (i % 2 === 0 ? 'male' : 'female') as Patient['gender'],
        phone: `0${700000000 + i * 10000}`,
        email: `patient${i + 1}@example.com`,
        bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'A-'][i % 5] as Patient['bloodGroup'],
        address: { street: 'Main St', city: 'Nairobi', district: 'Westlands', region: 'Nairobi', country: 'Kenya' },
        emergencyContact: { name: 'Emergency Contact', relationship: 'Spouse', phone: '0700000001' },
        isActive: i % 5 !== 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      pagination: { page: 1, limit: ITEMS_PER_PAGE, total: 245, totalPages: 13 },
    },
  });

  const columns: Column<Patient>[] = [
    {
      key: 'patientId',
      header: 'Patient ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-primary-700">{row.patientId}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.firstName} {row.lastName}</p>
          <p className="text-xs text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'age',
      header: 'Age / Gender',
      render: (row) => (
        <div>
          <p className="text-sm">{calculateAge(row.dateOfBirth)} yrs</p>
          <p className="text-xs text-gray-500 capitalize">{row.gender}</p>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-sm">{row.phone}</span>,
    },
    {
      key: 'bloodGroup',
      header: 'Blood Group',
      render: (row) =>
        row.bloodGroup ? (
          <Badge variant="info">{row.bloodGroup}</Badge>
        ) : (
          <span className="text-gray-400 text-xs">Unknown</span>
        ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'neutral'} dot>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (row) => <span className="text-sm text-gray-500">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/patients/${row.id}`);
          }}
        >
          View
        </Button>
      ),
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {data?.pagination.total ?? 0} total patients
          </p>
        </div>
        <Link to="/patients/register">
          <Button leftIcon={<UserPlus className="h-4 w-4" />}>Register Patient</Button>
        </Link>
      </div>

      <Card padding={false}>
        {/* Filters */}
        <div className="p-4 border-b border-gray-200">
          <SearchInput
            value={search}
            onChange={(v) => { setSearch(v); setPage(1); }}
            placeholder="Search by name, patient ID, or phone..."
            className="max-w-sm"
          />
        </div>

        <Table
          columns={columns}
          data={data?.data ?? []}
          isLoading={isLoading}
          onRowClick={(row) => navigate(`/patients/${row.id}`)}
          rowKey={(row) => row.id}
        />

        {data && (
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            limit={data.pagination.limit}
            onPageChange={setPage}
          />
        )}
      </Card>
    </div>
  );
}
