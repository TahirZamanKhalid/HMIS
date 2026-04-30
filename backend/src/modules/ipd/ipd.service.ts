import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';

export interface CreateAdmissionDto {
  patientId: string;
  facilityId: string;
  doctorId: string;
  wardId: string;
  bedId: string;
  admissionType: 'EMERGENCY' | 'ELECTIVE' | 'TRANSFER';
  chiefComplaint: string;
  admissionDiagnosis: string;
  expectedDischargeDate?: string;
}

export interface AddNursingNoteDto {
  nurseId: string;
  noteType: 'GENERAL' | 'MEDICATION' | 'OBSERVATION' | 'PROCEDURE';
  content: string;
}

export interface DischargePatientDto {
  doctorId: string;
  dischargeType: 'RECOVERED' | 'REFERRED' | 'ABSCONDED' | 'DECEASED' | 'AGAINST_MEDICAL_ADVICE';
  finalDiagnosis: string;
  treatmentSummary: string;
  dischargeInstructions?: string;
  followUpDate?: string;
}

export class IpdService {
  async admitPatient(dto: CreateAdmissionDto): Promise<object> {
    // Verify patient
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: dto.patientId }, { patientId: dto.patientId }] },
    });
    if (!patient) throw new NotFoundError('Patient not found');

    // Check if patient is already admitted
    const activeAdmission = await prisma.admission.findFirst({
      where: { patientId: patient.id, status: 'ACTIVE' },
    });
    if (activeAdmission) {
      throw new BusinessRuleError('Patient is already admitted. Please discharge first.');
    }

    // Check bed availability
    const bed = await prisma.bed.findUnique({
      where: { id: dto.bedId },
      include: { ward: { select: { id: true, name: true, facilityId: true } } },
    });

    if (!bed) throw new NotFoundError('Bed not found');
    if (!bed.isActive) throw new BusinessRuleError('Bed is not active');
    if (bed.status !== 'AVAILABLE') {
      throw new BusinessRuleError(`Bed ${bed.bedNumber} is not available (current status: ${bed.status})`);
    }

    // Verify bed belongs to specified ward
    if (bed.wardId !== dto.wardId) {
      throw new BusinessRuleError('Bed does not belong to the specified ward');
    }

    // Create admission and update bed status in a transaction
    const admission = await prisma.$transaction(async (tx) => {
      // Mark bed as occupied
      await tx.bed.update({
        where: { id: dto.bedId },
        data: { status: 'OCCUPIED' },
      });

      // Create admission
      const newAdmission = await tx.admission.create({
        data: {
          patientId: patient.id,
          facilityId: dto.facilityId,
          doctorId: dto.doctorId,
          wardId: dto.wardId,
          bedId: dto.bedId,
          admissionType: dto.admissionType,
          chiefComplaint: dto.chiefComplaint,
          admissionDiagnosis: dto.admissionDiagnosis,
          expectedDischargeDate: dto.expectedDischargeDate
            ? new Date(dto.expectedDischargeDate)
            : undefined,
        },
        include: {
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
          doctor: { select: { id: true, firstName: true, lastName: true } },
          ward: { select: { id: true, name: true } },
          bed: { select: { id: true, bedNumber: true, type: true } },
          facility: { select: { id: true, name: true } },
        },
      });

      return newAdmission;
    });

    return admission;
  }

  async listAdmissions(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const status = (query.status as string) || 'ACTIVE';
    const facilityId = query.facilityId as string | undefined;
    const wardId = query.wardId as string | undefined;
    const doctorId = query.doctorId as string | undefined;

    const where: Prisma.AdmissionWhereInput = {
      ...(status && { status: status as any }),
      ...(facilityId && { facilityId }),
      ...(wardId && { wardId }),
      ...(doctorId && { doctorId }),
    };

    const [admissions, total] = await Promise.all([
      prisma.admission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { admissionDate: 'desc' },
        include: {
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true, dateOfBirth: true } },
          doctor: { select: { id: true, firstName: true, lastName: true } },
          ward: { select: { id: true, name: true } },
          bed: { select: { id: true, bedNumber: true, type: true } },
          facility: { select: { id: true, name: true } },
          dischargeSummary: { select: { id: true, dischargeDate: true, dischargeType: true } },
        },
      }),
      prisma.admission.count({ where }),
    ]);

    return { admissions, meta: buildPaginationMeta(total, page, limit) };
  }

  async getAdmission(id: string): Promise<object> {
    const admission = await prisma.admission.findUnique({
      where: { id },
      include: {
        patient: {
          select: {
            id: true,
            patientId: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            phone: true,
            bloodGroup: true,
            insurance: {
              where: { isActive: true },
              include: { insuranceScheme: true },
            },
          },
        },
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        ward: { select: { id: true, name: true } },
        bed: { select: { id: true, bedNumber: true, type: true } },
        facility: { select: { id: true, name: true } },
        nursingNotes: {
          orderBy: { recordedAt: 'desc' },
          take: 10,
          include: { nurse: { select: { id: true, firstName: true, lastName: true } } },
        },
        dischargeSummary: {
          include: { doctor: { select: { id: true, firstName: true, lastName: true } } },
        },
        labOrders: {
          orderBy: { orderDate: 'desc' },
          take: 5,
          include: {
            items: { include: { test: { select: { id: true, name: true, code: true } } } },
          },
        },
      },
    });

    if (!admission) throw new NotFoundError('Admission not found');
    return admission;
  }

  async updateAdmission(id: string, dto: Partial<CreateAdmissionDto>): Promise<object> {
    const admission = await prisma.admission.findUnique({ where: { id } });
    if (!admission) throw new NotFoundError('Admission not found');

    if (admission.status !== 'ACTIVE') {
      throw new BusinessRuleError('Can only update active admissions');
    }

    return prisma.admission.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.expectedDischargeDate && {
          expectedDischargeDate: new Date(dto.expectedDischargeDate),
        }),
      },
    });
  }

  async addNursingNote(admissionId: string, dto: AddNursingNoteDto): Promise<object> {
    const admission = await prisma.admission.findUnique({ where: { id: admissionId } });
    if (!admission) throw new NotFoundError('Admission not found');

    if (admission.status !== 'ACTIVE') {
      throw new BusinessRuleError('Cannot add notes to inactive admission');
    }

    const note = await prisma.nursingNote.create({
      data: {
        admissionId,
        nurseId: dto.nurseId,
        noteType: dto.noteType,
        content: dto.content,
      },
      include: {
        nurse: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return note;
  }

  async getNursingNotes(admissionId: string, query: Record<string, unknown>): Promise<object> {
    const admission = await prisma.admission.findUnique({ where: { id: admissionId } });
    if (!admission) throw new NotFoundError('Admission not found');

    const { page, limit, skip } = getPaginationParams(query);

    const [notes, total] = await Promise.all([
      prisma.nursingNote.findMany({
        where: { admissionId },
        skip,
        take: limit,
        orderBy: { recordedAt: 'desc' },
        include: {
          nurse: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.nursingNote.count({ where: { admissionId } }),
    ]);

    return { notes, meta: buildPaginationMeta(total, page, limit) };
  }

  async dischargePatient(admissionId: string, dto: DischargePatientDto): Promise<object> {
    const admission = await prisma.admission.findUnique({
      where: { id: admissionId },
      include: { bed: true },
    });

    if (!admission) throw new NotFoundError('Admission not found');
    if (admission.status !== 'ACTIVE') {
      throw new BusinessRuleError('Patient is not currently admitted');
    }

    const result = await prisma.$transaction(async (tx) => {
      // Create discharge summary
      const dischargeSummary = await tx.dischargeSummary.create({
        data: {
          admissionId,
          patientId: admission.patientId,
          doctorId: dto.doctorId,
          dischargeType: dto.dischargeType,
          finalDiagnosis: dto.finalDiagnosis,
          treatmentSummary: dto.treatmentSummary,
          dischargeInstructions: dto.dischargeInstructions,
          followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
        },
      });

      // Update admission status
      await tx.admission.update({
        where: { id: admissionId },
        data: {
          status: dto.dischargeType === 'DECEASED' ? 'DECEASED' : 'DISCHARGED',
        },
      });

      // Free up the bed
      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: 'AVAILABLE' },
      });

      return dischargeSummary;
    });

    return result;
  }

  async getWards(facilityId?: string): Promise<object[]> {
    const wards = await prisma.ward.findMany({
      where: {
        ...(facilityId && { facilityId }),
        isActive: true,
      },
      include: {
        facility: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        beds: {
          where: { isActive: true },
          select: { id: true, bedNumber: true, type: true, status: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return wards.map((ward) => ({
      ...ward,
      bedStats: {
        total: ward.beds.length,
        available: ward.beds.filter((b) => b.status === 'AVAILABLE').length,
        occupied: ward.beds.filter((b) => b.status === 'OCCUPIED').length,
        maintenance: ward.beds.filter((b) => b.status === 'MAINTENANCE').length,
        occupancyRate:
          ward.beds.length > 0
            ? Math.round(
                (ward.beds.filter((b) => b.status === 'OCCUPIED').length / ward.beds.length) * 100
              )
            : 0,
      },
    }));
  }

  async getBeds(wardId?: string, facilityId?: string, status?: string): Promise<object[]> {
    const beds = await prisma.bed.findMany({
      where: {
        ...(wardId && { wardId }),
        ...(status && { status: status as any }),
        ...(facilityId && { ward: { facilityId } }),
        isActive: true,
      },
      include: {
        ward: {
          select: {
            id: true,
            name: true,
            facility: { select: { id: true, name: true } },
          },
        },
        admissions: {
          where: { status: 'ACTIVE' },
          take: 1,
          select: {
            id: true,
            admissionDate: true,
            patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
          },
        },
      },
      orderBy: [{ ward: { name: 'asc' } }, { bedNumber: 'asc' }],
    });

    return beds.map((bed) => ({
      ...bed,
      currentPatient: bed.admissions[0]?.patient || null,
      admissionDate: bed.admissions[0]?.admissionDate || null,
    }));
  }

  async updateBedStatus(id: string, status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE'): Promise<object> {
    const bed = await prisma.bed.findUnique({ where: { id } });
    if (!bed) throw new NotFoundError('Bed not found');

    // Check if bed is currently occupied before marking available
    if (status === 'AVAILABLE' && bed.status === 'OCCUPIED') {
      const activeAdmission = await prisma.admission.findFirst({
        where: { bedId: id, status: 'ACTIVE' },
      });
      if (activeAdmission) {
        throw new BusinessRuleError(
          'Cannot mark bed as available while patient is admitted. Please discharge the patient first.'
        );
      }
    }

    return prisma.bed.update({ where: { id }, data: { status } });
  }
}

export const ipdService = new IpdService();
