import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, ConflictError } from '../../middleware/errorHandler';
import { getPaginationParams, buildPaginationMeta } from '../../utils/response';

export interface CreateFacilityDto {
  name: string;
  code: string;
  type: 'HOSPITAL' | 'CLINIC' | 'DISTRICT' | 'PROVINCIAL';
  address: string;
  phone: string;
  email?: string;
}

export interface CreateDepartmentDto {
  facilityId: string;
  name: string;
  code: string;
  type: 'OPD' | 'IPD' | 'PHARMACY' | 'LABORATORY' | 'RADIOLOGY' | 'ADMIN';
  description?: string;
}

export interface CreateWardDto {
  facilityId: string;
  departmentId?: string;
  name: string;
  code: string;
  totalBeds: number;
}

export interface CreateBedDto {
  wardId: string;
  bedNumber: string;
  type?: 'GENERAL' | 'PRIVATE' | 'ICU' | 'EMERGENCY';
}

export interface CreateUserDto {
  facilityId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  roleId: string;
  specialization?: string;
  licenseNumber?: string;
}

export class FacilitiesService {
  // ─── Facilities ────────────────────────────────────────────────────────────

  async createFacility(dto: CreateFacilityDto): Promise<object> {
    const existing = await prisma.facility.findUnique({
      where: { code: dto.code.toUpperCase() },
    });

    if (existing) {
      throw new ConflictError(`Facility with code ${dto.code} already exists`);
    }

    const facility = await prisma.facility.create({
      data: {
        ...dto,
        code: dto.code.toUpperCase(),
      },
    });

    return facility;
  }

  async listFacilities(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const search = query.search as string | undefined;
    const type = query.type as string | undefined;

    const where: Prisma.FacilityWhereInput = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(type && { type: type as any }),
      isActive: true,
    };

