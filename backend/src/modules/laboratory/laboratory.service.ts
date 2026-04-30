import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';

export interface CreateTestCatalogDto {
  facilityId?: string;
  name: string;
  code: string;
  category: string;
  sampleType: string;
  normalRange?: string;
  unit?: string;
  price: number;
  turnaroundHours?: number;
}

export interface CreateLabOrderDto {
  patientId: string;
  doctorId: string;
  facilityId: string;
  consultationId?: string;
  admissionId?: string;
  priority?: 'ROUTINE' | 'URGENT' | 'STAT';
  notes?: string;
  tests: string[]; // test IDs
}

export interface EnterResultDto {
  results: Array<{
    labOrderItemId: string;
    result: string;
    referenceRange?: string;
    unit?: string;
    isAbnormal?: boolean;
    remarks?: string;
  }>;
  completedBy: string;
}

export class LaboratoryService {
  // ─── Test Catalog ─────────────────────────────────────────────────────────

  async createTest(dto: CreateTestCatalogDto): Promise<object> {
    // Check unique code
    const existing = await prisma.labTestCatalog.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new BusinessRuleError(`Lab test with code ${dto.code} already exists`);
    }

    const test = await prisma.labTestCatalog.create({
      data: {
        ...dto,
        code: dto.code.toUpperCase(),
      },
      include: { facility: { select: { id: true, name: true } } },
    });

