import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';
import { generateInvoiceNumber } from '../../utils/helpers';

export interface CreateInvoiceDto {
  patientId: string;
  facilityId: string;
  visitType: 'OPD' | 'IPD' | 'EMERGENCY';
  consultationId?: string;
  admissionId?: string;
  dueDate?: string;
  notes?: string;
  items: Array<{
    itemType: 'CONSULTATION' | 'PROCEDURE' | 'MEDICATION' | 'LAB_TEST' | 'BED_CHARGE' | 'NURSING_CHARGE' | 'OTHER';
    description: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
  }>;
  discount?: number;
  taxAmount?: number;
  createdBy: string;
}

export interface RecordPaymentDto {
  patientId: string;
  amount: number;
  paymentMethod: 'CASH' | 'CARD' | 'MOBILE_MONEY' | 'INSURANCE' | 'CHEQUE' | 'BANK_TRANSFER';
  referenceNumber?: string;
  receivedBy: string;
  notes?: string;
}

export class BillingService {
  async createInvoice(dto: CreateInvoiceDto): Promise<object> {
    const patient = await prisma.patient.findFirst({ where: { OR: [{ id: dto.patientId }, { patientId: dto.patientId }] } });
    if (!patient) throw new NotFoundError('Patient not found');

    const invoiceNumber = await generateInvoiceNumber();
    const subtotal = dto.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice - (item.discount || 0)), 0);
    const totalAmount = subtotal - (dto.discount || 0) + (dto.taxAmount || 0);

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        patientId: patient.id,
        facilityId: dto.facilityId,
        visitType: dto.visitType,
        consultationId: dto.consultationId,
        admissionId: dto.admissionId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        subtotal,
        discount: dto.discount || 0,
        taxAmount: dto.taxAmount || 0,
        totalAmount,
        balanceAmount: totalAmount,
        notes: dto.notes,
        createdBy: dto.createdBy,
        items: {
          create: dto.items.map(item => ({
            itemType: item.itemType,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount || 0,
            amount: item.quantity * item.unitPrice - (item.discount || 0),
          })),
        },
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        items: true,
        facility: { select: { id: true, name: true } },
      },
    });

    return invoice;
  }

  async listInvoices(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const status = query.status as string | undefined;
    const patientId = query.patientId as string | undefined;
    const facilityId = query.facilityId as string | undefined;

    const where: Prisma.InvoiceWhereInput = {
      ...(status && { status: status as any }),
      ...(patientId && { patientId }),
      ...(facilityId && { facilityId }),
    };

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where, skip, take: limit, orderBy: { invoiceDate: 'desc' },
        include: {
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
          facility: { select: { id: true, name: true } },
          _count: { select: { items: true, payments: true } },
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    return { invoices, meta: buildPaginationMeta(total, page, limit) };
  }

  async getInvoice(id: string): Promise<object> {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true, phone: true } },
        facility: { select: { id: true, name: true } },
        items: true,
        payments: {
          include: { receiver: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });
    if (!invoice) throw new NotFoundError('Invoice not found');
    return invoice;
  }

  async recordPayment(invoiceId: string, dto: RecordPaymentDto): Promise<object> {
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) throw new NotFoundError('Invoice not found');
    if (invoice.status === 'PAID') throw new BusinessRuleError('Invoice is already fully paid');
    if (invoice.status === 'CANCELLED') throw new BusinessRuleError('Cannot pay a cancelled invoice');

    const newPaidAmount = Number(invoice.paidAmount) + dto.amount;
    const newBalance = Number(invoice.totalAmount) - newPaidAmount;
    const status = newBalance <= 0 ? 'PAID' : 'PARTIALLY_PAID';

    const payment = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.create({
        data: {
          invoiceId,
          patientId: dto.patientId,
          amount: dto.amount,
          paymentMethod: dto.paymentMethod,
          referenceNumber: dto.referenceNumber,
          receivedBy: dto.receivedBy,
          notes: dto.notes,
        },
      });
      await tx.invoice.update({
        where: { id: invoiceId },
        data: { paidAmount: newPaidAmount, balanceAmount: Math.max(0, newBalance), status },
      });
      return p;
    });

    return payment;
  }

  async cancelInvoice(id: string): Promise<object> {
    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) throw new NotFoundError('Invoice not found');
    if (invoice.status === 'PAID') throw new BusinessRuleError('Cannot cancel a paid invoice');
    return prisma.invoice.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async getDashboardStats(facilityId?: string): Promise<object> {
    const where = facilityId ? { facilityId } : {};
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [totalInvoices, pendingInvoices, todayPayments, monthRevenue] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.count({ where: { ...where, status: { in: ['PENDING', 'PARTIALLY_PAID'] } } }),
      prisma.payment.aggregate({ where: { ...facilityId ? { invoice: { facilityId } } : {}, paymentDate: { gte: today } }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { ...facilityId ? { invoice: { facilityId } } : {}, paymentDate: { gte: monthStart } }, _sum: { amount: true } }),
    ]);

    return { totalInvoices, pendingInvoices, todayRevenue: todayPayments._sum.amount || 0, monthRevenue: monthRevenue._sum.amount || 0 };
  }
}

export const billingService = new BillingService();
