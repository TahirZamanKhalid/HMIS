import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, User, Phone, AlertCircle, Shield, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { BLOOD_GROUPS, GENDERS, MARITAL_STATUSES } from '../../lib/constants';

const schema = z.object({
  firstName: z.string().min(2, 'Required'),
  lastName: z.string().min(2, 'Required'),
  dateOfBirth: z.string().min(1, 'Required'),
  gender: z.enum(['male', 'female', 'other']),
  bloodGroup: z.string().optional(),
  maritalStatus: z.string().optional(),
  nationalId: z.string().optional(),
  phone: z.string().min(10, 'Enter valid phone number'),
  email: z.string().email().optional().or(z.literal('')),
  street: z.string().min(1, 'Required'),
  city: z.string().min(1, 'Required'),
  district: z.string().min(1, 'Required'),
  region: z.string().min(1, 'Required'),
  country: z.string().default('Tanzania'),
  emergencyName: z.string().min(2, 'Required'),
  emergencyRelationship: z.string().min(1, 'Required'),
  emergencyPhone: z.string().min(10, 'Required'),
  insuranceSchemeId: z.string().optional(),
  insuranceMemberId: z.string().optional(),
  insuranceExpiryDate: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const STEPS = [
  { id: 1, label: 'Demographics', icon: <User className="h-4 w-4" /> },
  { id: 2, label: 'Contact', icon: <Phone className="h-4 w-4" /> },
  { id: 3, label: 'Emergency Contact', icon: <AlertCircle className="h-4 w-4" /> },
  { id: 4, label: 'Insurance', icon: <Shield className="h-4 w-4" /> },
];

export default function PatientRegistration() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  const {
    register,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { country: 'Tanzania', gender: 'male' },
  });

  const firstName = watch('firstName');
  const lastName = watch('lastName');
  const previewId = firstName && lastName
    ? `PT-${new Date().getFullYear()}-XXXX`
    : 'PT-YYYY-XXXX';

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      api.post('/patients', {
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        maritalStatus: data.maritalStatus,
        nationalId: data.nationalId,
        phone: data.phone,
        email: data.email,
        address: {
          street: data.street,
          city: data.city,
          district: data.district,
          region: data.region,
          country: data.country,
        },
        emergencyContact: {
          name: data.emergencyName,
          relationship: data.emergencyRelationship,
          phone: data.emergencyPhone,
        },
        ...(data.insuranceSchemeId && {
          insurance: {
            schemeId: data.insuranceSchemeId,
            memberId: data.insuranceMemberId,
            expiryDate: data.insuranceExpiryDate,
          },
        }),
      }),
    onSuccess: (res) => {
      toast.success('Patient registered successfully!');
      navigate(`/patients/${res.data.data.id}`);
    },
    onError: () => toast.error('Failed to register patient. Please try again.'),
  });

  const stepFields: Record<number, (keyof FormData)[]> = {
    1: ['firstName', 'lastName', 'dateOfBirth', 'gender'],
    2: ['phone', 'street', 'city', 'district', 'region'],
    3: ['emergencyName', 'emergencyRelationship', 'emergencyPhone'],
    4: [],
  };

  const handleNext = async () => {
    const valid = await trigger(stepFields[step]);
    if (valid) setStep((s) => s + 1);
  };

  const onSubmit = (data: FormData) => mutation.mutate(data);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Register New Patient</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Patient ID Preview: <span className="font-mono font-semibold text-primary-700">{previewId}</span>
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className="flex items-center gap-2">
              <div
                className={`flex items-center justify-center h-8 w-8 rounded-full text-sm font-semibold transition-colors ${
                  step > s.id
                    ? 'bg-green-500 text-white'
                    : step === s.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > s.id ? <Check className="h-4 w-4" /> : s.id}
              </div>
              <span className={`text-sm font-medium hidden sm:block ${step === s.id ? 'text-primary-700' : 'text-gray-500'}`}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 ${step > s.id ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          {/* Step 1: Demographics */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <User className="h-5 w-5 text-primary-600" />
                Demographics
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <Input label="First Name" required error={errors.firstName?.message} {...register('firstName')} />
                <Input label="Last Name" required error={errors.lastName?.message} {...register('lastName')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Date of Birth" type="date" required error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
                <Select
                  label="Gender"
                  required
                  options={GENDERS}
                  error={errors.gender?.message}
                  {...register('gender')}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Blood Group"
                  options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))}
                  placeholder="Select blood group"
                  {...register('bloodGroup')}
                />
                <Select
                  label="Marital Status"
                  options={MARITAL_STATUSES}
                  placeholder="Select status"
                  {...register('maritalStatus')}
                />
              </div>
              <Input label="National ID" placeholder="XXXXXXXXXX" {...register('nationalId')} />
            </div>
          )}

          {/* Step 2: Contact */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Phone className="h-5 w-5 text-primary-600" />
                Contact Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Phone Number" required placeholder="0700000000" error={errors.phone?.message} {...register('phone')} />
                <Input label="Email" type="email" placeholder="patient@email.com" error={errors.email?.message} {...register('email')} />
              </div>
              <h3 className="font-medium text-gray-700">Address</h3>
              <Input label="Street / Village" required error={errors.street?.message} {...register('street')} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="City / Town" required error={errors.city?.message} {...register('city')} />
                <Input label="District" required error={errors.district?.message} {...register('district')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Region" required error={errors.region?.message} {...register('region')} />
                <Input label="Country" required {...register('country')} />
              </div>
            </div>
          )}

          {/* Step 3: Emergency Contact */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-primary-600" />
                Emergency Contact
              </h2>
              <Input label="Full Name" required error={errors.emergencyName?.message} {...register('emergencyName')} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Relationship" required placeholder="Spouse, Parent, Sibling..." error={errors.emergencyRelationship?.message} {...register('emergencyRelationship')} />
                <Input label="Phone Number" required placeholder="0700000000" error={errors.emergencyPhone?.message} {...register('emergencyPhone')} />
              </div>
            </div>
          )}

          {/* Step 4: Insurance */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary-600" />
                Insurance Information
              </h2>
              <p className="text-sm text-gray-500">Insurance is optional. Leave blank if not applicable.</p>
              <Input label="Insurance Scheme ID" placeholder="e.g. NHIF" {...register('insuranceSchemeId')} />
              <Input label="Member ID / Card Number" {...register('insuranceMemberId')} />
              <Input label="Expiry Date" type="date" {...register('insuranceExpiryDate')} />
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-6 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((s) => s - 1)}
              disabled={step === 1}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
            >
              Back
            </Button>
            {step < 4 ? (
              <Button type="button" onClick={handleNext} rightIcon={<ChevronRight className="h-4 w-4" />}>
                Next
              </Button>
            ) : (
              <Button type="submit" isLoading={mutation.isPending} leftIcon={<Check className="h-4 w-4" />}>
                Register Patient
              </Button>
            )}
          </div>
        </Card>
      </form>
    </div>
  );
}
