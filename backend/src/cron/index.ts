import type { Cron } from '../infrastructure/cron';
import type { Logger } from '../infrastructure/logger/logger';
import { PLAN_REMINDER } from './constants';
import { CronController } from './controller';
import type { CronService } from './service';

export function registerCrons(cron: Cron, service: CronService, logger: Logger): void {
  const controller = new CronController(service, logger);

  cron.register(PLAN_REMINDER.name, PLAN_REMINDER.schedule, controller.planReminder);
}
