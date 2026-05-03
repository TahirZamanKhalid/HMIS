import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BusinessRuleError, ConflictError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';

export interface CreateDrugDto {
  categoryId: string;
  name: string;
  genericName: string;
  brandName?: string;
  form: 'TABLET' | 'CAPSULE' | 'SYRUP' | 'INJECTION' | 'CREAM' | 'DROPS' | 'INHALER' | 'SUPPOSITORY';
  strength: string;
  unit: string;
  description?: string;
  isControlled?: boolean;
}

export interface AddInventoryDto {
  drugId: string;
  facilityId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unitCost: number;
  sellingPrice: number;
  supplier?: string;
}

export interface DispenseDto {
  prescriptionItemId: string;
  inventoryId: string;
  patientId: string;
  dispensedBy: string;
  quantity: number;
  notes?: string;
}

export class PharmacyService {
  // ─── Drug Categories ──────────────────────────────────────────────────────

  async createCategory(dto: { name: string; description?: string }): Promise<object> {
    const existing = await prisma.drugCategory.findUnique({
      where: { name: dto.name },
    });
    if (existing) throw new ConflictError('Drug category already exists');

    return prisma.drugCategory.create({ data: dto });
  }

  async listCategories(): Promise<object[]> {
    return prisma.drugCategory.findMany({
      include: { _count: { select: { drugs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  // ─── Drugs ────────────────────────────────────────────────────────────────

  async createDrug(dto: CreateDrugDto): Promise<object> {
    const category = await prisma.drugCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) throw new NotFoundError('Drug category not found');

    const drug = await prisma.drug.create({
      data: dto,
      include: { category: { select: { id: true, name: true } } },
    });

    return drug;
  }

  async listDrugs(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const search = query.search as string | undefined;
    const categoryId = query.categoryId as string | undefined;
    const form = query.form as string | undefined;
    const isControlled = query.isControlled === 'true' ? true : query.isControlled === 'false' ? false : undefined;

    const where: Prisma.DrugWhereInput = {
      isActive: true,
      ...(categoryId && { categoryId }),
      ...(form && { form: form as any }),
      ...(isControlled !== undefined && { isControlled }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { genericName: { contains: search, mode: 'insensitive' } },
          { brandName: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [drugs, total] = await Promise.all([
      prisma.drug.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          category: { select: { id: true, name: true } },
          _count: { select: { inventory: true } },
        },
      }),
      prisma.drug.count({ where }),
    ]);

    return { drugs, meta: buildPaginationMeta(total, page, limit) };
  }

  async getDrug(id: string): Promise<object> {
    const drug = await prisma.drug.findUnique({
      where: { id },
      include: {
        category: true,
        inventory: {
          where: { isActive: true, quantity: { gt: 0 } },
          orderBy: { expiryDate: 'asc' },
        },
      },
    });
    if (!drug) throw new NotFoundError('Drug not found');
    return drug;
  }

  async updateDrug(id: string, dto: Partial<CreateDrugDto>): Promise<object> {
    const drug = await prisma.drug.findUnique({ where: { id } });
    if (!drug) throw new NotFoundError('Drug not found');

    return prisma.drug.update({
      where: { id },
      data: dto,
      include: { category: { select: { id: true, name: true } } },
    });
  }

  // ─── Inventory ────────────────────────────────────────────────────────────

  async addInventory(dto: AddInventoryDto): Promise<object> {
    const drug = await prisma.drug.findUnique({ where: { id: dto.drugId } });
    if (!drug) throw new NotFoundError('Drug not found');
    if (!drug.isActive) throw new BusinessRuleError('Drug is not active');

    const facility = await prisma.facility.findUnique({ where: { id: dto.facilityId } });
    if (!facility) throw new NotFoundError('Facility not found');

    const expiryDate = new Date(dto.expiryDate);
    if (expiryDate <= new Date()) {
      throw new BusinessRuleError('Cannot add expired drugs to inventory');
    }

    // Check if batch already exists
    const existingBatch = await prisma.drugInventory.findFirst({
      where: {
        drugId: dto.drugId,
        facilityId: dto.facilityId,
        batchNumber: dto.batchNumber,
        isActive: true,
      },
    });

    if (existingBatch) {
      // Update quantity of existing batch
      return prisma.drugInventory.update({
        where: { id: existingBatch.id },
        data: { quantity: existingBatch.quantity + dto.quantity },
        include: { drug: { select: { id: true, name: true, unit: true } } },
      });
    }

    const inventory = await prisma.drugInventory.create({
      data: {
        drugId: dto.drugId,
        facilityId: dto.facilityId,
        batchNumber: dto.batchNumber,
        expiryDate,
        quantity: dto.quantity,
        unitCost: dto.unitCost,
        sellingPrice: dto.sellingPrice,
        supplier: dto.supplier,
      },
      include: {
        drug: { select: { id: true, name: true, genericName: true, form: true, unit: true } },
        facility: { select: { id: true, name: true } },
      },
    });

    return inventory;
  }

  async listInventory(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const facilityId = query.facilityId as string | undefined;
    const drugId = query.drugId as string | undefined;
    const lowStock = query.lowStock === 'true';
    const search = query.search as string | undefined;

    const where: Prisma.DrugInventoryWhereInput = {
      isActive: true,
      ...(facilityId && { facilityId }),
      ...(drugId && { drugId }),
      ...(lowStock && { quantity: { lte: 10 } }),
      ...(search && {
        drug: {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { genericName: { contains: search, mode: 'insensitive' } },
          ],
        },
      }),
    };

    const [inventory, total] = await Promise.all([
      prisma.drugInventory.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ expiryDate: 'asc' }],
        include: {
          drug: {
            select: {
              id: true,
              name: true,
              genericName: true,
              form: true,
              strength: true,
              unit: true,
            },
          },
          facility: { select: { id: true, name: true } },
        },
      }),
      prisma.drugInventory.count({ where }),
    ]);

    const inventoryWithAlerts = inventory.map((item) => ({
      ...item,
      isLowStock: item.quantity <= 10,
      isExpiringSoon:
        new Date(item.expiryDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isExpired: new Date(item.expiryDate) <= new Date(),
    }));

    return { inventory: inventoryWithAlerts, meta: buildPaginationMeta(total, page, limit) };
  }

  async getExpiringDrugs(facilityId?: string): Promise<object[]> {
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const expiring = await prisma.drugInventory.findMany({
      where: {
        isActive: true,
        expiryDate: { lte: thirtyDaysFromNow },
        quantity: { gt: 0 },
        ...(facilityId && { facilityId }),
      },
      include: {
        drug: { select: { id: true, name: true, genericName: true, form: true, unit: true } },
        facility: { select: { id: true, name: true } },
      },
      orderBy: { expiryDate: 'asc' },
    });

    return expiring.map((item) => ({
      ...item,
      daysUntilExpiry: Math.floor(
        (new Date(item.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      ),
    }));
  }

  // ─── Dispensing ───────────────────────────────────────────────────────────

  async dispensePrescription(dto: DispenseDto): Promise<object> {
    // Get the prescription item
    const prescriptionItem = await prisma.prescriptionItem.findUnique({
      where: { id: dto.prescriptionItemId },
      include: {
        prescription: true,
        drug: true,
      },
    });

    if (!prescriptionItem) throw new NotFoundError('Prescription item not found');
    if (prescriptionItem.isDispensed) {
      throw new BusinessRuleError('This prescription item has already been dispensed');
    }

    if (prescriptionItem.prescription.status === 'CANCELLED') {
      throw new BusinessRuleError('Cannot dispense from a cancelled prescription');
    }

    // Verify inventory item
    const inventory = await prisma.drugInventory.findUnique({
      where: { id: dto.inventoryId },
      include: { drug: true },
    });

    if (!inventory) throw new NotFoundError('Inventory item not found');
    if (!inventory.isActive) throw new BusinessRuleError('Inventory item is not active');

    // Check expiry
    if (new Date(inventory.expiryDate) <= new Date()) {
      throw new BusinessRuleError(
        `Drug ${inventory.drug.name} (batch: ${inventory.batchNumber}) has expired`
      );
    }

    // Check sufficient quantity
    if (inventory.quantity < dto.quantity) {
      throw new BusinessRuleError(
        `Insufficient stock. Available: ${inventory.quantity}, Requested: ${dto.quantity}`
      );
    }

    // Verify the drug matches
    if (inventory.drugId !== prescriptionItem.drugId) {
      throw new BusinessRuleError('Inventory item does not match prescribed drug');
    }

    const dispensing = await prisma.$transaction(async (tx) => {
      // Reduce inventory
      await tx.drugInventory.update({
        where: { id: dto.inventoryId },
        data: { quantity: inventory.quantity - dto.quantity },
      });

      // Mark prescription item as dispensed
      await tx.prescriptionItem.update({
        where: { id: dto.prescriptionItemId },
        data: { isDispensed: true },
      });

      // Check if all items in prescription are dispensed
      const allItems = await tx.prescriptionItem.findMany({
        where: { prescriptionId: prescriptionItem.prescriptionId },
      });

      const allDispensed = allItems.every((item) =>
        item.id === dto.prescriptionItemId ? true : item.isDispensed
      );

      if (allDispensed) {
        await tx.prescription.update({
          where: { id: prescriptionItem.prescriptionId },
          data: { status: 'DISPENSED' },
        });
      }

      // Create dispensing record
      const record = await tx.drugDispensing.create({
        data: {
          prescriptionItemId: dto.prescriptionItemId,
          inventoryId: dto.inventoryId,
          patientId: dto.patientId,
          dispensedBy: dto.dispensedBy,
          quantity: dto.quantity,
          notes: dto.notes,
        },
        include: {
          prescriptionItem: {
            include: {
              drug: { select: { id: true, name: true, genericName: true } },
              prescription: { select: { id: true, status: true } },
            },
          },
          inventory: { select: { id: true, batchNumber: true, expiryDate: true } },
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
          dispenser: { select: { id: true, firstName: true, lastName: true } },
        },
      });

      return record;
    });

    return dispensing;
  }

  async listDispensing(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const patientId = query.patientId as string | undefined;
    const dispensedBy = query.dispensedBy as string | undefined;

    const [dispensing, total] = await Promise.all([
      prisma.drugDispensing.findMany({
        where: {
          ...(patientId && { patientId }),
          ...(dispensedBy && { dispensedBy }),
        },
        skip,
        take: limit,
        orderBy: { dispensedAt: 'desc' },
        include: {
          prescriptionItem: {
            include: {
              drug: { select: { id: true, name: true, genericName: true, form: true } },
            },
          },
          inventory: { select: { id: true, batchNumber: true, expiryDate: true, sellingPrice: true } },
          patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
          dispenser: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.drugDispensing.count({
        where: {
          ...(patientId && { patientId }),
          ...(dispensedBy && { dispensedBy }),
        },
      }),
    ]);

    return { dispensing, meta: buildPaginationMeta(total, page, limit) };
  }

  async getDashboardStats(facilityId?: string): Promise<object> {
    const where = { isActive: true, ...(facilityId && { facilityId }) };
    const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const ninetyDays = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const [totalDrugs, lowStockItems, expiringSoon, pendingPrescriptions] = await Promise.all([
      prisma.drugInventory.count({ where }),
      prisma.drugInventory.findMany({
        where: { ...where, quantity: { lte: 10 } },
        include: { drug: { select: { name: true } } },
        take: 10,
        orderBy: { quantity: 'asc' },
      }),
      prisma.drugInventory.count({
        where: { ...where, expiryDate: { gte: new Date(), lte: ninetyDays } },
      }),
      prisma.prescription.count({
        where: { status: 'ACTIVE', items: { some: { isDispensed: false } } },
      }),
    ]);

    return { totalDrugs, lowStock: lowStockItems.length, expiringSoon, pendingPrescriptions, lowStockItems };
  }

  async getPendingPrescriptions(facilityId?: string): Promise<object[]> {
    const prescriptions = await prisma.prescription.findMany({
      where: {
        status: 'ACTIVE',
        items: {
          some: { isDispensed: false },
        },
      },
      include: {
        patient: { select: { id: true, patientId: true, firstName: true, lastName: true } },
        doctor: { select: { id: true, firstName: true, lastName: true } },
        items: {
          where: { isDispensed: false },
          include: {
            drug: { select: { id: true, name: true, genericName: true, form: true, strength: true, unit: true } },
          },
        },
      },
      orderBy: { prescriptionDate: 'asc' },
    });

    return prescriptions;
  }
}

export const pharmacyService = new PharmacyService();
