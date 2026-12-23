import type { Logger } from '../infrastructure/logger/logger';
import type { WatcherService } from '../watcher/service';
import type { CronService } from './service';

export class CronController {
  constructor(
    private readonly service: CronService,
    private readonly watchers: WatcherService,
    private readonly logger: Logger,
  ) {}

  planReminder = async (): Promise<void> => {
    const result = await this.service.remindPlans();
    this.logger.info(result, '[INTERNAL][CRON][PLAN_REMINDER] plans checked');
  };

  websiteWatcher = async (): Promise<void> => {
    const { checked, found } = await this.watchers.checkAll();
    // How the user is told (email, SMS, WhatsApp) is not decided yet: for now it is only counted.
    this.logger.info(
      { checked, withNewJobs: found.length },
      '[INTERNAL][CRON][WEBSITE_WATCHER] watchers checked',
    );
  };
}
