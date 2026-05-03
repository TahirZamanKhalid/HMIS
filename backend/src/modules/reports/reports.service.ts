import { prisma } from '../../config/database';

export class ReportsService {
  async getOPDReport(query: Record<string, unknown>): Promise<object> {
    const startDate = query.startDate ? new Date(query.startDate as string) : new Date(new Date().setDate(1));
    const endDate = query.endDate ? new Date(query.endDate as string) : new Date();
    const facilityId = query.facilityId as string | undefined;

    const where = {
      appointmentDate: { gte: startDate, lte: endDate },
      ...(facilityId && { facilityId }),
    };

    const [totalAppointments, byStatus, byDoctor] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      prisma.appointment.groupBy({
        by: ['doctorId'],
        where,
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      }),
    ]);

    return { period: { startDate, endDate }, totalAppointments, byStatus, byDoctor };
  }

  async getIPDReport(query: Record<string, unknown>): Promise<object> {
    const startDate = query.startDate ? new Date(query.startDate as string) : new Date(new Date().setDate(1));
    const endDate = query.endDate ? new Date(query.endDate as string) : new Date();
    const facilityId = query.facilityId as string | undefined;

    const where = {
      admissionDate: { gte: startDate, lte: endDate },
      ...(facilityId && { facilityId }),
    };

    const [totalAdmissions, byStatus, byWard] = await Promise.all([
      prisma.admission.count({ where }),
      prisma.admission.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      prisma.admission.groupBy({
        by: ['wardId'],
        where,
        _count: { id: true },
      }),
    ]);

    return { period: { startDate, endDate }, totalAdmissions, byStatus, byWard };
  }

  async getFinancialReport(query: Record<string, unknown>): Promise<object> {
    const startDate = query.startDate ? new Date(query.startDate as string) : new Date(new Date().setDate(1));
    const endDate = query.endDate ? new Date(query.endDate as string) : new Date();
    const facilityId = query.facilityId as string | undefined;

    const invoiceWhere = {
      invoiceDate: { gte: startDate, lte: endDate },
      ...(facilityId && { facilityId }),
    };
    const paymentWhere = {
      paymentDate: { gte: startDate, lte: endDate },
      ...(facilityId ? { invoice: { facilityId } } : {}),
    };

    const [invoiceStats, paymentStats, byPaymentMethod] = await Promise.all([
      prisma.invoice.aggregate({
        where: invoiceWhere,
        _sum: { totalAmount: true, paidAmount: true, balanceAmount: true },
        _count: { id: true },
      }),
      prisma.payment.aggregate({
        where: paymentWhere,
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.payment.groupBy({
        by: ['paymentMethod'],
        where: paymentWhere,
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    return {
      period: { startDate, endDate },
      invoices: {
        count: invoiceStats._count.id,
        totalBilled: invoiceStats._sum.totalAmount || 0,
        totalPaid: invoiceStats._sum.paidAmount || 0,
        totalBalance: invoiceStats._sum.balanceAmount || 0,
      },
      payments: {
        count: paymentStats._count.id,
        totalCollected: paymentStats._sum.amount || 0,
      },
      byPaymentMethod,
    };
  }

  async getMorbidityReport(query: Record<string, unknown>): Promise<object> {
    const startDate = query.startDate ? new Date(query.startDate as string) : new Date(new Date().setDate(1));
    const endDate = query.endDate ? new Date(query.endDate as string) : new Date();
    const facilityId = query.facilityId as string | undefined;

    const where = {
      consultation: {
        appointmentDate: { gte: startDate, lte: endDate },
        ...(facilityId && { facilityId }),
      },
    };

    const diagnoses = await prisma.diagnosis.groupBy({
      by: ['icdCode', 'description'],
      where,
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20,
    });

    return {
      period: { startDate, endDate },
      topDiagnoses: diagnoses.map(d => ({
        icdCode: d.icdCode,
        description: d.description,
        count: d._count.id,
      })),
    };
  }

  async getInventoryReport(query: Record<string, unknown>): Promise<object> {
    const facilityId = query.facilityId as string | undefined;
    const base = { isActive: true, ...(facilityId && { facilityId }) };

    const [totalDrugs, lowStock, expiringSoon, expired, lowStockItems] = await Promise.all([
      prisma.drugInventory.count({ where: base }),
      prisma.drugInventory.count({ where: { ...base, quantity: { lte: 10 } } }),
      prisma.drugInventory.count({
        where: {
          ...base,
          expiryDate: { gte: new Date(), lte: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.drugInventory.count({ where: { ...base, expiryDate: { lt: new Date() } } }),
      prisma.drugInventory.findMany({
        where: { ...base, quantity: { lte: 10 } },
        include: { drug: { select: { name: true, genericName: true, unit: true } } },
        orderBy: { quantity: 'asc' },
        take: 20,
      }),
    ]);

    return { totalDrugs, lowStock, expiringSoon, expired, lowStockItems };
  }
}

export const reportsService = new ReportsService();
