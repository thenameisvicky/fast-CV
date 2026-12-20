import type { Request, Response } from 'express';
import { writeFailure, writeSuccess } from '../infrastructure/http/responseHandler';
import { UnauthorizedError } from '../infrastructure/http/types';
import type { Logger } from '../infrastructure/logger/logger';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './helper';
import type { AuthService } from './service';
import type { LoginRequest, RefreshRequest, SignupRequest, SsoRequest } from './types';

export class AuthController {
  constructor(
    private readonly service: AuthService,
    private readonly logger: Logger,
    private readonly secureCookies: boolean,
  ) {}

  signup = async (req: Request, res: Response, payload: SignupRequest): Promise<void> => {
    try {
      const tokens = await this.service.signup(payload);
      writeSuccess(res, 201, setRefreshCookie(req, res, tokens, this.secureCookies));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][AUTH][SIGNUP] failed');
      writeFailure(res, err);
    }
  };

  login = async (req: Request, res: Response, payload: LoginRequest): Promise<void> => {
    try {
      const tokens = await this.service.login(payload);
      writeSuccess(res, 200, setRefreshCookie(req, res, tokens, this.secureCookies));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][AUTH][LOGIN] failed');
      writeFailure(res, err);
    }
  };

  sso = async (req: Request, res: Response, payload: SsoRequest): Promise<void> => {
    try {
      const tokens = await this.service.sso(payload);
      writeSuccess(res, 200, setRefreshCookie(req, res, tokens, this.secureCookies));
    } catch (err) {
      this.logger.error({ err, provider: payload.provider }, '[INTERNAL][AUTH][SSO] failed');
      writeFailure(res, err);
    }
  };

  refresh = async (req: Request, res: Response, payload: RefreshRequest): Promise<void> => {
    try {
      const token = payload.refresh_token ?? readRefreshCookie(req);
      if (!token) throw new UnauthorizedError('session expired, sign in again', 'invalid_token');
      const tokens = await this.service.refresh(token);
      writeSuccess(res, 200, setRefreshCookie(req, res, tokens, this.secureCookies));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][AUTH][REFRESH] failed');
      if (err instanceof UnauthorizedError) clearRefreshCookie(req, res, this.secureCookies);
      writeFailure(res, err);
    }
  };

  logout = async (req: Request, res: Response, payload: RefreshRequest): Promise<void> => {
    try {
      const token = payload.refresh_token ?? readRefreshCookie(req);
      if (token) await this.service.logout(token);
      clearRefreshCookie(req, res, this.secureCookies);
      writeSuccess(res, 200, { status: 'ok' });
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][AUTH][LOGOUT] failed');
      writeFailure(res, err);
    }
  };

  providers = (_req: Request, res: Response): void => {
    writeSuccess(res, 200, this.service.clientIds());
  };

  me = async (req: Request, res: Response): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.me(req.user!));
    } catch (err) {
      this.logger.error({ err, userId: req.user!.id }, '[INTERNAL][AUTH][ME] failed');
      writeFailure(res, err);
    }
  };
}
