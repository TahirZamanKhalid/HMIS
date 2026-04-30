// ─── Auth ────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  facilityId?: string;
  facilityName?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'doctor'
  | 'nurse'
  | 'pharmacist'
  | 'lab_technician'
  | 'billing_clerk'
  | 'receptionist'
  | 'insurance_officer';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

// ─── Patient ─────────────────────────────────────────────────────────────────
export interface Patient {
  id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  bloodGroup?: BloodGroup;
  maritalStatus?: MaritalStatus;
  nationalId?: string;
  phone: string;
  email?: string;
  address: Address;
  emergencyContact: EmergencyContact;
  insurance?: PatientInsurance;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type MaritalStatus = 'single' | 'married' | 'divorced' | 'widowed';

export interface Address {
  street: string;
  city: string;
  district: string;
  region: string;
  country: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface PatientInsurance {
  schemeId: string;
  schemeName: string;
  memberId: string;
  expiryDate: string;
  coverageType: string;
}

// ─── OPD ─────────────────────────────────────────────────────────────────────
export interface Appointment {
  id: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId' | 'phone'>;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  appointmentDate: string;
  appointmentTime: string;
  type: AppointmentType;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  token?: number;
  createdAt: string;
}

export type AppointmentType = 'walk_in' | 'scheduled' | 'emergency';
export type AppointmentStatus =
  | 'scheduled'
  | 'waiting'
  | 'in_consultation'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export interface Consultation {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  visitDate: string;
  chiefComplaint: string;
  historyOfPresentIllness?: string;
  pastMedicalHistory?: string;
  vitals: Vitals;
  examination?: string;
  diagnoses: Diagnosis[];
  prescriptions: PrescriptionItem[];
  labOrders: LabOrder[];
  referrals: Referral[];
  followUpDate?: string;
  notes?: string;
  createdAt: string;
}

export interface Vitals {
  temperature?: number;
  pulse?: number;
  respiratoryRate?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  oxygenSaturation?: number;
  weight?: number;
  height?: number;
  bmi?: number;
}

export interface Diagnosis {
  icdCode: string;
  description: string;
  type: 'primary' | 'secondary';
}

export interface PrescriptionItem {
  drugId: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  route: string;
  instructions?: string;
  quantity: number;
}

export interface LabOrder {
  testId: string;
  testName: string;
  priority: 'routine' | 'urgent' | 'stat';
  notes?: string;
}

export interface Referral {
  speciality: string;
  facility?: string;
  reason: string;
  urgency: 'routine' | 'urgent' | 'emergency';
}

// ─── IPD ─────────────────────────────────────────────────────────────────────
export interface Admission {
  id: string;
  admissionNumber: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId' | 'dateOfBirth' | 'gender'>;
  wardId: string;
  wardName: string;
  bedId: string;
  bedNumber: string;
  admittingDoctorId: string;
  admittingDoctorName: string;
  admissionDate: string;
  dischargeDate?: string;
  admissionType: AdmissionType;
  diagnosis: string;
  status: AdmissionStatus;
  notes?: string;
  createdAt: string;
}

export type AdmissionType = 'emergency' | 'elective' | 'maternity' | 'transfer';
export type AdmissionStatus = 'active' | 'discharged' | 'transferred' | 'absconded';

export interface Ward {
  id: string;
  name: string;
  type: WardType;
  totalBeds: number;
  availableBeds: number;
  beds: Bed[];
}

export type WardType = 'general' | 'maternity' | 'pediatric' | 'icu' | 'surgical' | 'medical';

export interface Bed {
  id: string;
  bedNumber: string;
  wardId: string;
  status: BedStatus;
  currentAdmission?: Pick<Admission, 'id' | 'admissionNumber' | 'patient' | 'admissionDate'>;
}

export type BedStatus = 'available' | 'occupied' | 'maintenance' | 'reserved';

// ─── Pharmacy ─────────────────────────────────────────────────────────────────
export interface Drug {
  id: string;
  name: string;
  genericName: string;
  brandName?: string;
  category: string;
  dosageForm: string;
  strength: string;
  unit: string;
  price: number;
  isActive: boolean;
}

export interface DrugInventory {
  id: string;
  drugId: string;
  drug: Pick<Drug, 'name' | 'genericName' | 'dosageForm' | 'strength' | 'unit'>;
  batchNumber: string;
  expiryDate: string;
  quantityReceived: number;
  quantityAvailable: number;
  reorderLevel: number;
  purchasePrice: number;
  sellingPrice: number;
  supplier: string;
  receivedDate: string;
}

export interface Prescription {
  id: string;
  consultationId: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId'>;
  doctorName: string;
  prescribedDate: string;
  status: PrescriptionStatus;
  items: PrescriptionItem[];
}

export type PrescriptionStatus = 'pending' | 'partially_dispensed' | 'dispensed' | 'cancelled';

// ─── Laboratory ──────────────────────────────────────────────────────────────
export interface LabTest {
  id: string;
  name: string;
  category: string;
  normalRange?: string;
  unit?: string;
  price: number;
  turnaroundTime: number; // hours
}

export interface LabRequest {
  id: string;
  requestNumber: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId'>;
  doctorName: string;
  requestDate: string;
  priority: 'routine' | 'urgent' | 'stat';
  status: LabRequestStatus;
  tests: LabRequestTest[];
  sampleCollectedAt?: string;
  completedAt?: string;
}

export type LabRequestStatus =
  | 'pending'
  | 'sample_collected'
  | 'processing'
  | 'completed'
  | 'cancelled';

export interface LabRequestTest {
  testId: string;
  testName: string;
  result?: string;
  unit?: string;
  normalRange?: string;
  isAbnormal?: boolean;
  remarks?: string;
}

// ─── Billing ─────────────────────────────────────────────────────────────────
export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId'>;
  admissionId?: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  insuranceCoverage: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: InvoiceStatus;
  payments: Payment[];
}

export type InvoiceStatus = 'draft' | 'pending' | 'partial' | 'paid' | 'cancelled' | 'refunded';

export interface InvoiceItem {
  id: string;
  type: 'consultation' | 'medication' | 'laboratory' | 'bed_charge' | 'procedure' | 'other';
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  paymentDate: string;
  receivedBy: string;
}

export type PaymentMethod = 'cash' | 'card' | 'mobile_money' | 'insurance' | 'bank_transfer';

// ─── Insurance ───────────────────────────────────────────────────────────────
export interface InsuranceScheme {
  id: string;
  name: string;
  type: 'nhif' | 'private' | 'community';
  coveragePercent: number;
  coverageTypes: string[];
  isActive: boolean;
  contactPerson?: string;
  contactPhone?: string;
}

export interface InsuranceClaim {
  id: string;
  claimNumber: string;
  patientId: string;
  patient: Pick<Patient, 'firstName' | 'lastName' | 'patientId'>;
  schemeId: string;
  schemeName: string;
  invoiceId: string;
  invoiceNumber: string;
  submissionDate: string;
  claimedAmount: number;
  approvedAmount?: number;
  status: ClaimStatus;
  rejectionReason?: string;
  processedDate?: string;
}

export type ClaimStatus =
  | 'pending'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'paid';

// ─── Facility ─────────────────────────────────────────────────────────────────
export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  level: string;
  district: string;
  region: string;
  phone: string;
  email?: string;
  isActive: boolean;
  departments: Department[];
}

