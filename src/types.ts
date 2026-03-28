export type Role = 'CSRE' | 'BA' | 'CE';

export interface PlannedAllocation {
  role: Role;
  month: string; // 'YYYY-MM'
  fte: number;
}

export interface Project {
  id: string;
  name: string;
  startDate: string; // ISO date 'YYYY-MM-DD'
  endDate: string;   // ISO date 'YYYY-MM-DD'
  plannedAllocations: PlannedAllocation[];
}

export interface Absence {
  week: string; // ISO date of Monday 'YYYY-MM-DD'
  fte: number;  // 0.2 increments, max 1.0
}

export interface Person {
  id: string;
  name: string;
  absences: Absence[];
}

export interface Assignment {
  id: string;
  projectId: string;
  personId: string;
  role: Role;
  startDate: string; // ISO date
  endDate: string;   // ISO date
  fte: number;       // weekly FTE
}
