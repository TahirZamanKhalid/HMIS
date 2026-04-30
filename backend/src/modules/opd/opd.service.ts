import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';
import { getDayRange, calculateBMI } from '../../utils/helpers';

export interface CreateAppointmentDto {
  patientId: string;
  doctorId: string;
  facilityId: string;
  departmentId?: string;
  appointmentDate: string;
  appointmentTime: string;
  type?: 'NEW' | 'FOLLOW_UP' | 'REFERRAL' | 'EMERGENCY';
  chiefComplaint?: string;
  notes?: string;
}

export interface CreateConsultationDto {
  appointmentId?: string;
  patientId: string;
  doctorId: string;
  facilityId: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  referredToId?: string;
  referralReason?: string;
  followUpDate?: string;
}

export interface RecordVitalsDto {
  patientId: string;
  recordedBy: string;
  temperature?: number;
  pulse?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  respiratoryRate?: number;
  oxygenSaturation?: number;
  weight?: number;
  height?: number;
  bloodGlucose?: number;
}

export interface AddDiagnosisDto {
  icdCode: string;
  icdDescription: string;
  type: 'PRIMARY' | 'SECONDARY' | 'DIFFERENTIAL';
  notes?: string;
}

export interface CreatePrescriptionDto {
  patientId: string;
  doctorId: string;
  notes?: string;
  items: Array<{
    drugId: string;
    quantity: number;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
  }>;
}

export class OpdService {
  // ─── Appointments ─────────────────────────────────────────────────────────

