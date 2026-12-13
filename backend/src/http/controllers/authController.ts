import type { Request, Response } from 'express';
import type { AuthService } from '../../services/authService.js';
import { loginSchema, registerSchema } from '../../validators/authSchemas.js';
import { requireAuthUser } from '../utils/request.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = registerSchema.parse(req.body);
    const session = await this.authService.registerWithToken(input);
    res.status(201).json(session);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = loginSchema.parse(req.body);
    const session = await this.authService.loginWithSession(input);
    res.status(200).json(session);
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const { id } = requireAuthUser(req);
    const user = await this.authService.getProfile(id);
    res.status(200).json({ user });
  };
}
