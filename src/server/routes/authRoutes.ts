import { Router, type NextFunction, type Request, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { AuthService } from '../services/authService.js';

export function createAuthRouter(
  authService: AuthService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.get('/admin-status', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.json({ hasAdmin: await authService.hasAdminAccount() });
    } catch (error) {
      next(error);
    }
  });

  router.post('/setup-admin', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.setupInitialAdmin(req.body ?? {});
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
