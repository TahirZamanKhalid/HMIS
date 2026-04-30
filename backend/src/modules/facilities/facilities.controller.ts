import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { facilitiesService } from './facilities.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createFacilitySchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(10),
  type: z.enum(['HOSPITAL', 'CLINIC', 'DISTRICT', 'PROVINCIAL']),
  address: z.string().min(5),
  phone: z.string().min(7),
  email: z.string().email().optional(),
});

const createDepartmentSchema = z.object({
  facilityId: z.string().uuid(),
  name: z.string().min(2),
  code: z.string().min(2).max(10),
  type: z.enum(['OPD', 'IPD', 'PHARMACY', 'LABORATORY', 'RADIOLOGY', 'ADMIN']),
  description: z.string().optional(),
});

const createWardSchema = z.object({
  facilityId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  name: z.string().min(2),
  code: z.string().min(2).max(10),
  totalBeds: z.number().int().positive(),
});

const createBedSchema = z.object({
  wardId: z.string().uuid(),
  bedNumber: z.string().min(1),
  type: z.enum(['GENERAL', 'PRIVATE', 'ICU', 'EMERGENCY']).optional(),
});

const createUserSchema = z.object({
  facilityId: z.string().uuid().optional(),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  roleId: z.string().uuid(),
  specialization: z.string().optional(),
  licenseNumber: z.string().optional(),
});

export class FacilitiesController {
  // Facilities
  async createFacility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createFacilitySchema.parse(req.body);
      const facility = await facilitiesService.createFacility(dto);
      sendCreated(res, facility, 'Facility created successfully');
    } catch (err) { next(err); }
  }

  async listFacilities(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await facilitiesService.listFacilities(req.query as any);
      sendSuccess(res, result, 'Facilities retrieved');
    } catch (err) { next(err); }
  }

  async getFacility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const facility = await facilitiesService.getFacility(req.params.id);
      sendSuccess(res, facility, 'Facility retrieved');
    } catch (err) { next(err); }
  }

  async updateFacility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createFacilitySchema.partial().parse(req.body);
      const facility = await facilitiesService.updateFacility(req.params.id, dto);
      sendSuccess(res, facility, 'Facility updated');
    } catch (err) { next(err); }
  }

  async deactivateFacility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await facilitiesService.deactivateFacility(req.params.id);
      sendSuccess(res, null, 'Facility deactivated');
    } catch (err) { next(err); }
  }

  // Departments
  async createDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createDepartmentSchema.parse(req.body);
      const dept = await facilitiesService.createDepartment(dto);
      sendCreated(res, dept, 'Department created successfully');
    } catch (err) { next(err); }
  }

  async listDepartments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const departments = await facilitiesService.listDepartments(req.query.facilityId as string);
      sendSuccess(res, departments, 'Departments retrieved');
    } catch (err) { next(err); }
  }

  async updateDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createDepartmentSchema.partial().parse(req.body);
      const dept = await facilitiesService.updateDepartment(req.params.id, dto);
      sendSuccess(res, dept, 'Department updated');
    } catch (err) { next(err); }
  }

  // Wards
  async createWard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createWardSchema.parse(req.body);
      const ward = await facilitiesService.createWard(dto);
      sendCreated(res, ward, 'Ward created successfully');
    } catch (err) { next(err); }
  }

  async listWards(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wards = await facilitiesService.listWards(req.query.facilityId as string);
      sendSuccess(res, wards, 'Wards retrieved');
    } catch (err) { next(err); }
  }

  async updateWard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createWardSchema.partial().parse(req.body);
      const ward = await facilitiesService.updateWard(req.params.id, dto);
      sendSuccess(res, ward, 'Ward updated');
    } catch (err) { next(err); }
  }

  // Beds
  async createBed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createBedSchema.parse(req.body);
      const bed = await facilitiesService.createBed(dto);
      sendCreated(res, bed, 'Bed created successfully');
    } catch (err) { next(err); }
  }

  async listBeds(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const beds = await facilitiesService.listBeds(
        req.query.wardId as string,
        req.query.status as string
      );
      sendSuccess(res, beds, 'Beds retrieved');
    } catch (err) { next(err); }
  }

  async updateBedStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = z
        .object({ status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']) })
        .parse(req.body);
      const bed = await facilitiesService.updateBedStatus(req.params.id, status);
      sendSuccess(res, bed, 'Bed status updated');
    } catch (err) { next(err); }
  }

  // Users
  async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createUserSchema.parse(req.body);
      const user = await facilitiesService.createUser(dto);
      sendCreated(res, user, 'User created successfully');
    } catch (err) { next(err); }
  }

  async listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await facilitiesService.listUsers(req.query as any);
      sendSuccess(res, result, 'Users retrieved');
    } catch (err) { next(err); }
  }

  async getUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await facilitiesService.getUser(req.params.id);
      sendSuccess(res, user, 'User retrieved');
    } catch (err) { next(err); }
  }

  async updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createUserSchema.partial().omit({ password: true }).parse(req.body);
      const user = await facilitiesService.updateUser(req.params.id, dto);
      sendSuccess(res, user, 'User updated');
    } catch (err) { next(err); }
  }

  async listRoles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const roles = await facilitiesService.listRoles();
      sendSuccess(res, roles, 'Roles retrieved');
    } catch (err) { next(err); }
  }
}

export const facilitiesController = new FacilitiesController();
