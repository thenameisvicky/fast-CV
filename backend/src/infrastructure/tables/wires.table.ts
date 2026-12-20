export interface WireTable {
  id: string;
  userId: string;
  resumeId: string | null;
  result: object;
  status: 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
