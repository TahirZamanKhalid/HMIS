import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, User, Bed, Calendar, FileText, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';

export default function AdmissionDetail() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ['admission', id],
    queryFn: () => api.get(`/ipd/admissions/${id}`).then(r => r.data.data),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="spinner" /></div>;
  if (!data) return null;

  const admission = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/ipd" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admission Detail</h1>
          <p className="text-sm text-gray-500">{admission.admissionNumber}</p>
        </div>
        <span className={`ml-auto px-3 py-1 rounded-full text-sm font-medium ${
          admission.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
          admission.status === 'DISCHARGED' ? 'bg-gray-100 text-gray-700' :
          'bg-yellow-100 text-yellow-700'
        }`}>
          {admission.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="h-4 w-4 text-primary-600" /> Patient Info
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <span className="font-medium">{admission.patient?.firstName} {admission.patient?.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">ID</span>
                <span className="font-medium">{admission.patient?.patientId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phone</span>
                <span className="font-medium">{admission.patient?.phone || '-'}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Bed className="h-4 w-4 text-primary-600" /> Bed Info
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Ward</span>
                <span className="font-medium">{admission.ward?.name || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Bed</span>
                <span className="font-medium">{admission.bed?.bedNumber || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Admitted</span>
                <span className="font-medium">{formatDate(admission.admissionDate)}</span>
              </div>
              {admission.dischargeDate && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Discharged</span>
                  <span className="font-medium">{formatDate(admission.dischargeDate)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary-600" /> Nursing Notes
              </h3>
              <button className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
                <Plus className="h-4 w-4" /> Add Note
              </button>
            </div>
            {admission.nursingNotes?.length ? (
              <div className="space-y-3">
                {admission.nursingNotes.map((note: any) => (
                  <div key={note.id} className="border border-gray-100 rounded-lg p-3">
                    <p className="text-sm text-gray-700">{note.note}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {note.nurse?.firstName} {note.nurse?.lastName} — {formatDate(note.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-6">No nursing notes yet</p>
            )}
          </div>

          {admission.diagnosis && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary-600" /> Diagnosis
              </h3>
              <p className="text-sm text-gray-700">{admission.diagnosis}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
