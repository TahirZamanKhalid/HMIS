import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, User, Phone, MapPin, Shield, Edit,
  Stethoscope, BedDouble, Pill, FlaskConical, CreditCard, AlertCircle,
} from 'lucide-react';
import api from '../../lib/api';
import type { Patient, Consultation, Admission, Prescription, LabRequest, Invoice } from '../../types';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge, statusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table } from '../../components/ui/Table';
import { PageLoader } from '../../components/ui/Spinner';
import { formatDate, calculateAge, formatCurrency } from '../../lib/utils';

type Tab = 'overview' | 'opd' | 'ipd' | 'prescriptions' | 'lab' | 'billing' | 'insurance';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <User className="h-4 w-4" /> },
  { id: 'opd', label: 'OPD History', icon: <Stethoscope className="h-4 w-4" /> },
  { id: 'ipd', label: 'IPD History', icon: <BedDouble className="h-4 w-4" /> },
  { id: 'prescriptions', label: 'Prescriptions', icon: <Pill className="h-4 w-4" /> },
  { id: 'lab', label: 'Lab Results', icon: <FlaskConical className="h-4 w-4" /> },
  { id: 'billing', label: 'Billing', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'insurance', label: 'Insurance', icon: <Shield className="h-4 w-4" /> },
];

const mockPatient: Patient = {
  id: '1',
  patientId: 'PT-2024-1234',
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '1985-06-15',
  gender: 'male',
  bloodGroup: 'O+',
  maritalStatus: 'married',
  nationalId: 'CM12345678',
  phone: '0712345678',
  email: 'john.doe@example.com',
  address: { street: '14 Moi Avenue', city: 'Nairobi', district: 'Westlands', region: 'Nairobi', country: 'Kenya' },
  emergencyContact: { name: 'Jane Doe', relationship: 'Spouse', phone: '0722345678' },
  insurance: { schemeId: 'nhif', schemeName: 'NHIF', memberId: 'NHIF-123456', expiryDate: '2025-12-31', coverageType: 'Inpatient & Outpatient' },
  isActive: true,
  createdAt: '2024-01-10T09:00:00Z',
  updatedAt: '2024-01-10T09:00:00Z',
};

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const { data: patient, isLoading } = useQuery<Patient>({
    queryKey: ['patient', id],
    queryFn: () => api.get(`/patients/${id}`).then((r) => r.data.data),
    placeholderData: mockPatient,
  });

  const { data: consultations } = useQuery<Consultation[]>({
    queryKey: ['patient-consultations', id],
    queryFn: () => api.get(`/patients/${id}/consultations`).then((r) => r.data.data),
    enabled: activeTab === 'opd',
    placeholderData: [],
  });

  const { data: admissions } = useQuery<Admission[]>({
    queryKey: ['patient-admissions', id],
    queryFn: () => api.get(`/patients/${id}/admissions`).then((r) => r.data.data),
    enabled: activeTab === 'ipd',
    placeholderData: [],
  });

  const { data: invoices } = useQuery<Invoice[]>({
    queryKey: ['patient-invoices', id],
    queryFn: () => api.get(`/patients/${id}/invoices`).then((r) => r.data.data),
    enabled: activeTab === 'billing',
    placeholderData: [],
  });

  if (isLoading) return <PageLoader />;
  if (!patient) return <div className="text-center py-12 text-gray-500">Patient not found</div>;

  return (
    <div className="space-y-6">
      {/* Back + actions */}
      <div className="flex items-center justify-between">
        <Link to="/patients">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Patients
          </Button>
        </Link>
        <Button variant="outline" size="sm" leftIcon={<Edit className="h-4 w-4" />}>
          Edit Patient
        </Button>
      </div>

      {/* Patient Header */}
      <Card className="p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-primary-700 to-primary-600 h-24" />
        <div className="px-6 pb-6">
          <div className="flex items-end gap-4 -mt-12">
            <div className="h-20 w-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center text-primary-700 font-bold text-2xl">
              {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
            </div>
            <div className="pb-1">
              <h1 className="text-xl font-bold text-gray-900">
                {patient.firstName} {patient.lastName}
              </h1>
              <p className="text-sm text-gray-500">{patient.patientId}</p>
            </div>
            <div className="ml-auto pb-1 flex gap-2">
              {statusBadge(patient.isActive ? 'active' : 'inactive')}
              {patient.bloodGroup && <Badge variant="danger">{patient.bloodGroup}</Badge>}
            </div>
          </div>

          {/* Quick info */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-500">Age / Gender</p>
              <p className="text-sm font-medium">{calculateAge(patient.dateOfBirth)} yrs · {patient.gender}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Date of Birth</p>
              <p className="text-sm font-medium">{formatDate(patient.dateOfBirth)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Phone</p>
              <p className="text-sm font-medium">{patient.phone}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">National ID</p>
              <p className="text-sm font-medium">{patient.nationalId || 'N/A'}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Contact Information" />
            <div className="space-y-3">
              <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={patient.phone} />
              <InfoRow icon={<Phone className="h-4 w-4" />} label="Email" value={patient.email || 'N/A'} />
              <InfoRow
                icon={<MapPin className="h-4 w-4" />}
                label="Address"
                value={`${patient.address.street}, ${patient.address.city}, ${patient.address.district}`}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Emergency Contact" />
            <div className="space-y-3">
              <InfoRow icon={<User className="h-4 w-4" />} label="Name" value={patient.emergencyContact.name} />
              <InfoRow icon={<AlertCircle className="h-4 w-4" />} label="Relationship" value={patient.emergencyContact.relationship} />
              <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={patient.emergencyContact.phone} />
            </div>
          </Card>

          {patient.insurance && (
            <Card className="lg:col-span-2">
              <CardHeader title="Insurance" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <InfoRow label="Scheme" value={patient.insurance.schemeName} />
                <InfoRow label="Member ID" value={patient.insurance.memberId} />
                <InfoRow label="Coverage" value={patient.insurance.coverageType} />
                <InfoRow label="Expiry" value={formatDate(patient.insurance.expiryDate)} />
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'opd' && (
        <Card padding={false}>
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">OPD Visit History</h3>
          </div>
          <Table
            columns={[
              { key: 'visitDate', header: 'Date', render: (row) => formatDate(row.visitDate) },
              { key: 'doctorName', header: 'Doctor' },
              { key: 'chiefComplaint', header: 'Chief Complaint' },
              {
                key: 'diagnoses',
                header: 'Diagnosis',
                render: (row) => row.diagnoses[0]?.description || '-',
              },
            ]}
            data={consultations || []}
            emptyMessage="No OPD visits recorded."
          />
        </Card>
      )}

      {activeTab === 'ipd' && (
        <Card padding={false}>
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">IPD Admission History</h3>
          </div>
          <Table
            columns={[
              { key: 'admissionDate', header: 'Admission Date', render: (row) => formatDate(row.admissionDate) },
              { key: 'dischargeDate', header: 'Discharge Date', render: (row) => row.dischargeDate ? formatDate(row.dischargeDate) : '-' },
              { key: 'wardName', header: 'Ward' },
              { key: 'diagnosis', header: 'Diagnosis' },
              { key: 'status', header: 'Status', render: (row) => statusBadge(row.status) },
            ]}
            data={admissions || []}
            emptyMessage="No admissions recorded."
          />
        </Card>
      )}

      {activeTab === 'billing' && (
        <Card padding={false}>
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Billing History</h3>
          </div>
          <Table
            columns={[
              { key: 'invoiceNumber', header: 'Invoice #' },
              { key: 'invoiceDate', header: 'Date', render: (row) => formatDate(row.invoiceDate) },
              { key: 'totalAmount', header: 'Total', render: (row) => formatCurrency(row.totalAmount) },
              { key: 'paidAmount', header: 'Paid', render: (row) => formatCurrency(row.paidAmount) },
              { key: 'status', header: 'Status', render: (row) => statusBadge(row.status) },
            ]}
            data={invoices || []}
            emptyMessage="No invoices found."
          />
        </Card>
      )}

      {activeTab === 'prescriptions' && (
        <Card>
          <CardHeader title="Prescriptions" />
          <p className="text-sm text-gray-500">No prescriptions recorded yet.</p>
        </Card>
      )}

      {activeTab === 'lab' && (
        <Card>
          <CardHeader title="Lab Results" />
          <p className="text-sm text-gray-500">No lab results recorded yet.</p>
        </Card>
      )}

      {activeTab === 'insurance' && (
        <Card>
          <CardHeader title="Insurance Details" />
          {patient.insurance ? (
            <div className="space-y-3">
              <InfoRow label="Scheme" value={patient.insurance.schemeName} />
              <InfoRow label="Member ID" value={patient.insurance.memberId} />
              <InfoRow label="Coverage Type" value={patient.insurance.coverageType} />
              <InfoRow label="Expiry Date" value={formatDate(patient.insurance.expiryDate)} />
            </div>
          ) : (
            <p className="text-sm text-gray-500">No insurance information available.</p>
          )}
        </Card>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      {icon && <div className="text-gray-400 mt-0.5 shrink-0">{icon}</div>}
      <div className="flex-1">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}
