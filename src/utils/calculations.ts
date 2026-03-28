import type { Project, Person, Assignment, Role } from '../types';
import {
  getWeeksInRange,
  weekToMonth,
  countWeeksInMonth,
  isWeekInRange,
} from './dates';

/** FTE a project planned for a role in a given week */
export function plannedFteForWeek(project: Project, role: Role, week: string): number {
  const month = weekToMonth(week);
  const alloc = project.plannedAllocations.find(
    (a) => a.role === role && a.month === month
  );
  if (!alloc || alloc.fte === 0) return 0;
  const weeks = countWeeksInMonth(month);
  return weeks > 0 ? alloc.fte / weeks : 0;
}

/** Total planned FTE for a project/role/month */
export function plannedFteForMonth(project: Project, role: Role, month: string): number {
  return project.plannedAllocations.find((a) => a.role === role && a.month === month)?.fte ?? 0;
}

/** Actual assigned FTE for a person in a given week (across all projects) */
export function personActualFteForWeek(
  person: Person,
  assignments: Assignment[],
  week: string
): number {
  const personAssignments = assignments.filter((a) => a.personId === person.id);
  let total = 0;
  for (const a of personAssignments) {
    if (isWeekInRange(week, a.startDate, a.endDate)) {
      total += a.fte;
    }
  }
  return total;
}

/** Absence FTE for a person in a given week */
export function personAbsenceForWeek(person: Person, week: string): number {
  return person.absences.find((ab) => ab.week === week)?.fte ?? 0;
}

/** Available FTE for a person in a given week (1 - absence) */
export function personAvailableFteForWeek(person: Person, week: string): number {
  return Math.max(0, 1 - personAbsenceForWeek(person, week));
}

/** Total assigned FTE across all people for a project/role/week */
export function assignedFteForProjectRoleWeek(
  project: Project,
  role: Role,
  week: string,
  assignments: Assignment[]
): number {
  return assignments
    .filter(
      (a) =>
        a.projectId === project.id &&
        a.role === role &&
        isWeekInRange(week, a.startDate, a.endDate)
    )
    .reduce((sum, a) => sum + a.fte, 0);
}

/** Assigned FTE for a project/role/month */
export function assignedFteForProjectRoleMonth(
  project: Project,
  role: Role,
  month: string,
  assignments: Assignment[]
): number {
  const weeks = getWeeksInRange(project.startDate, project.endDate).filter(
    (w) => weekToMonth(w) === month
  );
  const total = weeks.reduce(
    (sum, w) => sum + assignedFteForProjectRoleWeek(project, role, w, assignments),
    0
  );
  const weekCount = countWeeksInMonth(month);
  // Return as monthly FTE (sum of weekly / weeks * weeks = average weekly * weeks)
  return weekCount > 0 ? total / weeks.length * weekCount : 0;
}

export type StaffingStatus = 'overstaffed' | 'staffed' | 'understaffed' | 'severely_understaffed';
export type UtilizationStatus = 'overallocated' | 'optimal' | 'underallocated' | 'severely_underallocated';

export function staffingStatus(planned: number, assigned: number): StaffingStatus {
  if (planned === 0 && assigned === 0) return 'staffed';
  const ratio = planned > 0 ? assigned / planned : assigned > 0 ? Infinity : 1;
  if (ratio > 1.1) return 'overstaffed';
  if (ratio >= 0.9) return 'staffed';
  if (ratio >= 0.5) return 'understaffed';
  return 'severely_understaffed';
}

export function utilizationStatus(available: number, assigned: number): UtilizationStatus {
  if (assigned > available + 0.05) return 'overallocated';
  const ratio = available > 0 ? assigned / available : 0;
  if (ratio > 0.9) return 'optimal';
  if (ratio >= 0.5) return 'underallocated';
  return 'severely_underallocated';
}
