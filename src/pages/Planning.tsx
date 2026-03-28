import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { nanoid } from 'nanoid';
import { useStore } from '../store';
import { Modal } from '../components/Modal';
import type { Assignment, Role } from '../types';
import { monthLabel, getMonthsInRange } from '../utils/dates';
import { assignedFteForProjectRoleMonth, plannedFteForMonth } from '../utils/calculations';

const ROLES: Role[] = ['CSRE', 'BA', 'CE'];

function AssignmentForm({
  projectId,
  onSave,
  onClose,
}: {
  projectId: string;
  onSave: (a: Assignment) => void;
  onClose: () => void;
}) {
  const { projects, people } = useStore();
  const project = projects.find((p) => p.id === projectId)!;

  const [form, setForm] = useState({
    personId: people[0]?.id ?? '',
    role: 'CSRE' as Role,
    startDate: project.startDate,
    endDate: project.endDate,
    fte: 1.0,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: nanoid(), projectId, ...form });
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Person</label>
        <select
          required
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.personId}
          onChange={(e) => setForm({ ...form, personId: e.target.value })}
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
        <div className="flex gap-2">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setForm({ ...form, role: r })}
              className={`px-4 py-2 text-sm rounded-lg border ${
                form.role === r
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
          <input
            type="date"
            required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.startDate}
            min={project.startDate}
            max={project.endDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
          <input
            type="date"
            required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.endDate}
            min={form.startDate}
            max={project.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Weekly FTE allocation
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0.1}
            max={1.0}
            step={0.1}
            className="flex-1"
            value={form.fte}
            onChange={(e) => setForm({ ...form, fte: parseFloat(e.target.value) })}
          />
          <span className="w-12 text-center font-semibold text-slate-700">
            {form.fte.toFixed(1)}
          </span>
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-1">
          {[0.2, 0.4, 0.6, 0.8, 1.0].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setForm({ ...form, fte: v })}
              className="hover:text-blue-600"
            >
              {v.toFixed(1)}
            </button>
          ))}
        </div>
      </div>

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
          Assign
        </button>
      </div>
    </form>
  );
}

function ProjectPlanCard({ projectId }: { projectId: string }) {
  const { projects, people, assignments, addAssignment, deleteAssignment } = useStore();
  const [assigning, setAssigning] = useState(false);

  const project = projects.find((p) => p.id === projectId);
  if (!project) return null;

  const months = getMonthsInRange(project.startDate, project.endDate);
  const projectAssignments = assignments.filter((a) => a.projectId === projectId);

  const roleColors: Record<Role, string> = {
    CSRE: 'bg-purple-100 text-purple-700 border-purple-200',
    BA: 'bg-blue-100 text-blue-700 border-blue-200',
    CE: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <div>
          <h3 className="font-semibold text-slate-800">{project.name}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {format(new Date(project.startDate), 'MMM d, yyyy')} —{' '}
            {format(new Date(project.endDate), 'MMM d, yyyy')}
          </p>
        </div>
        <button
          onClick={() => setAssigning(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700"
          disabled={people.length === 0}
          title={people.length === 0 ? 'Add people first' : ''}
        >
          <Plus size={14} /> Assign Person
        </button>
      </div>

      {/* Staffing matrix */}
      <div className="p-4">
        {ROLES.map((role) => {
          const hasPlanned = months.some((m) => plannedFteForMonth(project, role, m) > 0);
          const roleAssignments = projectAssignments.filter((a) => a.role === role);
          if (!hasPlanned && roleAssignments.length === 0) return null;

          return (
            <div key={role} className="mb-4 last:mb-0">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${roleColors[role]}`}>
                  {role}
                </span>
              </div>

              {/* Month-level planned vs assigned */}
              {months.length > 0 && (
                <div className="overflow-x-auto mb-3">
                  <table className="text-xs w-full">
                    <thead>
                      <tr>
                        <th className="text-left px-2 py-1 text-slate-400 w-20">Month</th>
                        {months.map((m) => (
                          <th key={m} className="px-2 py-1 text-slate-400 text-center min-w-[70px]">
                            {monthLabel(m)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-slate-100">
                        <td className="px-2 py-1 text-slate-500">Planned</td>
                        {months.map((m) => {
                          const p = plannedFteForMonth(project, role, m);
                          return (
                            <td key={m} className="px-2 py-1 text-center text-slate-600">
                              {p > 0 ? p.toFixed(1) : <span className="text-slate-300">—</span>}
                            </td>
                          );
                        })}
                      </tr>
                      <tr className="border-t border-slate-100">
                        <td className="px-2 py-1 text-slate-500">Assigned</td>
                        {months.map((m) => {
                          const a = assignedFteForProjectRoleMonth(project, role, m, assignments);
                          const p = plannedFteForMonth(project, role, m);
                          const over = a > p * 1.1;
                          const under = a < p * 0.9 && p > 0;
                          return (
                            <td
                              key={m}
                              className={`px-2 py-1 text-center font-medium ${
                                over ? 'text-red-600' : under ? 'text-orange-500' : 'text-emerald-600'
                              }`}
                            >
                              {a > 0 ? a.toFixed(1) : <span className="text-slate-300">—</span>}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Assigned people */}
              {roleAssignments.length > 0 && (
                <div className="space-y-1">
                  {roleAssignments.map((a) => {
                    const person = people.find((p) => p.id === a.personId);
                    return (
                      <div
                        key={a.id}
                        className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg border border-slate-100"
                      >
                        <div>
                          <span className="font-medium text-sm text-slate-700">
                            {person?.name ?? 'Unknown'}
                          </span>
                          <span className="ml-2 text-xs text-slate-500">
                            {format(new Date(a.startDate), 'MMM d')} – {format(new Date(a.endDate), 'MMM d, yyyy')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600">
                            {a.fte.toFixed(1)} FTE/wk
                          </span>
                          <button
                            onClick={() => deleteAssignment(a.id)}
                            className="p-1 rounded hover:bg-red-50 text-red-400"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {projectAssignments.length === 0 && !ROLES.some((r) =>
          months.some((m) => plannedFteForMonth(project, r, m) > 0)
        ) && (
          <p className="text-xs text-slate-400 text-center py-4">
            No planned allocations. Edit project to add allocations.
          </p>
        )}
      </div>

      {assigning && (
        <Modal title={`Assign to ${project.name}`} onClose={() => setAssigning(false)}>
          <AssignmentForm
            projectId={projectId}
            onSave={(a) => {
              addAssignment(a);
              setAssigning(false);
            }}
            onClose={() => setAssigning(false)}
          />
        </Modal>
      )}
    </div>
  );
}

export function Planning() {
  const { projects } = useStore();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Planning</h1>
      </div>

      {projects.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg font-medium">No projects yet</p>
          <p className="text-sm mt-1">Create projects first, then assign people here</p>
        </div>
      )}

      <div className="space-y-4">
        {projects.map((p) => (
          <ProjectPlanCard key={p.id} projectId={p.id} />
        ))}
      </div>
    </div>
  );
}