    const [facilities, total] = await Promise.all([
      prisma.facility.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { departments: true, users: true },
          },
        },
      }),
      prisma.facility.count({ where }),
    ]);

    return {
      facilities,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getFacility(id: string): Promise<object> {
    const facility = await prisma.facility.findUnique({
      where: { id },
      include: {
        departments: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
        wards: {
          where: { isActive: true },
          include: {
            _count: { select: { beds: true } },
          },
        },
        _count: {
          select: { users: true },
        },
      },
    });

    if (!facility) {
      throw new NotFoundError('Facility not found');
    }

    return facility;
  }

  async updateFacility(id: string, dto: Partial<CreateFacilityDto>): Promise<object> {
    const existing = await prisma.facility.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Facility not found');
    }

    const facility = await prisma.facility.update({
      where: { id },
      data: dto,
    });

    return facility;
  }

  async deactivateFacility(id: string): Promise<void> {
    const existing = await prisma.facility.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Facility not found');
    }

    await prisma.facility.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // ─── Departments ───────────────────────────────────────────────────────────

  async createDepartment(dto: CreateDepartmentDto): Promise<object> {
    const facility = await prisma.facility.findUnique({
      where: { id: dto.facilityId },
    });

    if (!facility) {
      throw new NotFoundError('Facility not found');
    }

    const department = await prisma.department.create({
      data: {
        ...dto,
        code: dto.code.toUpperCase(),
      },
      include: { facility: { select: { name: true } } },
    });

    return department;
  }

  async listDepartments(facilityId?: string): Promise<object[]> {
    const departments = await prisma.department.findMany({
      where: {
        ...(facilityId && { facilityId }),
        isActive: true,
      },
      include: {
        facility: { select: { id: true, name: true } },
        _count: { select: { wards: true } },
      },
      orderBy: { name: 'asc' },
    });

    return departments;
  }

  async updateDepartment(id: string, dto: Partial<CreateDepartmentDto>): Promise<object> {
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Department not found');
    }

    return prisma.department.update({
      where: { id },
      data: dto,
    });
  }

  // ─── Wards ─────────────────────────────────────────────────────────────────

  async createWard(dto: CreateWardDto): Promise<object> {
    const facility = await prisma.facility.findUnique({
      where: { id: dto.facilityId },
    });

    if (!facility) {
      throw new NotFoundError('Facility not found');
    }

    const ward = await prisma.ward.create({
      data: {
        ...dto,
        code: dto.code.toUpperCase(),
      },
      include: {
        facility: { select: { name: true } },
        department: { select: { name: true } },
      },
    });

    return ward;
  }

  async listWards(facilityId?: string): Promise<object[]> {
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
          select: { id: true, status: true, type: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return wards.map((ward) => ({
      ...ward,
      totalBeds: ward.beds.length,
      availableBeds: ward.beds.filter((b) => b.status === 'AVAILABLE').length,
      occupiedBeds: ward.beds.filter((b) => b.status === 'OCCUPIED').length,
      maintenanceBeds: ward.beds.filter((b) => b.status === 'MAINTENANCE').length,
    }));
  }

  async updateWard(id: string, dto: Partial<CreateWardDto>): Promise<object> {
    const existing = await prisma.ward.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Ward not found');
    }

    return prisma.ward.update({ where: { id }, data: dto });
  }

  // ─── Beds ──────────────────────────────────────────────────────────────────

  async createBed(dto: CreateBedDto): Promise<object> {
    const ward = await prisma.ward.findUnique({ where: { id: dto.wardId } });
    if (!ward) {
      throw new NotFoundError('Ward not found');
    }

    const bed = await prisma.bed.create({
      data: dto,
      include: { ward: { select: { name: true } } },
    });

    return bed;
  }

  async listBeds(wardId?: string, status?: string): Promise<object[]> {
    const beds = await prisma.bed.findMany({
      where: {
        ...(wardId && { wardId }),
        ...(status && { status: status as any }),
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
      },
      orderBy: [{ ward: { name: 'asc' } }, { bedNumber: 'asc' }],
    });

    return beds;
  }

  async updateBedStatus(
    id: string,
    status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE'
  ): Promise<object> {
    const existing = await prisma.bed.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Bed not found');
    }

    return prisma.bed.update({
      where: { id },
      data: { status },
    });
  }

  // ─── Users ─────────────────────────────────────────────────────────────────

  async createUser(dto: CreateUserDto): Promise<object> {
    const bcrypt = await import('bcryptjs');
    const { generateEmployeeId } = await import('../../utils/helpers');

    const existingEmail = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingEmail) {
      throw new ConflictError('Email already in use');
    }

    const role = await prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role) {
      throw new NotFoundError('Role not found');
    }

    const employeeId = await generateEmployeeId();
    const hashedPassword = await bcrypt.default.hash(dto.password, 12);

    const user = await prisma.user.create({
      data: {
        ...dto,
        email: dto.email.toLowerCase(),
        password: hashedPassword,
        employeeId,
      },
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        specialization: true,
        licenseNumber: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, name: true } },
        facility: { select: { id: true, name: true } },
      },
    });

    return user;
  }

  async listUsers(query: Record<string, unknown>): Promise<object> {
    const { page, limit, skip } = getPaginationParams(query);
    const search = query.search as string | undefined;
    const facilityId = query.facilityId as string | undefined;
    const roleId = query.roleId as string | undefined;

    const where: Prisma.UserWhereInput = {
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { employeeId: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(facilityId && { facilityId }),
      ...(roleId && { roleId }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
        select: {
          id: true,
          employeeId: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          specialization: true,
          isActive: true,
          lastLogin: true,
          role: { select: { id: true, name: true } },
          facility: { select: { id: true, name: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, meta: buildPaginationMeta(total, page, limit) };
  }

  async getUser(id: string): Promise<object> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        specialization: true,
        licenseNumber: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
        role: { select: { id: true, name: true } },
        facility: { select: { id: true, name: true } },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  async updateUser(id: string, dto: Partial<CreateUserDto>): Promise<object> {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('User not found');
    }

    const { password, ...updateData } = dto;

    return prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        specialization: true,
        isActive: true,
        role: { select: { id: true, name: true } },
      },
    });
  }

  async listRoles(): Promise<object[]> {
    return prisma.role.findMany({
      include: {
        permissions: {
          include: { permission: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }
}

export const facilitiesService = new FacilitiesService();
