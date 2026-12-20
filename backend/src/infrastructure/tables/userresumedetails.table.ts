export interface UserResumeTable {
  id: string;
  userId: string | null;
  name: string;
  content: object;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