  async createAppointment(dto: CreateAppointmentDto): Promise<object> {
    // Verify patient exists
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: dto.patientId }, { patientId: dto.patientId }] },
    });
    if (!patient) throw new NotFoundError('Patient not found');

    // Verify doctor exists
    const doctor = await prisma.user.findUnique({ where: { id: dto.doctorId } });
    if (!doctor) throw new NotFoundError('Doctor not found');

    // Check for conflicting appointment (same doctor, date, time)
    const conflict = await prisma.appointment.findFirst({
      where: {
        doctorId: dto.doctorId,
        appointmentDate: new Date(dto.appointmentDate),
        appointmentTime: dto.appointmentTime,
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
      },
    });

    if (conflict) {
      throw new BusinessRuleError(
        `Doctor already has an appointment at ${dto.appointmentTime} on ${dto.appointmentDate}`
      );
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: dto.doctorId,
        facilityId: dto.facilityId,
        departmentId: dto.departmentId,
        appointmentDate: new Date(dto.appointmentDate),
        appointmentTime: dto.appointmentTime,
        type: dto.type || 'NEW',
        chiefComplaint: dto.chiefComplaint,
        notes: dto.notes,
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        facility: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
      },
    });

    return appointment;
  }

  async listAppointments(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const date = query.date as string | undefined;
    const doctorId = query.doctorId as string | undefined;
    const status = query.status as string | undefined;
    const facilityId = query.facilityId as string | undefined;
    const patientId = query.patientId as string | undefined;

    const where: Prisma.AppointmentWhereInput = {
      ...(date && { appointmentDate: new Date(date) }),
      ...(doctorId && { doctorId }),
      ...(status && { status: status as any }),
      ...(facilityId && { facilityId }),
      ...(patientId && { patientId }),
    };

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ appointmentDate: 'asc' }, { appointmentTime: 'asc' }],
        include: {
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
          doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
          facility: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    return { appointments, meta: buildPaginationMeta(total, page, limit) };
  }

  async updateAppointmentStatus(
    id: string,
    status: 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW',
    notes?: string
  ): Promise<object> {
    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) throw new NotFoundError('Appointment not found');

    // Enforce status workflow
    const validTransitions: Record<string, string[]> = {
      SCHEDULED: ['CONFIRMED', 'CANCELLED', 'NO_SHOW'],
      CONFIRMED: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
      IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
      NO_SHOW: ['SCHEDULED'],
    };

    if (!validTransitions[appointment.status]?.includes(status)) {
      throw new BusinessRuleError(
        `Cannot transition appointment from ${appointment.status} to ${status}`
      );
    }

    return prisma.appointment.update({
      where: { id },
      data: { status, notes: notes || appointment.notes },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async getTodayQueue(facilityId?: string, doctorId?: string): Promise<object> {
    const { start, end } = getDayRange();

    const appointments = await prisma.appointment.findMany({
      where: {
        appointmentDate: { gte: start, lte: end },
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        ...(facilityId && { facilityId }),
        ...(doctorId && { doctorId }),
      },
      orderBy: [{ appointmentTime: 'asc' }],
      include: {
        patient: {
          select: { id: true, patientId: true, firstName: true, lastName: true, phone: true, dateOfBirth: true },
        },
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        consultation: { select: { id: true, status: true } },
      },
    });

    const stats = {
      total: appointments.length,
      scheduled: appointments.filter((a) => a.status === 'SCHEDULED').length,
      confirmed: appointments.filter((a) => a.status === 'CONFIRMED').length,
      inProgress: appointments.filter((a) => a.status === 'IN_PROGRESS').length,
      completed: appointments.filter((a) => a.status === 'COMPLETED').length,
    };

    return { appointments, stats };
  }

  // ─── Consultations ────────────────────────────────────────────────────────

  async createConsultation(dto: CreateConsultationDto): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: dto.patientId }, { patientId: dto.patientId }] },
    });
    if (!patient) throw new NotFoundError('Patient not found');

    if (dto.appointmentId) {
      const appointment = await prisma.appointment.findUnique({
        where: { id: dto.appointmentId },
      });
      if (!appointment) throw new NotFoundError('Appointment not found');

      // Update appointment status to IN_PROGRESS
      await prisma.appointment.update({
        where: { id: dto.appointmentId },
        data: { status: 'IN_PROGRESS' },
      });
    }

    const consultation = await prisma.consultation.create({
      data: {
        appointmentId: dto.appointmentId,
        patientId: patient.id,
        doctorId: dto.doctorId,
        facilityId: dto.facilityId,
        subjective: dto.subjective,
        objective: dto.objective,
        assessment: dto.assessment,
        plan: dto.plan,
        referredToId: dto.referredToId,
        referralReason: dto.referralReason,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        facility: { select: { id: true, name: true } },
        vitals: true,
        diagnoses: true,
        prescriptions: {
          include: { items: { include: { drug: true } } },
        },
      },
    });

    return consultation;
  }

  async getConsultation(id: string): Promise<object> {
    const consultation = await prisma.consultation.findUnique({
      where: { id },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true, dateOfBirth: true, gender: true } },
        doctor: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        referredTo: { select: { id: true, firstName: true, lastName: true, specialization: true } },
        facility: { select: { id: true, name: true } },
        appointment: { select: { id: true, type: true, chiefComplaint: true } },
        vitals: {
          orderBy: { recordedAt: 'desc' },
          include: { recorder: { select: { id: true, firstName: true, lastName: true } } },
        },
        diagnoses: true,
        prescriptions: {
          include: {
            items: {
              include: { drug: { select: { id: true, name: true, genericName: true, form: true, strength: true } } },
            },
          },
        },
        labOrders: {
          include: {
            items: { include: { test: true } },
          },
        },
      },
    });

    if (!consultation) throw new NotFoundError('Consultation not found');
    return consultation;
  }

  async updateConsultation(id: string, dto: Partial<CreateConsultationDto>): Promise<object> {
    const consultation = await prisma.consultation.findUnique({ where: { id } });
    if (!consultation) throw new NotFoundError('Consultation not found');

    if (consultation.status === 'COMPLETED') {
      throw new BusinessRuleError('Cannot update a completed consultation');
    }

    const updated = await prisma.consultation.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.followUpDate && { followUpDate: new Date(dto.followUpDate) }),
      },
    });

    return updated;
  }

  async completeConsultation(id: string): Promise<object> {
    const consultation = await prisma.consultation.findUnique({
      where: { id },
      include: { appointment: true },
    });

    if (!consultation) throw new NotFoundError('Consultation not found');
    if (consultation.status === 'COMPLETED') {
      throw new BusinessRuleError('Consultation already completed');
    }

    // Update consultation status
    const updated = await prisma.consultation.update({
      where: { id },
      data: { status: 'COMPLETED' },
    });

    // Update appointment status if linked
    if (consultation.appointmentId) {
      await prisma.appointment.update({
        where: { id: consultation.appointmentId },
        data: { status: 'COMPLETED' },
      });
    }

    return updated;
  }

  async recordVitals(consultationId: string, dto: RecordVitalsDto): Promise<object> {
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
    });
    if (!consultation) throw new NotFoundError('Consultation not found');

    let bmi: number | undefined;
    if (dto.weight && dto.height) {
      bmi = calculateBMI(dto.weight, dto.height);
    }

    const vital = await prisma.vital.create({
      data: {
        consultationId,
        patientId: dto.patientId,
        recordedBy: dto.recordedBy,
        temperature: dto.temperature,
        pulse: dto.pulse,
        bloodPressureSystolic: dto.bloodPressureSystolic,
        bloodPressureDiastolic: dto.bloodPressureDiastolic,
        respiratoryRate: dto.respiratoryRate,
        oxygenSaturation: dto.oxygenSaturation,
        weight: dto.weight,
        height: dto.height,
        bmi,
        bloodGlucose: dto.bloodGlucose,
      },
      include: {
        recorder: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return vital;
  }

  async addDiagnosis(consultationId: string, dto: AddDiagnosisDto): Promise<object> {
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
    });
    if (!consultation) throw new NotFoundError('Consultation not found');

    const diagnosis = await prisma.diagnosis.create({
      data: {
        consultationId,
        icdCode: dto.icdCode.toUpperCase(),
        icdDescription: dto.icdDescription,
        type: dto.type,
        notes: dto.notes,
      },
    });

    return diagnosis;
  }

  async createPrescription(consultationId: string, dto: CreatePrescriptionDto): Promise<object> {
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
    });
    if (!consultation) throw new NotFoundError('Consultation not found');

    // Verify all drugs exist
    for (const item of dto.items) {
      const drug = await prisma.drug.findUnique({ where: { id: item.drugId } });
      if (!drug) throw new NotFoundError(`Drug with ID ${item.drugId} not found`);
      if (!drug.isActive) throw new BusinessRuleError(`Drug ${drug.name} is not active`);
    }

    const prescription = await prisma.prescription.create({
      data: {
        consultationId,
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        notes: dto.notes,
        items: {
          create: dto.items.map((item) => ({
            drugId: item.drugId,
            quantity: item.quantity,
            dosage: item.dosage,
            frequency: item.frequency,
            duration: item.duration,
            instructions: item.instructions,
          })),
        },
      },
      include: {
        items: {
          include: {
            drug: { select: { id: true, name: true, genericName: true, form: true, strength: true, unit: true } },
          },
        },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
      },
    });

    return prescription;
  }
}

export const opdService = new OpdService();
