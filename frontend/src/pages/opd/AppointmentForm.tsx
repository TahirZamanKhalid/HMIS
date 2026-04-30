import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { PatientSearch } from '../../components/shared/PatientSearch';
import { APPOINTMENT_TYPES } from '../../lib/constants';
import type { Patient } from '../../types';

const schema = z.object({
  patientId: z.string().min(1, 'Select a patient'),
  doctorId: z.string().min(1, 'Select a doctor'),
  departmentId: z.string().min(1, 'Select a department'),
  appointmentDate: z.string().min(1, 'Required'),
  appointmentTime: z.string().min(1, 'Required'),
  type: z.enum(['walk_in', 'scheduled', 'emergency']),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const mockDoctors = [
  { value: 'd1', label: 'Dr. John Kamau - General Medicine' },
  { value: 'd2', label: 'Dr. Sarah Njoroge - Pediatrics' },
  { value: 'd3', label: 'Dr. Michael Oduya - Surgery' },
];

const mockDepts = [
  { value: 'dep1', label: 'General Medicine' },
  { value: 'dep2', label: 'Pediatrics' },
  { value: 'dep3', label: 'Surgery' },
  { value: 'dep4', label: 'Obs/Gynecology' },
  { value: 'dep5', label: 'Orthopedics' },
];

export default function AppointmentForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const [selectedPatient, setSelectedPatient] = React.useState<Patient | null>(null);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      appointmentDate: new Date().toISOString().split('T')[0],
      type: 'walk_in',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit
        ? api.put(`/opd/appointments/${id}`, data)
        : api.post('/opd/appointments', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Appointment updated!' : 'Appointment created!');
      navigate('/opd/queue');
    },
    onError: () => toast.error('Failed to save appointment.'),
  });

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setValue('patientId', patient.id);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate(-1)}>
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Appointment' : 'New Appointment'}</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
        <Card>
          <div className="space-y-5">
            {/* Patient */}
            <div>
              <label className="form-label">Patient <span className="text-red-500">*</span></label>
              <PatientSearch
                onSelect={handlePatientSelect}
                selected={selectedPatient}
                onClear={() => { setSelectedPatient(null); setValue('patientId', ''); }}
              />
              {errors.patientId && <p className="mt-1 text-xs text-red-600">{errors.patientId.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Select label="Department" required options={mockDepts} placeholder="Select department" error={errors.departmentId?.message} {...register('departmentId')} />
              <Select label="Doctor" required options={mockDoctors} placeholder="Select doctor" error={errors.doctorId?.message} {...register('doctorId')} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input label="Date" type="date" required error={errors.appointmentDate?.message} {...register('appointmentDate')} />
              <Input label="Time" type="time" required error={errors.appointmentTime?.message} {...register('appointmentTime')} />
            </div>

            <Select
              label="Type"
              required
              options={APPOINTMENT_TYPES}
              error={errors.type?.message}
              {...register('type')}
            />

            <Input label="Reason for Visit" placeholder="Brief reason..." {...register('reason')} />
            <Input label="Notes" placeholder="Additional notes..." {...register('notes')} />
          </div>

          <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
            <Button type="submit" isLoading={mutation.isPending} leftIcon={<Save className="h-4 w-4" />}>
              {isEdit ? 'Update Appointment' : 'Create Appointment'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
