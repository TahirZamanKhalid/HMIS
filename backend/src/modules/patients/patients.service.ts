import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, ConflictError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';
import { generatePatientId } from '../../utils/helpers';

export interface CreatePatientDto {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  maritalStatus?: string;
  nationalId?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  country?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
}

export class PatientsService {
  async createPatient(dto: CreatePatientDto): Promise<object> {
    // Check for duplicate nationalId
    if (dto.nationalId) {
      const existing = await prisma.patient.findUnique({
        where: { nationalId: dto.nationalId },
      });
      if (existing) {
        throw new ConflictError(`Patient with national ID ${dto.nationalId} already exists`);
      }
    }

    const patientId = await generatePatientId();

    const patient = await prisma.patient.create({
      data: {
        ...dto,
        patientId,
        dateOfBirth: new Date(dto.dateOfBirth),
        bloodGroup: dto.bloodGroup as any,
        maritalStatus: dto.maritalStatus as any,
      },
    });

    return patient;
  }

  async listPatients(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const search = query.search as string | undefined;

    const where: Prisma.PatientWhereInput = {
      isActive: true,
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { patientId: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } },
          { nationalId: { contains: search } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          patientId: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          gender: true,
          phone: true,
          email: true,
          nationalId: true,
          bloodGroup: true,
          city: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.patient.count({ where }),
    ]);

    return { patients, meta: buildPaginationMeta(total, page, limit) };
  }

  async getPatient(id: string): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: {
        OR: [{ id }, { patientId: id }],
        isActive: true,
      },
      include: {
        insurance: {
          where: { isActive: true },
          include: {
            insuranceScheme: {
              select: { id: true, name: true, code: true, schemeType: true },
            },
          },
        },
        _count: {
          select: {
            appointments: true,
            admissions: true,
            consultations: true,
            prescriptions: true,
            labOrders: true,
          },
        },
      },
    });

    if (!patient) {
      throw new NotFoundError('Patient not found');
    }

    return patient;
  }

  async updatePatient(id: string, dto: Partial<CreatePatientDto>): Promise<object> {
    const existing = await prisma.patient.findFirst({
      where: { OR: [{ id }, { patientId: id }] },
    });

    if (!existing) {
      throw new NotFoundError('Patient not found');
    }

    // Check nationalId uniqueness if being updated
    if (dto.nationalId && dto.nationalId !== existing.nationalId) {
      const conflict = await prisma.patient.findUnique({
        where: { nationalId: dto.nationalId },
      });
      if (conflict) {
        throw new ConflictError('National ID already in use');
      }
    }

    const patient = await prisma.patient.update({
      where: { id: existing.id },
      data: {
        ...dto,
        ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }),
        ...(dto.bloodGroup && { bloodGroup: dto.bloodGroup as any }),
        ...(dto.maritalStatus && { maritalStatus: dto.maritalStatus as any }),
      },
    });

    return patient;
  }

  async getPatientVisits(id: string, query: Record<string, unknown>): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id }, { patientId: id }] },
    });

    if (!patient) {
      throw new NotFoundError('Patient not found');
    }

    const { page, limit, skip } = getPaginationParams(query);

    const [visits, total] = await Promise.all([
      prisma.appointment.findMany({
        where: { patientId: patient.id },
        skip,
        take: limit,
        orderBy: { appointmentDate: 'desc' },
        include: {
          doctor: {
            select: { id: true, firstName: true, lastName: true, specialization: true },
          },
          facility: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
          consultation: {
            select: {
              id: true,
              status: true,
              consultationDate: true,
              assessment: true,
              diagnoses: {
                select: { icdCode: true, icdDescription: true, type: true },
              },
            },
          },
        },
      }),
      prisma.appointment.count({ where: { patientId: patient.id } }),
    ]);

    return { visits, meta: buildPaginationMeta(total, page, limit) };
  }

  async getPatientAdmissions(id: string, query: Record<string, unknown>): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id }, { patientId: id }] },
    });

    if (!patient) {
      throw new NotFoundError('Patient not found');
    }

    const { page, limit, skip } = getPaginationParams(query);

    const [admissions, total] = await Promise.all([
      prisma.admission.findMany({
        where: { patientId: patient.id },
        skip,
        take: limit,
        orderBy: { admissionDate: 'desc' },
        include: {
          doctor: {
            select: { id: true, firstName: true, lastName: true },
          },
          ward: { select: { id: true, name: true } },
          bed: { select: { id: true, bedNumber: true, type: true } },
          facility: { select: { id: true, name: true } },
          dischargeSummary: {
            select: { id: true, dischargeDate: true, dischargeType: true, finalDiagnosis: true },
          },
        },
      }),
      prisma.admission.count({ where: { patientId: patient.id } }),
    ]);

    return { admissions, meta: buildPaginationMeta(total, page, limit) };
  }

  async getPatientInvoices(id: string, query: Record<string, unknown>): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id }, { patientId: id }] },
    });

    if (!patient) {
      throw new NotFoundError('Patient not found');
    }

    const { page, limit, skip } = getPaginationParams(query);

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where: { patientId: patient.id },
        skip,
        take: limit,
        orderBy: { invoiceDate: 'desc' },
        include: {
          facility: { select: { id: true, name: true } },
          _count: { select: { items: true, payments: true } },
        },
      }),
      prisma.invoice.count({ where: { patientId: patient.id } }),
    ]);

    return { invoices, meta: buildPaginationMeta(total, page, limit) };
  }

  async addPatientInsurance(
    patientId: string,
    dto: {
      insuranceSchemeId: string;
      membershipNumber: string;
      startDate: string;
      endDate?: string;
      isPrimary?: boolean;
    }
  ): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: patientId }, { patientId }] },
    });

    if (!patient) {
      throw new NotFoundError('Patient not found');
    }

    const scheme = await prisma.insuranceScheme.findUnique({
      where: { id: dto.insuranceSchemeId },
    });

    if (!scheme) {
      throw new NotFoundError('Insurance scheme not found');
    }

    // If setting as primary, deactivate other primary insurances
    if (dto.isPrimary) {
      await prisma.patientInsurance.updateMany({
        where: { patientId: patient.id, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const insurance = await prisma.patientInsurance.create({
      data: {
        patientId: patient.id,
        insuranceSchemeId: dto.insuranceSchemeId,
        membershipNumber: dto.membershipNumber,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        isPrimary: dto.isPrimary || false,
      },
      include: {
        insuranceScheme: {
          select: { id: true, name: true, code: true, schemeType: true },
        },
      },
    });

    return insurance;
  }
}

export const patientsService = new PatientsService();
