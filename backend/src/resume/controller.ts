import type { Request, Response } from 'express';
import { writeFailure, writeSuccess } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import type { ResumeService } from './service';
import type {
  ListRequest,
  ManagedRequest,
  PdfRequest,
  RenderRequest,
  SaveRequest,
  UpdateWireRequest,
  WireIdRequest,
} from './types';

// Errors here are logged without the request payload: it holds resumes and job text.
export class ResumeController {
  constructor(
    private readonly service: ResumeService,
    private readonly logger: Logger,
  ) {}

  private sendPdf(res: Response, pdf: Buffer): void {
    res.status(200).type('application/pdf').attachment('resume.pdf').send(pdf);
  }

  models = async (_req: Request, res: Response): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.listModels());
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][MODELS] failed');
      writeFailure(res, err);
    }
  };

  managed = async (req: Request, res: Response, payload: ManagedRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.managed(req.user!, payload));
    } catch (err) {
      this.logger.error({ err, userId: req.user!.id }, '[INTERNAL][RESUME][MANAGED] failed');
      writeFailure(res, err);
    }
  };

  save = async (req: Request, res: Response, payload: SaveRequest): Promise<void> => {
    try {
      writeSuccess(res, 202, await this.service.save(req.user!, payload));
    } catch (err) {
      this.logger.error({ err, userId: req.user!.id }, '[INTERNAL][RESUME][SAVE] failed');
      writeFailure(res, err);
    }
  };

  render = async (req: Request, res: Response, payload: RenderRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.render(req.user!.id, payload));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][RENDER] failed');
      writeFailure(res, err);
    }
  };

  pdf = async (_req: Request, res: Response, payload: PdfRequest): Promise<void> => {
    try {
      this.sendPdf(res, await this.service.pdf(payload.run));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][PDF] failed');
      writeFailure(res, err);
    }
  };

  list = async (req: Request, res: Response, payload: ListRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.list(req.user!.id, payload.before));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][LIST] failed');
      writeFailure(res, err);
    }
  };

  get = async (req: Request, res: Response, payload: WireIdRequest): Promise<void> => {
    try {
      writeSuccess(res, 200, await this.service.get(req.user!.id, payload.id));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][GET] failed');
      writeFailure(res, err);
    }
  };

  update = async (req: Request, res: Response, payload: UpdateWireRequest): Promise<void> => {
    try {
      const { id, ...changes } = payload;
      writeSuccess(res, 200, await this.service.update(req.user!.id, id, changes));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][UPDATE] failed');
      writeFailure(res, err);
    }
  };

  delete = async (req: Request, res: Response, payload: WireIdRequest): Promise<void> => {
    try {
      await this.service.delete(req.user!.id, payload.id);
      writeSuccess(res, 200, { status: 'ok' });
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][DELETE] failed');
      writeFailure(res, err);
    }
  };

  pdfById = async (req: Request, res: Response, payload: WireIdRequest): Promise<void> => {
    try {
      this.sendPdf(res, await this.service.pdfById(req.user!.id, payload.id));
    } catch (err) {
      this.logger.error({ err }, '[INTERNAL][RESUME][PDF_BY_ID] failed');
      writeFailure(res, err);
    }
  };
}
