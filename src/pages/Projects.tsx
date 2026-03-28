import { useState } from 'react';
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO, addWeeks } from 'date-fns';
import { nanoid } from 'nanoid';
import { useStore } from '../store';
import { Modal } from '../components/Modal';
import type { Project, PlannedAllocation, Role } from '../types';
import { getMonthsInRange, monthLabel } from '../utils/dates';

const ROLES: Role[] = ['CSRE', 'BA', 'CE'];

const emptyProject = (): Project => ({
  id: nanoid(),
  name: '',
  startDate: format(new Date(), 'yyyy-MM-dd'),
  endDate: format(addWeeks(new Date(), 12), 'yyyy-MM-dd'),
  plannedAllocations: [],
});

function ProjectForm({
  initial,
  onSave,
  onClose,
}: {
  initial: Project;
  onSave: (p: Project) => void;
  onClose: () => void;
}) {
  const [project, setProject] = useState<Project>(initial);

  const months = project.startDate && project.endDate
    ? getMonthsInRange(project.startDate, project.endDate)
    : [];

  function getAlloc(role: Role, month: string): number {
    return project.plannedAllocations.find((a) => a.role === role && a.month === month)?.fte ?? 0;
  }

  function setAlloc(role: Role, month: string, fte: number) {
    const existing = project.plannedAllocations.filter(
      (a) => !(a.role === role && a.month === month)
    );
    const next: PlannedAllocation[] = fte > 0 ? [...existing, { role, month, fte }] : existing;
    setProject({ ...project, plannedAllocations: next });
  }

  function handleDuration(weeks: number) {
    const end = format(addWeeks(parseISO(project.startDate), weeks), 'yyyy-MM-dd');
    setProject({ ...project, endDate: end });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(project);
      }}
      className="space-y-5"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
          <input
            required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={project.name}
            onChange={(e) => setProject({ ...project, name: e.target.value })}
            placeholder="e.g. Digital Transformation"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
          <input
            type="date"
            required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={project.startDate}
            onChange={(e) => setProject({ ...project, startDate: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
          <input
            type="date"
            required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={project.endDate}
            min={project.startDate}
            onChange={(e) => setProject({ ...project, endDate: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Duration shortcut</label>
        <div className="flex gap-2">
          {[4, 8, 12, 16, 24, 52].map((w) => (
            <button
              key={w}
              type="button"
              className="px-3 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100"
              onClick={() => handleDuration(w)}
            >
              {w}w
            </button>
          ))}
        </div>
      </div>

      {months.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2">
            Planned FTE Allocation by Role &amp; Month
          </h3>
          <p className="text-xs text-slate-500 mb-3">
            Enter FTE per month per role (e.g. 2.0 = 2 full-time people). Weeks within a month will be calculated automatically.
          </p>
          <div className="overflow-x-auto">
            <table className="text-sm w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left px-2 py-2 font-medium text-slate-600 w-16">Role</th>
                  {months.map((m) => (
                    <th key={m} className="px-2 py-2 font-medium text-slate-600 text-center min-w-[90px]">
                      {monthLabel(m)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLES.map((role) => (
                  <tr key={role} className="border-t border-slate-100">
                    <td className="px-2 py-2 font-semibold text-slate-700">{role}</td>
                    {months.map((m) => (
                      <td key={m} className="px-2 py-1 text-center">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          step={0.1}
                          className="w-20 border border-slate-300 rounded px-2 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={getAlloc(role, m) || ''}
                          placeholder="0"
                          onChange={(e) =>
                            setAlloc(role, m, parseFloat(e.target.value) || 0)
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Save Project
        </button>
      </div>
    </form>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const { updateProject, deleteProject } = useStore();
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const months = getMonthsInRange(project.startDate, project.endDate);

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div>
            <h3 className="font-semibold text-slate-800">{project.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {format(parseISO(project.startDate), 'MMM d, yyyy')} —{' '}
              {format(parseISO(project.endDate), 'MMM d, yyyy')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
            >
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <button
              onClick={() => setEditing(true)}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => deleteProject(project.id)}
              className="p-1.5 rounded hover:bg-red-50 text-red-400"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {expanded && months.length > 0 && (
          <div className="border-t border-slate-100 p-4 overflow-x-auto">
            <table className="text-sm w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left px-2 py-2 font-medium text-slate-600 w-16">Role</th>
                  {months.map((m) => (
                    <th key={m} className="px-2 py-2 font-medium text-slate-600 text-center min-w-[80px]">
                      {monthLabel(m)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLES.map((role) => {
                  const hasAny = months.some(
                    (m) => project.plannedAllocations.find((a) => a.role === role && a.month === m)?.fte
                  );
                  if (!hasAny) return null;
                  return (
                    <tr key={role} className="border-t border-slate-100">
                      <td className="px-2 py-2 font-semibold text-slate-700">{role}</td>
                      {months.map((m) => {
                        const fte = project.plannedAllocations.find(
                          (a) => a.role === role && a.month === m
                        )?.fte ?? 0;
                        return (
                          <td key={m} className="px-2 py-2 text-center text-slate-600">
                            {fte > 0 ? fte.toFixed(1) : <span className="text-slate-300">—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <Modal title="Edit Project" onClose={() => setEditing(false)}>
          <ProjectForm
            initial={project}
            onSave={(p) => {
              updateProject(p);
              setEditing(false);
            }}
            onClose={() => setEditing(false)}
          />
        </Modal>
      )}
    </>
  );
}

export function Projects() {
  const { projects, addProject } = useStore();
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Projects</h1>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg font-medium">No projects yet</p>
          <p className="text-sm mt-1">Create your first project to get started</p>
        </div>
      )}

      <div className="space-y-3">
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>

      {creating && (
        <Modal title="New Project" onClose={() => setCreating(false)}>
          <ProjectForm
            initial={emptyProject()}
            onSave={(p) => {
              addProject(p);
              setCreating(false);
            }}
            onClose={() => setCreating(false)}
          />
        </Modal>
      )}
    </div>
  );
}
