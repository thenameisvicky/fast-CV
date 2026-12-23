export interface JobPostingTable {
  id: string;
  watcherId: string;
  externalId: string;
  title: string;
  location: string;
  url: string;
  postedOn: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
