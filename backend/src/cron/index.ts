import type { Cron } from '../infrastructure/cron';
import type { Logger } from '../infrastructure/logger/logger';
import type { WatcherService } from '../watcher/service';
import { PLAN_REMINDER, WEBSITE_WATCHER } from './constants';
import { CronController } from './controller';
import type { CronService } from './service';

export function registerCrons(
  cron: Cron,
  service: CronService,
  watchers: WatcherService,
  logger: Logger,
): void {
  const controller = new CronController(service, watchers, logger);

  cron.register(PLAN_REMINDER.name, PLAN_REMINDER.schedule, controller.planReminder);
  cron.register(WEBSITE_WATCHER.name, WEBSITE_WATCHER.schedule, controller.websiteWatcher);
}
