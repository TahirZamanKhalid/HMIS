import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { PatientSearch } from '../../components/shared/PatientSearch';
import type { Patient } from '../../types';

const schema = z.object({
  patientId: z.string().min(1, 'Select a patient'),
  wardId: z.string().min(1, 'Select a ward'),
  bedId: z.string().min(1, 'Select a bed'),
  admittingDoctorId: z.string().min(1, 'Select a doctor'),
  admissionDate: z.string().min(1, 'Required'),
  admissionType: z.enum(['emergency', 'elective', 'maternity', 'transfer']),
  diagnosis: z.string().min(1, 'Required'),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const mockWards = [
  { value: 'w1', label: 'General Ward A (8 available)' },
  { value: 'w2', label: 'Maternity Ward (4 available)' },
  { value: 'w3', label: 'ICU (2 available)' },
  { value: 'w4', label: 'Pediatric Ward (5 available)' },
];

const mockBeds = [
  { value: 'b1', label: 'GA-1' },
  { value: 'b4', label: 'GA-4' },
  { value: 'b7', label: 'GA-7' },
  { value: 'b10', label: 'GA-10' },
];

const mockDoctors = [
  { value: 'd1', label: 'Dr. John Kamau' },
  { value: 'd2', label: 'Dr. Sarah Njoroge' },
  { value: 'd3', label: 'Dr. Michael Oduya' },
];

export default function AdmissionForm() {
  const navigate = useNavigate();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      admissionDate: new Date().toISOString().split('T')[0],
      admissionType: 'elective',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post('/ipd/admissions', data),
    onSuccess: (res) => {
      toast.success('Patient admitted successfully!');
      navigate(`/ipd/admission/${res.data.data.id}`);
    },
    onError: () => toast.error('Failed to create admission.'),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate(-1)}>Back</Button>
        <h1 className="text-2xl font-bold text-gray-900">New Admission</h1>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
        <Card>
          <div className="space-y-5">
            <div>
              <label className="form-label">Patient <span className="text-red-500">*</span></label>
              <PatientSearch
                onSelect={(p) => { setSelectedPatient(p); setValue('patientId', p.id); }}
                selected={selectedPatient}
                onClear={() => { setSelectedPatient(null); setValue('patientId', ''); }}
              />
              {errors.patientId && <p className="mt-1 text-xs text-red-600">{errors.patientId.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Select label="Ward" required options={mockWards} placeholder="Select ward" error={errors.wardId?.message} {...register('wardId')} />
              <Select label="Bed" required options={mockBeds} placeholder="Select bed" error={errors.bedId?.message} {...register('bedId')} />
            </div>

            <Select label="Admitting Doctor" required options={mockDoctors} placeholder="Select doctor" error={errors.admittingDoctorId?.message} {...register('admittingDoctorId')} />

            <div className="grid grid-cols-2 gap-4">
              <Input label="Admission Date" type="date" required error={errors.admissionDate?.message} {...register('admissionDate')} />
              <Select
                label="Admission Type"
                required
                options={[
                  { value: 'emergency', label: 'Emergency' },
                  { value: 'elective', label: 'Elective' },
                  { value: 'maternity', label: 'Maternity' },
                  { value: 'transfer', label: 'Transfer' },
                ]}
                error={errors.admissionType?.message}
                {...register('admissionType')}
              />
            </div>

            <Input label="Admitting Diagnosis" required placeholder="Primary diagnosis on admission" error={errors.diagnosis?.message} {...register('diagnosis')} />
            <Textarea label="Notes" rows={3} placeholder="Additional notes..." {...register('notes')} />
          </div>

          <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
            <Button type="submit" isLoading={mutation.isPending} leftIcon={<Save className="h-4 w-4" />}>
              Admit Patient
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
