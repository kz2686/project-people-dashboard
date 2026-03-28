import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, Person, Assignment } from './types';

interface StoreState {
  projects: Project[];
  people: Person[];
  assignments: Assignment[];

  addProject: (project: Project) => void;
  updateProject: (project: Project) => void;
  deleteProject: (id: string) => void;

  addPerson: (person: Person) => void;
  updatePerson: (person: Person) => void;
  deletePerson: (id: string) => void;

  addAssignment: (assignment: Assignment) => void;
  updateAssignment: (assignment: Assignment) => void;
  deleteAssignment: (id: string) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      projects: [],
      people: [],
      assignments: [],

      addProject: (project) =>
        set((s) => ({ projects: [...s.projects, project] })),
      updateProject: (project) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === project.id ? project : p)) })),
      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          assignments: s.assignments.filter((a) => a.projectId !== id),
        })),

      addPerson: (person) =>
        set((s) => ({ people: [...s.people, person] })),
      updatePerson: (person) =>
        set((s) => ({ people: s.people.map((p) => (p.id === person.id ? person : p)) })),
      deletePerson: (id) =>
        set((s) => ({
          people: s.people.filter((p) => p.id !== id),
          assignments: s.assignments.filter((a) => a.personId !== id),
        })),

      addAssignment: (assignment) =>
        set((s) => ({ assignments: [...s.assignments, assignment] })),
      updateAssignment: (assignment) =>
        set((s) => ({
          assignments: s.assignments.map((a) => (a.id === assignment.id ? assignment : a)),
        })),
      deleteAssignment: (id) =>
        set((s) => ({ assignments: s.assignments.filter((a) => a.id !== id) })),
    }),
    { name: 'project-dashboard' }
  )
);
