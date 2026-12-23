export interface WatcherTable {
  id: string;
  userId: string;
  name: string;
  careersUrl: string;
  status: 'active' | 'paused' | 'broken' | 'needs_attention';
  lastCheckedAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
