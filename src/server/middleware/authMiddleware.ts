import type { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { AppError, type PublicUser } from '../types/domain';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export function createAuthMiddleware(authService: AuthService) {
  function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new AppError('Authentication required. Missing Bearer token.', 401));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new AppError('Authentication required. Empty Bearer token.', 401));
      return;
    }

    try {
      const payload = authService.verifyToken(token);
      const user = authService.getUserById(payload.sub);
      req.user = user;
      next();
    } catch (error) {
      next(error instanceof AppError ? error : new AppError('Invalid authentication token.', 401));
    }
  }

  function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new AppError('Administrator access is required for this action.', 403));
      return;
    }
    next();
  }

  return { authenticate, requireAdmin };
}