export type FacilityType = 'hospital' | 'clinic' | 'health_center' | 'dispensary';

export interface Department {
  id: string;
  name: string;
  facilityId: string;
  headDoctorId?: string;
  headDoctorName?: string;
  isActive: boolean;
}

// ─── Reports ─────────────────────────────────────────────────────────────────
export interface ReportFilter {
  startDate: string;
  endDate: string;
  facilityId?: string;
  departmentId?: string;
}

export interface OPDReport {
  totalVisits: number;
  newPatients: number;
  revisits: number;
  byDepartment: { department: string; count: number }[];
  byDay: { date: string; count: number }[];
  topDiagnoses: { diagnosis: string; count: number }[];
}

export interface FinancialReport {
  totalRevenue: number;
  collected: number;
  outstanding: number;
  byDepartment: { department: string; revenue: number }[];
  byPaymentMethod: { method: string; amount: number }[];
  byDay: { date: string; revenue: number }[];
}

// ─── API Response ─────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  todayOPDPatients: number;
  activeAdmissions: number;
  todayRevenue: number;
  pendingLabTests: number;
  lowStockDrugs: number;
  pendingClaims: number;
  opdTrend: { date: string; count: number }[];
  revenueByDepartment: { department: string; revenue: number }[];
  admissionTypes: { type: string; count: number }[];
  bedOccupancy: { ward: string; occupied: number; total: number }[];
  recentActivities: Activity[];
}

export interface Activity {
  id: string;
  type: string;
  description: string;
  user: string;
  timestamp: string;
}
