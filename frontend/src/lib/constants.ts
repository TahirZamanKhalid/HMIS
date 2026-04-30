export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  NURSE: 'nurse',
  PHARMACIST: 'pharmacist',
  LAB_TECHNICIAN: 'lab_technician',
  BILLING_CLERK: 'billing_clerk',
  RECEPTIONIST: 'receptionist',
  INSURANCE_OFFICER: 'insurance_officer',
} as const;

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: ['*'],
  admin: [
    'dashboard', 'patients', 'opd', 'ipd', 'pharmacy', 'laboratory',
    'billing', 'insurance', 'reports', 'admin.users', 'admin.facility',
  ],
  doctor: ['dashboard', 'patients', 'opd', 'ipd', 'laboratory', 'reports.opd', 'reports.ipd'],
  nurse: ['dashboard', 'patients', 'opd', 'ipd', 'laboratory'],
  pharmacist: ['dashboard', 'pharmacy', 'patients'],
  lab_technician: ['dashboard', 'laboratory', 'patients'],
  billing_clerk: ['dashboard', 'billing', 'patients', 'reports.financial'],
  receptionist: ['dashboard', 'patients', 'opd'],
  insurance_officer: ['dashboard', 'insurance', 'billing', 'patients'],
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
