/** Columns every table has. `isActive = false` means soft deleted. */
export interface BaseTable {
  id: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
