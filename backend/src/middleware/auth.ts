import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { sendUnauthorized } from '../utils/response';
import { redis } from '../config/database';

export interface JwtPayload {
  userId: string;
  email: string;
  roleId: string;
  roleName: string;
  facilityId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendUnauthorized(res, 'No token provided');
      return;
    }

    const token = authHeader.substring(7);

    // Check if token is blacklisted (logged out)
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      sendUnauthorized(res, 'Token has been invalidated');
      return;
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        sendUnauthorized(res, 'Token has expired');
      } else {
        sendUnauthorized(res, 'Invalid token');
      }
      return;
    }

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, isActive: true, roleId: true },
    });

    if (!user || !user.isActive) {
      sendUnauthorized(res, 'User account is inactive or not found');
      return;
    }

    req.user = decoded;
    next();
  } catch (error) {
    sendUnauthorized(res, 'Authentication failed');
  }
};

export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.substring(7);
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      next();
      return;
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      req.user = decoded;
    } catch {
      // ignore invalid token for optional auth
    }

    next();
  } catch {
    next();
  }
};
