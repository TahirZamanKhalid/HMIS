import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';
import { generateClaimNumber } from '../../utils/helpers';

export interface CreateSchemeDto {
  name: string;
  code: string;
  type: 'NHIF' | 'PRIVATE' | 'GOVERNMENT' | 'DONOR';
  coveragePercentage: number;
  maxAnnualCover?: number;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export interface CreateClaimDto {
  invoiceId: string;
  patientId: string;
  schemeId: string;
  diagnosisCodes?: string[];
  procedureCodes?: string[];
  notes?: string;
  submittedBy: string;
}

export class InsuranceService {
  async createScheme(dto: CreateSchemeDto): Promise<object> {
    const existing = await prisma.insuranceScheme.findFirst({ where: { code: dto.code } });
    if (existing) throw new BusinessRuleError('Scheme code already exists');
    return prisma.insuranceScheme.create({ data: dto });
  }

  async listSchemes(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const type = query.type as string | undefined;
    const where: Prisma.InsuranceSchemeWhereInput = { ...(type && { type: type as any }) };
    const [schemes, total] = await Promise.all([
      prisma.insuranceScheme.findMany({ where, skip, take: limit, orderBy: { name: 'asc' } }),
      prisma.insuranceScheme.count({ where }),
    ]);
    return { schemes, meta: buildPaginationMeta(total, page, limit) };
  }

  async updateScheme(id: string, dto: Partial<CreateSchemeDto>): Promise<object> {
    const scheme = await prisma.insuranceScheme.findUnique({ where: { id } });
    if (!scheme) throw new NotFoundError('Insurance scheme not found');
    return prisma.insuranceScheme.update({ where: { id }, data: dto });
  }

  async submitClaim(dto: CreateClaimDto): Promise<object> {
    const invoice = await prisma.invoice.findUnique({ where: { id: dto.invoiceId } });
    if (!invoice) throw new NotFoundError('Invoice not found');
    if (invoice.status === 'CANCELLED') throw new BusinessRuleError('Cannot claim cancelled invoice');

    const scheme = await prisma.insuranceScheme.findUnique({ where: { id: dto.schemeId } });
    if (!scheme) throw new NotFoundError('Insurance scheme not found');

    const claimNumber = await generateClaimNumber();
    const claimedAmount = Number(invoice.totalAmount) * (Number(scheme.coveragePercentage) / 100);

    return prisma.insuranceClaim.create({
      data: {
        claimNumber,
        invoiceId: dto.invoiceId,
        patientId: dto.patientId,
        schemeId: dto.schemeId,
        claimedAmount,
        diagnosisCodes: dto.diagnosisCodes || [],
        procedureCodes: dto.procedureCodes || [],
        notes: dto.notes,
        submittedBy: dto.submittedBy,
      },
      include: {
        invoice: { select: { id: true, invoiceNumber: true, totalAmount: true } },
        scheme: { select: { id: true, name: true, type: true } },
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
      },
    });
  }

  async listClaims(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const status = query.status as string | undefined;
    const schemeId = query.schemeId as string | undefined;
    const patientId = query.patientId as string | undefined;

    const where: Prisma.InsuranceClaimWhereInput = {
      ...(status && { status: status as any }),
      ...(schemeId && { schemeId }),
      ...(patientId && { patientId }),
    };

    const [claims, total] = await Promise.all([
      prisma.insuranceClaim.findMany({
        where, skip, take: limit, orderBy: { submittedAt: 'desc' },
        include: {
          invoice: { select: { id: true, invoiceNumber: true, totalAmount: true } },
          scheme: { select: { id: true, name: true } },
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        },
      }),
      prisma.insuranceClaim.count({ where }),
    ]);

    return { claims, meta: buildPaginationMeta(total, page, limit) };
  }

  async getClaim(id: string): Promise<object> {
    const claim = await prisma.insuranceClaim.findUnique({
      where: { id },
      include: {
        invoice: { include: { items: true } },
        scheme: true,
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
      },
    });
    if (!claim) throw new NotFoundError('Claim not found');
    return claim;
  }

  async updateClaimStatus(id: string, status: string, approvedAmount?: number, rejectionReason?: string): Promise<object> {
    const claim = await prisma.insuranceClaim.findUnique({ where: { id } });
    if (!claim) throw new NotFoundError('Claim not found');

    const data: Record<string, unknown> = { status };
    if (status === 'APPROVED' && approvedAmount !== undefined) {
      data.approvedAmount = approvedAmount;
      data.approvedAt = new Date();
    }
    if (status === 'REJECTED' && rejectionReason) {
      data.rejectionReason = rejectionReason;
    }
    if (status === 'PAID') {
      data.paidAt = new Date();
    }

    return prisma.insuranceClaim.update({ where: { id }, data });
  }
}

export const insuranceService = new InsuranceService();
