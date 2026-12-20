import { PLAN_REMINDER_DAYS } from './constants';
import type { CronRepository } from './repository';
import type { PlanReminderResult } from './types';

export class CronService {
  constructor(private readonly repository: CronRepository) {}

  async remindPlans(): Promise<PlanReminderResult> {
    const now = new Date();
    const soon = new Date(now.getTime() + PLAN_REMINDER_DAYS * 24 * 3600 * 1000);
    return {
      endingSoon: await this.repository.markEndingSoon(now, soon),
      ended: await this.repository.markEnded(now),
      cleared: await this.repository.clearNotices(soon),
    };
  }
}
