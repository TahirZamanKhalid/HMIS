export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  DOCTOR: 'DOCTOR',
  NURSE: 'NURSE',
  PHARMACIST: 'PHARMACIST',
  LAB_TECHNICIAN: 'LAB_TECHNICIAN',
  ACCOUNTANT: 'ACCOUNTANT',
  RECEPTIONIST: 'RECEPTIONIST',
  INSURANCE_OFFICER: 'INSURANCE_OFFICER',
} as const;

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN: ['*'],
  ADMIN: [
    'dashboard', 'patients', 'opd', 'ipd', 'pharmacy', 'laboratory',
    'billing', 'insurance', 'reports', 'admin.users', 'admin.facility',
  ],
  DOCTOR: ['dashboard', 'patients', 'opd', 'ipd', 'laboratory', 'reports'],
  NURSE: ['dashboard', 'patients', 'opd', 'ipd', 'laboratory'],
  PHARMACIST: ['dashboard', 'pharmacy', 'patients'],
  LAB_TECHNICIAN: ['dashboard', 'laboratory', 'patients'],
  ACCOUNTANT: ['dashboard', 'billing', 'patients', 'reports'],
  RECEPTIONIST: ['dashboard', 'patients', 'opd', 'billing'],
  INSURANCE_OFFICER: ['dashboard', 'insurance', 'billing', 'patients'],
};

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export const MARITAL_STATUSES = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
];

export const APPOINTMENT_TYPES = [
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'emergency', label: 'Emergency' },
];

export const APPOINTMENT_STATUSES = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'in_consultation', label: 'In Consultation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No Show' },
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'mobile_money', label: 'Mobile Money' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
];

export const DRUG_FREQUENCIES = [
  'Once daily (OD)',
  'Twice daily (BD)',
  'Three times daily (TDS)',
  'Four times daily (QID)',
  'Every 4 hours',
  'Every 6 hours',
  'Every 8 hours',
  'Weekly',
  'As needed (PRN)',
  'Stat (immediately)',
];

export const DRUG_ROUTES = [
  'Oral (PO)',
  'Intravenous (IV)',
  'Intramuscular (IM)',
  'Subcutaneous (SC)',
  'Topical',
  'Sublingual (SL)',
  'Rectal (PR)',
  'Inhalation',
  'Ophthalmic',
  'Otic',
];

export const WARD_TYPES = [
  { value: 'general', label: 'General' },
  { value: 'maternity', label: 'Maternity' },
  { value: 'pediatric', label: 'Pediatric' },
  { value: 'icu', label: 'ICU' },
  { value: 'surgical', label: 'Surgical' },
  { value: 'medical', label: 'Medical' },
];

export const ITEMS_PER_PAGE = 20;
