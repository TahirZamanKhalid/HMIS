import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BedDouble, User, Calendar } from 'lucide-react';
import api from '../../lib/api';
import type { Ward, Bed } from '../../types';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { cn, formatDate } from '../../lib/utils';

const mockWards: Ward[] = [
  {
    id: 'w1', name: 'General Ward A', type: 'general', totalBeds: 20, availableBeds: 8,
    beds: Array.from({ length: 20 }, (_, i) => ({
      id: `b${i + 1}`, bedNumber: `GA-${i + 1}`, wardId: 'w1',
      status: (['available', 'occupied', 'occupied', 'available', 'maintenance', 'occupied', 'available', 'occupied', 'occupied', 'available', 'occupied', 'available', 'occupied', 'available', 'occupied', 'occupied', 'available', 'occupied', 'maintenance', 'available'] as const)[i],
      currentAdmission: [1, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17].includes(i) ? {
        id: `adm${i}`, admissionNumber: `ADM-2024-${1000 + i}`,
        patient: { firstName: 'Patient', lastName: `${i + 1}`, patientId: `PT-2024-${1000 + i}`, dateOfBirth: '1990-01-01', gender: 'male' as const },
        admissionDate: new Date(Date.now() - i * 24 * 3600000).toISOString(),
      } : undefined,
    })),
  },
  {
    id: 'w2', name: 'Maternity Ward', type: 'maternity', totalBeds: 12, availableBeds: 4,
    beds: Array.from({ length: 12 }, (_, i) => ({
      id: `mb${i + 1}`, bedNumber: `MW-${i + 1}`, wardId: 'w2',
      status: (['occupied', 'occupied', 'available', 'occupied', 'occupied', 'maintenance', 'occupied', 'available', 'occupied', 'occupied', 'available', 'available'] as const)[i],
    })),
  },
  {
    id: 'w3', name: 'ICU', type: 'icu', totalBeds: 8, availableBeds: 2,
    beds: Array.from({ length: 8 }, (_, i) => ({
      id: `icu${i + 1}`, bedNumber: `ICU-${i + 1}`, wardId: 'w3',
      status: (['occupied', 'occupied', 'occupied', 'available', 'occupied', 'occupied', 'maintenance', 'available'] as const)[i],
    })),
  },
];

const bedStatusConfig: Record<Bed['status'], { label: string; color: string; bg: string }> = {
  available: { label: 'Available', color: 'text-green-700', bg: 'bg-green-100 border-green-300 hover:bg-green-200' },
  occupied: { label: 'Occupied', color: 'text-red-700', bg: 'bg-red-100 border-red-300 hover:bg-red-200' },
  maintenance: { label: 'Maintenance', color: 'text-yellow-700', bg: 'bg-yellow-100 border-yellow-300' },
  reserved: { label: 'Reserved', color: 'text-purple-700', bg: 'bg-purple-100 border-purple-300' },
};

export default function BedManagement() {
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);

  const { data: wards } = useQuery<Ward[]>({
    queryKey: ['wards'],
    queryFn: () => api.get('/ipd/wards').then((r) => r.data.data),
    placeholderData: mockWards,
  });

  const handleBedClick = (bed: Bed) => {
    if (bed.status !== 'maintenance') setSelectedBed(bed);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bed Management</h1>
          <p className="text-sm text-gray-500">Visual bed grid by ward</p>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-4 text-xs">
          {Object.entries(bedStatusConfig).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1.5">
              <div className={cn('h-4 w-4 rounded border', v.bg)} />
              <span className="text-gray-600">{v.label}</span>
            </div>
          ))}
        </div>
      </div>

      {(wards ?? []).map((ward) => (
        <Card key={ward.id}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{ward.name}</h2>
              <p className="text-sm text-gray-500 capitalize">{ward.type} ward</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">{ward.availableBeds}</p>
                <p className="text-xs text-gray-500">Available</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{ward.totalBeds}</p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
            </div>
          </div>

          {/* Bed Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2">
            {ward.beds.map((bed) => {
              const config = bedStatusConfig[bed.status];
              return (
                <button
                  key={bed.id}
                  onClick={() => handleBedClick(bed)}
                  disabled={bed.status === 'maintenance'}
                  className={cn(
                    'aspect-square rounded-lg border flex flex-col items-center justify-center p-1 transition-all',
                    config.bg,
                    bed.status !== 'maintenance' && 'cursor-pointer'
                  )}
                  title={`Bed ${bed.bedNumber} - ${config.label}${bed.currentAdmission ? ` (${bed.currentAdmission.patient.firstName} ${bed.currentAdmission.patient.lastName})` : ''}`}
                >
                  <BedDouble className={cn('h-5 w-5', config.color)} />
                  <span className={cn('text-xs font-semibold mt-0.5', config.color)}>
                    {bed.bedNumber.split('-')[1]}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      ))}

      {/* Bed Detail Modal */}
      <Modal
        isOpen={!!selectedBed}
        onClose={() => setSelectedBed(null)}
        title={`Bed ${selectedBed?.bedNumber}`}
        size="sm"
      >
        {selectedBed && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Status</span>
              <Badge variant={selectedBed.status === 'available' ? 'success' : selectedBed.status === 'occupied' ? 'danger' : 'warning'}>
                {bedStatusConfig[selectedBed.status].label}
              </Badge>
            </div>

            {selectedBed.status === 'occupied' && selectedBed.currentAdmission && (
              <>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {selectedBed.currentAdmission.patient.firstName}{' '}
                      {selectedBed.currentAdmission.patient.lastName}
                    </p>
                    <p className="text-xs text-gray-500">{selectedBed.currentAdmission.patient.patientId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span>Admitted: {formatDate(selectedBed.currentAdmission.admissionDate)}</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1">View Admission</Button>
                  <Button size="sm" variant="danger" className="flex-1">Discharge</Button>
                </div>
              </>
            )}

            {selectedBed.status === 'available' && (
              <div className="text-center py-4">
                <BedDouble className="h-12 w-12 text-green-400 mx-auto mb-3" />
                <p className="text-sm text-gray-600 mb-4">This bed is available for admission</p>
                <Button className="w-full">Admit Patient to this Bed</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
