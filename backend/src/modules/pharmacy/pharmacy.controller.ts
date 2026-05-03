import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pharmacyService } from './pharmacy.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createDrugSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1),
  genericName: z.string().min(1),
  brandName: z.string().optional(),
  form: z.enum(['TABLET', 'CAPSULE', 'SYRUP', 'INJECTION', 'CREAM', 'DROPS', 'INHALER', 'SUPPOSITORY']),
  strength: z.string().min(1),
  unit: z.string().min(1),
  description: z.string().optional(),
  isControlled: z.boolean().optional(),
});

const addInventorySchema = z.object({
  drugId: z.string().uuid(),
  facilityId: z.string().uuid(),
  batchNumber: z.string().min(1),
  expiryDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid expiry date'),
  quantity: z.number().int().positive(),
  unitCost: z.number().positive(),
  sellingPrice: z.number().positive(),
  supplier: z.string().optional(),
});

const dispenseSchema = z.object({
  prescriptionItemId: z.string().uuid(),
  inventoryId: z.string().uuid(),
  patientId: z.string().uuid(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

const createCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export class PharmacyController {
  async getDashboardStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await pharmacyService.getDashboardStats(req.query.facilityId as string);
      sendSuccess(res, stats, 'Pharmacy stats retrieved');
    } catch (err) { next(err); }
  }

  async createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createCategorySchema.parse(req.body);
      const category = await pharmacyService.createCategory(dto);
      sendCreated(res, category, 'Drug category created');
    } catch (err) { next(err); }
  }

  async listCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await pharmacyService.listCategories();
      sendSuccess(res, categories, 'Drug categories retrieved');
    } catch (err) { next(err); }
  }

  async createDrug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createDrugSchema.parse(req.body);
      const drug = await pharmacyService.createDrug(dto);
      sendCreated(res, drug, 'Drug added to catalog');
    } catch (err) { next(err); }
  }

  async listDrugs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await pharmacyService.listDrugs(req.query as any);
      sendSuccess(res, result, 'Drugs retrieved');
    } catch (err) { next(err); }
  }

  async getDrug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const drug = await pharmacyService.getDrug(req.params.id);
      sendSuccess(res, drug, 'Drug retrieved');
    } catch (err) { next(err); }
  }

  async updateDrug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createDrugSchema.partial().parse(req.body);
      const drug = await pharmacyService.updateDrug(req.params.id, dto);
      sendSuccess(res, drug, 'Drug updated');
    } catch (err) { next(err); }
  }

  async addInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = addInventorySchema.parse(req.body);
      const inventory = await pharmacyService.addInventory(dto);
      sendCreated(res, inventory, 'Stock added to inventory');
    } catch (err) { next(err); }
  }

  async listInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await pharmacyService.listInventory(req.query as any);
      sendSuccess(res, result, 'Inventory retrieved');
    } catch (err) { next(err); }
  }

  async getExpiringDrugs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const expiring = await pharmacyService.getExpiringDrugs(req.query.facilityId as string);
      sendSuccess(res, expiring, 'Expiring drugs retrieved');
    } catch (err) { next(err); }
  }

  async dispensePrescription(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = dispenseSchema.parse(req.body);
      const dispensing = await pharmacyService.dispensePrescription({
        ...dto,
        dispensedBy: req.user!.userId,
      });
      sendCreated(res, dispensing, 'Prescription dispensed successfully');
    } catch (err) { next(err); }
  }

  async listDispensing(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await pharmacyService.listDispensing(req.query as any);
      sendSuccess(res, result, 'Dispensing history retrieved');
    } catch (err) { next(err); }
  }

  async getPendingPrescriptions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const prescriptions = await pharmacyService.getPendingPrescriptions(
        req.query.facilityId as string
      );
      sendSuccess(res, prescriptions, 'Pending prescriptions retrieved');
    } catch (err) { next(err); }
  }
}

export const pharmacyController = new PharmacyController();
