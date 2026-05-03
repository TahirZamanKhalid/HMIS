import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma, redis, logger } from '../../config/database';
import { env } from '../../config/env';
import { AppError, NotFoundError, UnauthorizedError } from '../../middleware/errorHandler';
import { JwtPayload } from '../../middleware/auth';

export interface LoginDto {
  email: string;
  password: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export class AuthService {
  private generateTokens(payload: JwtPayload): TokenPair {
    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(
      { userId: payload.userId, type: 'refresh' },
      env.JWT_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    };
  }

  async login(dto: LoginDto): Promise<{ tokens: TokenPair; user: object }> {
    const user = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
        facility: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Your account has been deactivated. Please contact the administrator.');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      facilityId: user.facilityId || undefined,
    };

    const tokens = this.generateTokens(payload);

    // Store refresh token in Redis
    await redis.setex(
      `refresh:${user.id}`,
      7 * 24 * 60 * 60, // 7 days
      tokens.refreshToken
    );

    const userResponse = {
      id: user.id,
      employeeId: user.employeeId,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: {
        id: user.role.id,
        name: user.role.name,
      },
      facility: user.facility,
      specialization: user.specialization,
      lastLogin: user.lastLogin,
    };

    return { tokens, user: userResponse };
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    let decoded: { userId: string; type: string };

    try {
      decoded = jwt.verify(refreshToken, env.JWT_SECRET) as any;
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (decoded.type !== 'refresh') {
      throw new UnauthorizedError('Invalid token type');
    }

    // Check if refresh token is valid in Redis
    const storedToken = await redis.get(`refresh:${decoded.userId}`);
    if (!storedToken || storedToken !== refreshToken) {
      throw new UnauthorizedError('Refresh token is invalid or has been revoked');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedError('User not found or inactive');
    }

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      facilityId: user.facilityId || undefined,
    };

    const tokens = this.generateTokens(payload);

    // Update refresh token in Redis
    await redis.setex(
      `refresh:${user.id}`,
      7 * 24 * 60 * 60,
      tokens.refreshToken
    );

    return tokens;
  }

  async logout(userId: string, accessToken: string): Promise<void> {
    // Blacklist the access token
    const decoded = jwt.decode(accessToken) as any;
    if (decoded?.exp) {
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await redis.setex(`blacklist:${accessToken}`, ttl, '1');
      }
    }

    // Remove refresh token from Redis
    await redis.del(`refresh:${userId}`);
  }

  async getMe(userId: string): Promise<object> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
        facility: {
          select: { id: true, name: true, code: true, type: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const permissions = user.role.permissions.map((rp) => ({
      resource: rp.permission.resource,
      action: rp.permission.action,
    }));

    return {
      id: user.id,
      employeeId: user.employeeId,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      specialization: user.specialization,
      licenseNumber: user.licenseNumber,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      role: {
        id: user.role.id,
        name: user.role.name,
        permissions,
      },
      facility: user.facility,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const passwordMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    if (dto.newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters long', 400);
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Invalidate all refresh tokens for this user
    await redis.del(`refresh:${userId}`);
  }

  async updateProfile(userId: string, dto: { firstName?: string; lastName?: string; phone?: string }): Promise<object> {
    return prisma.user.update({
      where: { id: userId },
      data: { ...dto },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, role: true, employeeId: true },
    });
  }
}

export const authService = new AuthService();
