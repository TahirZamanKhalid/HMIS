import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DRUG_FREQUENCIES, DRUG_ROUTES } from '../../lib/constants';

const schema = z.object({
  chiefComplaint: z.string().min(1, 'Required'),
  historyOfPresentIllness: z.string().optional(),
  pastMedicalHistory: z.string().optional(),
  temperature: z.string().optional(),
  pulse: z.string().optional(),
  respiratoryRate: z.string().optional(),
  bpSystolic: z.string().optional(),
  bpDiastolic: z.string().optional(),
  oxygenSaturation: z.string().optional(),
  weight: z.string().optional(),
  height: z.string().optional(),
  examination: z.string().optional(),
  diagnoses: z.array(z.object({
    icdCode: z.string().min(1, 'Required'),
    description: z.string().min(1, 'Required'),
    type: z.enum(['primary', 'secondary']),
  })),
  prescriptions: z.array(z.object({
    drugName: z.string().min(1, 'Required'),
    dosage: z.string().min(1, 'Required'),
    frequency: z.string().min(1, 'Required'),
    duration: z.string().min(1, 'Required'),
    route: z.string().min(1, 'Required'),
    quantity: z.number().min(1),
    instructions: z.string().optional(),
  })),
  labOrders: z.array(z.object({
    testName: z.string().min(1, 'Required'),
    priority: z.enum(['routine', 'urgent', 'stat']),
    notes: z.string().optional(),
  })),
  followUpDate: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function ConsultationForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');
  const [activeSection, setActiveSection] = useState<'S' | 'O' | 'A' | 'P'>('S');
  const [diagSearch, setDiagSearch] = useState('');
  const [drugSearch, setDrugSearch] = useState('');

  const { register, control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      diagnoses: [{ icdCode: '', description: '', type: 'primary' }],
      prescriptions: [],
      labOrders: [],
    },
  });

  const diagArray = useFieldArray({ control, name: 'diagnoses' });
  const rxArray = useFieldArray({ control, name: 'prescriptions' });
  const labArray = useFieldArray({ control, name: 'labOrders' });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      api.post('/opd/consultations', { ...data, appointmentId }),
    onSuccess: () => {
      toast.success('Consultation saved!');
      navigate('/opd/queue');
    },
    onError: () => toast.error('Failed to save consultation.'),
  });

  const sections = [
    { id: 'S' as const, label: 'Subjective', sublabel: 'History & complaints' },
    { id: 'O' as const, label: 'Objective', sublabel: 'Vitals & examination' },
    { id: 'A' as const, label: 'Assessment', sublabel: 'Diagnoses' },
    { id: 'P' as const, label: 'Plan', sublabel: 'Prescriptions & orders' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate(-1)}>Back</Button>
        <h1 className="text-2xl font-bold text-gray-900">SOAP Consultation</h1>
      </div>

      {/* SOAP Tabs */}
      <div className="flex rounded-xl bg-gray-100 p-1 gap-1">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`flex-1 rounded-lg py-2.5 px-3 text-sm font-medium transition-all ${
              activeSection === s.id ? 'bg-white shadow text-primary-700' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span className="font-bold">{s.id}</span>
            <span className="ml-1 hidden sm:inline">- {s.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
        {/* S - Subjective */}
        {activeSection === 'S' && (
          <Card>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Subjective</h2>
            <div className="space-y-4">
              <Textarea label="Chief Complaint" required rows={2} placeholder="Main presenting complaint..." error={errors.chiefComplaint?.message} {...register('chiefComplaint')} />
              <Textarea label="History of Present Illness" rows={4} placeholder="Detailed history..." {...register('historyOfPresentIllness')} />
              <Textarea label="Past Medical History" rows={3} placeholder="Previous conditions, surgeries, allergies..." {...register('pastMedicalHistory')} />
            </div>
          </Card>
        )}

        {/* O - Objective */}
        {activeSection === 'O' && (
          <Card>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Objective</h2>
            <div className="space-y-6">
              <div>
                <h3 className="font-medium text-gray-700 mb-3">Vital Signs</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Input label="Temperature (°C)" type="number" step="0.1" placeholder="36.5" {...register('temperature')} />
                  <Input label="Pulse (bpm)" type="number" placeholder="72" {...register('pulse')} />
                  <Input label="Resp. Rate (/min)" type="number" placeholder="18" {...register('respiratoryRate')} />
                  <Input label="BP Systolic" type="number" placeholder="120" {...register('bpSystolic')} />
                  <Input label="BP Diastolic" type="number" placeholder="80" {...register('bpDiastolic')} />
                  <Input label="SpO2 (%)" type="number" placeholder="98" {...register('oxygenSaturation')} />
                  <Input label="Weight (kg)" type="number" step="0.1" placeholder="70" {...register('weight')} />
                  <Input label="Height (cm)" type="number" placeholder="170" {...register('height')} />
                </div>
              </div>
              <Textarea label="Physical Examination" rows={4} placeholder="Examination findings..." {...register('examination')} />
            </div>
          </Card>
        )}

        {/* A - Assessment */}
        {activeSection === 'A' && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Assessment (Diagnoses)</h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => diagArray.append({ icdCode: '', description: '', type: 'secondary' })}
              >
                Add Diagnosis
              </Button>
            </div>

            {/* ICD Search hint */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={diagSearch}
                onChange={(e) => setDiagSearch(e.target.value)}
                placeholder="Search ICD-10 codes..."
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="space-y-4">
              {diagArray.fields.map((field, i) => (
                <div key={field.id} className="flex gap-3 items-start p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 grid grid-cols-3 gap-3">
                    <Input label="ICD-10 Code" placeholder="J00" {...register(`diagnoses.${i}.icdCode`)} />
                    <Input label="Description" placeholder="Acute nasopharyngitis" className="col-span-2" {...register(`diagnoses.${i}.description`)} />
                  </div>
                  <div className="flex items-end gap-2 pb-0.5">
                    <Select
                      label="Type"
                      options={[{ value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }]}
                      {...register(`diagnoses.${i}.type`)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:bg-red-50 mb-0.5"
                      onClick={() => diagArray.remove(i)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* P - Plan */}
        {activeSection === 'P' && (
          <div className="space-y-6">
            {/* Prescriptions */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Prescriptions</h2>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() =>
                    rxArray.append({ drugName: '', dosage: '', frequency: DRUG_FREQUENCIES[0], duration: '7 days', route: DRUG_ROUTES[0], quantity: 14, instructions: '' })
                  }
                >
                  Add Drug
                </Button>
              </div>
              {rxArray.fields.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">No prescriptions added yet.</p>
              )}
              {rxArray.fields.map((field, i) => (
                <div key={field.id} className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-start mb-3">
                    <Badge variant="info">Rx {i + 1}</Badge>
                    <Button type="button" variant="ghost" size="sm" className="text-red-500" onClick={() => rxArray.remove(i)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Drug Name" required placeholder="Amoxicillin 500mg" {...register(`prescriptions.${i}.drugName`)} />
                    <Input label="Dosage" required placeholder="1 tablet" {...register(`prescriptions.${i}.dosage`)} />
                    <Select label="Frequency" required options={DRUG_FREQUENCIES.map((f) => ({ value: f, label: f }))} {...register(`prescriptions.${i}.frequency`)} />
                    <Select label="Route" required options={DRUG_ROUTES.map((r) => ({ value: r, label: r }))} {...register(`prescriptions.${i}.route`)} />
                    <Input label="Duration" required placeholder="7 days" {...register(`prescriptions.${i}.duration`)} />
                    <Input label="Quantity" type="number" required {...register(`prescriptions.${i}.quantity`, { valueAsNumber: true })} />
                  </div>
                  <Input label="Instructions" placeholder="Take with food" className="mt-3" {...register(`prescriptions.${i}.instructions`)} />
                </div>
              ))}
            </Card>

            {/* Lab Orders */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Lab Orders</h2>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => labArray.append({ testName: '', priority: 'routine', notes: '' })}
                >
                  Add Test
                </Button>
              </div>
              {labArray.fields.map((field, i) => (
                <div key={field.id} className="flex gap-3 items-end mb-3">
                  <Input label="Test Name" placeholder="Full Blood Count" {...register(`labOrders.${i}.testName`)} />
                  <Select
                    label="Priority"
                    options={[
                      { value: 'routine', label: 'Routine' },
                      { value: 'urgent', label: 'Urgent' },
                      { value: 'stat', label: 'STAT' },
                    ]}
                    {...register(`labOrders.${i}.priority`)}
                  />
                  <Input label="Notes" placeholder="Optional notes" {...register(`labOrders.${i}.notes`)} />
                  <Button type="button" variant="ghost" size="sm" className="text-red-500 mb-0.5" onClick={() => labArray.remove(i)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {labArray.fields.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">No lab orders added yet.</p>
              )}
            </Card>

            {/* Follow-up + Notes */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Follow-up & Notes</h2>
              <Input label="Follow-up Date" type="date" {...register('followUpDate')} />
              <Textarea label="Additional Notes" rows={3} placeholder="Other instructions or referrals..." className="mt-4" {...register('notes')} />
            </Card>
          </div>
        )}

        {/* Navigation + Submit */}
        <div className="flex justify-between mt-4">
          <div className="flex gap-2">
            {activeSection !== 'S' && (
              <Button type="button" variant="outline" onClick={() => {
                const order = ['S', 'O', 'A', 'P'] as const;
                setActiveSection(order[order.indexOf(activeSection) - 1]);
              }}>
                Previous
              </Button>
            )}
            {activeSection !== 'P' && (
              <Button type="button" onClick={() => {
                const order = ['S', 'O', 'A', 'P'] as const;
                setActiveSection(order[order.indexOf(activeSection) + 1]);
              }}>
                Next Section
              </Button>
            )}
          </div>
          <Button type="submit" isLoading={mutation.isPending} leftIcon={<Save className="h-4 w-4" />}>
            Save Consultation
          </Button>
        </div>
      </form>
    </div>
  );
}