    return test;
  }

  async listTests(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const search = query.search as string | undefined;
    const category = query.category as string | undefined;
    const facilityId = query.facilityId as string | undefined;

    const where: Prisma.LabTestCatalogWhereInput = {
      isActive: true,
      ...(category && { category: { contains: category, mode: 'insensitive' } }),
      ...(facilityId && { OR: [{ facilityId }, { facilityId: null }] }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
          { category: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [tests, total] = await Promise.all([
      prisma.labTestCatalog.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        include: { facility: { select: { id: true, name: true } } },
      }),
      prisma.labTestCatalog.count({ where }),
    ]);

    return { tests, meta: buildPaginationMeta(total, page, limit) };
  }

  async updateTest(id: string, dto: Partial<CreateTestCatalogDto>): Promise<object> {
    const test = await prisma.labTestCatalog.findUnique({ where: { id } });
    if (!test) throw new NotFoundError('Lab test not found');

    return prisma.labTestCatalog.update({ where: { id }, data: dto });
  }

  // ─── Lab Orders ───────────────────────────────────────────────────────────

  async createOrder(dto: CreateLabOrderDto): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: dto.patientId }, { patientId: dto.patientId }] },
    });
    if (!patient) throw new NotFoundError('Patient not found');

    const doctor = await prisma.user.findUnique({ where: { id: dto.doctorId } });
    if (!doctor) throw new NotFoundError('Doctor not found');

    // Validate all test IDs exist
    const tests = await prisma.labTestCatalog.findMany({
      where: { id: { in: dto.tests }, isActive: true },
    });

    if (tests.length !== dto.tests.length) {
      throw new NotFoundError('One or more lab tests not found or inactive');
    }

    const order = await prisma.labOrder.create({
      data: {
        patientId: patient.id,
        doctorId: dto.doctorId,
        facilityId: dto.facilityId,
        consultationId: dto.consultationId,
        admissionId: dto.admissionId,
        priority: dto.priority || 'ROUTINE',
        notes: dto.notes,
        items: {
          create: dto.tests.map((testId) => ({
            testId,
            status: 'PENDING',
          })),
        },
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        facility: { select: { id: true, name: true } },
        items: {
          include: {
            test: {
              select: {
                id: true,
                name: true,
                code: true,
                sampleType: true,
                turnaroundHours: true,
              },
            },
          },
        },
      },
    });

    return order;
  }

  async listOrders(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const status = query.status as string | undefined;
    const priority = query.priority as string | undefined;
    const facilityId = query.facilityId as string | undefined;
    const patientId = query.patientId as string | undefined;
    const doctorId = query.doctorId as string | undefined;

    const where: Prisma.LabOrderWhereInput = {
      ...(status && { status: status as any }),
      ...(priority && { priority: priority as any }),
      ...(facilityId && { facilityId }),
      ...(patientId && { patientId }),
      ...(doctorId && { doctorId }),
    };

    const [orders, total] = await Promise.all([
      prisma.labOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ priority: 'asc' }, { orderDate: 'desc' }],
        include: {
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
          doctor: { select: { id: true, firstName: true, lastName: true } },
          facility: { select: { id: true, name: true } },
          items: {
            include: {
              test: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
      prisma.labOrder.count({ where }),
    ]);

    return { orders, meta: buildPaginationMeta(total, page, limit) };
  }

  async markSampleCollected(orderId: string): Promise<object> {
    const order = await prisma.labOrder.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Lab order not found');

    if (order.status !== 'PENDING') {
      throw new BusinessRuleError(`Cannot collect sample for order with status: ${order.status}`);
    }

    const updated = await prisma.labOrder.update({
      where: { id: orderId },
      data: {
        status: 'SAMPLE_COLLECTED',
        items: {
          updateMany: {
            where: { orderId },
            data: { status: 'IN_PROGRESS' },
          },
        },
      },
      include: {
        items: { include: { test: { select: { id: true, name: true, code: true } } } },
      },
    });

    return updated;
  }

  async enterResults(orderId: string, dto: EnterResultDto): Promise<object> {
    const order = await prisma.labOrder.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) throw new NotFoundError('Lab order not found');

    if (!['SAMPLE_COLLECTED', 'IN_PROGRESS'].includes(order.status)) {
      throw new BusinessRuleError(`Cannot enter results for order with status: ${order.status}`);
    }

    // Update each result
    await Promise.all(
      dto.results.map(async (result) => {
        const item = order.items.find((i) => i.id === result.labOrderItemId);
        if (!item) throw new NotFoundError(`Lab order item ${result.labOrderItemId} not found`);

        return prisma.labOrderItem.update({
          where: { id: result.labOrderItemId },
          data: {
            result: result.result,
            referenceRange: result.referenceRange,
            unit: result.unit,
            isAbnormal: result.isAbnormal,
            remarks: result.remarks,
            status: 'COMPLETED',
            completedAt: new Date(),
            completedBy: dto.completedBy,
          },
        });
      })
    );

    // Check if all items are completed
    const updatedItems = await prisma.labOrderItem.findMany({
      where: { orderId },
    });

    const allCompleted = updatedItems.every((item) => item.status === 'COMPLETED');

    const updated = await prisma.labOrder.update({
      where: { id: orderId },
      data: {
        status: allCompleted ? 'COMPLETED' : 'IN_PROGRESS',
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        items: {
          include: {
            test: { select: { id: true, name: true, code: true, sampleType: true } },
            completedByUser: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });

    return updated;
  }

  async getResults(orderId: string): Promise<object> {
    const order = await prisma.labOrder.findUnique({
      where: { id: orderId },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        facility: { select: { id: true, name: true } },
        items: {
          include: {
            test: {
              select: {
                id: true,
                name: true,
                code: true,
                category: true,
                sampleType: true,
                normalRange: true,
                unit: true,
              },
            },
            completedByUser: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!order) throw new NotFoundError('Lab order not found');
    return order;
  }

  async getPatientLabHistory(patientId: string, query: Record<string, unknown>): Promise<object> {
    const patient = await prisma.patient.findFirst({
      where: { OR: [{ id: patientId }, { patientId }] },
    });
    if (!patient) throw new NotFoundError('Patient not found');

    const { page, limit, skip } = getPaginationParams(query);

    const [orders, total] = await Promise.all([
      prisma.labOrder.findMany({
        where: { patientId: patient.id },
        skip,
        take: limit,
        orderBy: { orderDate: 'desc' },
        include: {
          doctor: { select: { id: true, firstName: true, lastName: true } },
          items: {
            include: {
              test: { select: { id: true, name: true, code: true, category: true } },
            },
          },
        },
      }),
      prisma.labOrder.count({ where: { patientId: patient.id } }),
    ]);

    return { orders, meta: buildPaginationMeta(total, page, limit) };
  }
}

export const laboratoryService = new LaboratoryService();
