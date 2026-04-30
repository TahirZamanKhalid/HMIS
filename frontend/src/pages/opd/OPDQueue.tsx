import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, Stethoscope, CheckCircle, AlertTriangle, Plus, RefreshCw } from 'lucide-react';
import api from '../../lib/api';
import type { Appointment } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge, statusBadge } from '../../components/ui/Badge';
import { cn } from '../../lib/utils';

const mockQueue: Appointment[] = Array.from({ length: 12 }, (_, i) => ({
  id: `${i + 1}`,
  patientId: `p${i}`,
  patient: {
    firstName: ['John', 'Mary', 'James', 'Grace', 'Peter', 'Amina', 'Robert', 'Fatuma', 'David', 'Rose', 'Ali', 'Joan'][i],
    lastName: ['Doe', 'Smith', 'Brown', 'Njoroge', 'Omondi', 'Hassan', 'Kamau', 'Mwangi', 'Otieno', 'Wanjiku', 'Said', 'Mutua'][i],
    patientId: `PT-2024-${1000 + i}`,
    phone: '0712345678',
  },
  doctorId: 'd1',
  doctorName: 'Dr. Kamau',
  departmentId: 'dep1',
  departmentName: 'General Medicine',
  appointmentDate: new Date().toISOString().split('T')[0],
  appointmentTime: `${8 + Math.floor(i / 2)}:${i % 2 === 0 ? '00' : '30'}`,
  type: (['walk_in', 'scheduled', 'emergency', 'walk_in', 'scheduled', 'walk_in', 'emergency', 'scheduled', 'walk_in', 'walk_in', 'scheduled', 'walk_in'] as const)[i],
  status: (['waiting', 'waiting', 'in_consultation', 'waiting', 'completed', 'waiting', 'completed', 'waiting', 'completed', 'waiting', 'waiting', 'scheduled'] as const)[i],
  token: i + 1,
  createdAt: new Date(Date.now() - i * 15 * 60 * 1000).toISOString(),
}));

function WaitTimer({ since }: { since: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const calc = () => {
      const ms = Date.now() - new Date(since).getTime();
      setElapsed(Math.floor(ms / 60000));
    };
    calc();
    const id = setInterval(calc, 30000);
    return () => clearInterval(id);
  }, [since]);

  const color = elapsed < 15 ? 'text-green-600' : elapsed < 30 ? 'text-yellow-600' : 'text-red-600';

  return (
    <span className={cn('text-xs font-semibold', color)}>
      {elapsed}m wait
    </span>
  );
}

const typeColors: Record<string, string> = {
  emergency: 'border-l-red-500 bg-red-50',
  walk_in: 'border-l-blue-400 bg-blue-50/30',
  scheduled: 'border-l-green-400 bg-green-50/30',
};

export default function OPDQueue() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'waiting' | 'in_consultation' | 'completed'>('all');

  const { data: queue, isLoading } = useQuery<Appointment[]>({
    queryKey: ['opd-queue'],
    queryFn: () => api.get('/opd/queue').then((r) => r.data.data),
    refetchInterval: 30_000,
    placeholderData: mockQueue,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/opd/appointments/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['opd-queue'] }),
  });

  const filtered = (queue ?? []).filter(
    (a) => filter === 'all' || a.status === filter
  );

  const counts = {
    all: queue?.length ?? 0,
    waiting: queue?.filter((a) => a.status === 'waiting').length ?? 0,
    in_consultation: queue?.filter((a) => a.status === 'in_consultation').length ?? 0,
    completed: queue?.filter((a) => a.status === 'completed').length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">OPD Queue</h1>
          <p className="text-sm text-gray-500">Real-time patient queue management</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => queryClient.invalidateQueries({ queryKey: ['opd-queue'] })}
          >
            Refresh
          </Button>
          <Link to="/opd/appointment/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Add Patient</Button>
          </Link>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        {(['all', 'waiting', 'in_consultation', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'p-3 rounded-xl border text-left transition-colors',
              filter === f
                ? 'border-primary-400 bg-primary-50'
                : 'border-gray-200 bg-white hover:bg-gray-50'
            )}
          >
            <p className="text-2xl font-bold text-gray-900">{counts[f]}</p>
            <p className="text-xs text-gray-500 capitalize mt-0.5">
              {f === 'in_consultation' ? 'In Consultation' : f === 'all' ? 'Total' : f.charAt(0).toUpperCase() + f.slice(1)}
            </p>
          </button>
        ))}
      </div>

      {/* Queue Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((appt) => (
            <div
              key={appt.id}
              className={cn(
                'bg-white rounded-xl border-l-4 border border-gray-200 p-4 shadow-sm',
                typeColors[appt.type] || 'border-l-gray-300'
              )}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="h-8 w-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
                    #{appt.token}
                  </span>
                  <div>
                    <p className="font-semibold text-sm text-gray-900">
                      {appt.patient.firstName} {appt.patient.lastName}
                    </p>
                    <p className="text-xs text-gray-500">{appt.patient.patientId}</p>
                  </div>
                </div>
                {appt.type === 'emergency' && (
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                )}
              </div>

              <div className="flex items-center justify-between mb-3">
                {statusBadge(appt.type)}
                {statusBadge(appt.status)}
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                <Clock className="h-3.5 w-3.5" />
                <span>{appt.appointmentTime}</span>
                <span>&middot;</span>
                {appt.status === 'waiting' && (
                  <WaitTimer since={appt.createdAt} />
                )}
              </div>

              <p className="text-xs text-gray-500 mb-3">{appt.departmentName} &middot; {appt.doctorName}</p>

              {/* Actions */}
              <div className="flex gap-2">
                {appt.status === 'waiting' && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs"
                    leftIcon={<Stethoscope className="h-3.5 w-3.5" />}
                    onClick={() => updateStatus.mutate({ id: appt.id, status: 'in_consultation' })}
                  >
                    Start
                  </Button>
                )}
                {appt.status === 'in_consultation' && (
                  <>
                    <Link to={`/opd/consultation/new?appointmentId=${appt.id}`} className="flex-1">
                      <Button size="sm" className="w-full text-xs" leftIcon={<Stethoscope className="h-3.5 w-3.5" />}>
                        Consult
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      leftIcon={<CheckCircle className="h-3.5 w-3.5" />}
                      onClick={() => updateStatus.mutate({ id: appt.id, status: 'completed' })}
                    >
                      Done
                    </Button>
                  </>
                )}
                {appt.status === 'completed' && (
                  <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5" /> Completed
                  </span>
                )}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-3 py-16 text-center text-gray-400">
              <Clock className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No patients in queue</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
