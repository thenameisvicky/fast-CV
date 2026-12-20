import type { Logger } from '../infrastructure/logger/logger';
import type { CronService } from './service';

export class CronController {
  constructor(
    private readonly service: CronService,
    private readonly logger: Logger,
  ) {}

  planReminder = async (): Promise<void> => {
    const result = await this.service.remindPlans();
    this.logger.info(result, '[INTERNAL][CRON][PLAN_REMINDER] plans checked');
  };
}
