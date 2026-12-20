export interface CronTable {
  id: string;
  name: string;
  isEnabled: boolean;
  nextRunAt: Date;
  lastStartedAt: Date | null;
  lastFinishedAt: Date | null;
  lastStatus: 'running' | 'success' | 'failed' | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
