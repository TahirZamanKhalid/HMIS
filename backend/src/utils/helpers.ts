import { prisma } from '../config/database';

/**
 * Generate a unique patient ID in the format PAT-YYYY-NNNNNN
 */
export const generatePatientId = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `PAT-${year}-`;

  // Find the highest patient ID for this year
  const lastPatient = await prisma.patient.findFirst({
    where: {
      patientId: {
        startsWith: prefix,
      },
    },
    orderBy: {
      patientId: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastPatient) {
    const lastNumber = parseInt(lastPatient.patientId.split('-')[2], 10);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${String(nextNumber).padStart(6, '0')}`;
};

/**
 * Generate a unique invoice number in the format INV-YYYY-NNNNNN
 */
export const generateInvoiceNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;

  const lastInvoice = await prisma.invoice.findFirst({
    where: {
      invoiceNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      invoiceNumber: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastInvoice) {
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split('-')[2], 10);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${String(nextNumber).padStart(6, '0')}`;
};

/**
 * Generate a unique claim number in the format CLM-YYYY-NNNNNN
 */
export const generateClaimNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `CLM-${year}-`;

  const lastClaim = await prisma.insuranceClaim.findFirst({
    where: {
      claimNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      claimNumber: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastClaim) {
    const lastNumber = parseInt(lastClaim.claimNumber.split('-')[2], 10);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${String(nextNumber).padStart(6, '0')}`;
};

/**
 * Generate a unique employee ID in the format EMP-NNNNNN
 */
export const generateEmployeeId = async (): Promise<string> => {
  const lastUser = await prisma.user.findFirst({
    where: {
      employeeId: {
        startsWith: 'EMP-',
      },
    },
    orderBy: {
      employeeId: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastUser) {
    const parts = lastUser.employeeId.split('-');
    nextNumber = parseInt(parts[1], 10) + 1;
  }

  return `EMP-${String(nextNumber).padStart(6, '0')}`;
};

/**
 * Calculate BMI from weight (kg) and height (cm)
 */
export const calculateBMI = (weight: number, height: number): number => {
  const heightInMeters = height / 100;
  return parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(2));
};

/**
 * Calculate age from date of birth
 */
export const calculateAge = (dateOfBirth: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
};

/**
 * Get start and end of day
 */
export const getDayRange = (date: Date = new Date()): { start: Date; end: Date } => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

/**
 * Get start and end of month
 */
export const getMonthRange = (date: Date = new Date()): { start: Date; end: Date } => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
};

/**
 * Parse date range from query params
 */
export const parseDateRange = (
  startDate?: string,
  endDate?: string
): { start: Date; end: Date } => {
  const start = startDate ? new Date(startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
  const end = endDate ? new Date(endDate) : new Date();
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

/**
 * Safe number parsing with default value
 */
export const safeParseFloat = (value: unknown, defaultValue = 0): number => {
  const num = parseFloat(String(value));
  return isNaN(num) ? defaultValue : num;
};

/**
 * Format currency
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
  }).format(amount);
};

/**
 * Slugify a string
 */
export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};
