import type { Request, Response } from 'express';
import { writeFailure, writeSuccess } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import type { SettingsService } from './service';
import type { ImportRequest, ResumeIdRequest, ResumeRequest, SettingsRequest } from './types';

export class SettingsController {
  constructor(
    private readonly service: SettingsService,
    private readonly logger: Logger,
  ) {}

  getSettings = async (req: Request, res: Response): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.getSettings(req.user!.id));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][GET] failed');
      writeFailure(res, err);
    }
  };

  saveSettings = async (req: Request, res: Response, payload: SettingsRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.saveSettings(req.user!.id, payload));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][SAVE] failed');
      writeFailure(res, err);
    }
  };

  listResumes = async (req: Request, res: Response): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.listResumes(req.user!.id));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][LIST_RESUMES] failed');
      writeFailure(res, err);
    }
  };

  getResume = async (req: Request, res: Response, payload: ResumeIdRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.getResume(req.user!.id, payload.id));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][GET_RESUME] failed');
      writeFailure(res, err);
    }
  };

  createResume = async (req: Request, res: Response, payload: ResumeRequest): Promise<void> => {
    try {
      writeSuccess(res, 201, await this.service.createResume(req.user!, payload));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][CREATE_RESUME] failed');
      writeFailure(res, err);
    }
  };

  updateResume = async (
    req: Request,
    res: Response,
    payload: ResumeIdRequest & ResumeRequest,
  ): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.updateResume(req.user!.id, payload.id, payload));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][UPDATE_RESUME] failed');
      writeFailure(res, err);
    }
  };

  deleteResume = async (req: Request, res: Response, payload: ResumeIdRequest): Promise<void> => {
    try {
      await this.service.deleteResume(req.user!.id, payload.id);
      writeSuccess(res, 200, { status: 'ok' });
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][DELETE_RESUME] failed');
      writeFailure(res, err);
    }
  };

  importResume = async (_req: Request, res: Response, payload: ImportRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.importResume(payload.pdf_base64));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][SETTINGS][IMPORT_RESUME] failed');
      writeFailure(res, err);
    }
  };
}
