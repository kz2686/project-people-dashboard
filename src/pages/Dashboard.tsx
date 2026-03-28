import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { format, addWeeks, parseISO } from 'date-fns';
import { useStore } from '../store';
import type { Role } from '../types';
import {
  currentWeekMonday,
  getWeeksInRange,
  weekLabel,
  getMonthsInRange,
  monthLabel,
} from '../utils/dates';
import {
  personActualFteForWeek,
  personAvailableFteForWeek,
  plannedFteForMonth,
  assignedFteForProjectRoleMonth,
  utilizationStatus,
  staffingStatus,
} from '../utils/calculations';

const ROLES: Role[] = ['CSRE', 'BA', 'CE'];

const statusColors = {
  overallocated: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300', label: 'Over-allocated', dot: 'bg-red-500' },
  optimal: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Optimal', dot: 'bg-emerald-500' },
  underallocated: { bg: 'bg-slate-100', text: 'text-slate-500', border: 'border-slate-200', label: 'Under-allocated', dot: 'bg-slate-400' },
  severely_underallocated: { bg: 'bg-slate-50', text: 'text-slate-400', border: 'border-slate-100', label: 'Idle', dot: 'bg-slate-300' },
};

const projectStatusColors = {
  overstaffed: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', label: 'Overstaffed' },
  staffed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Staffed' },
  understaffed: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Understaffed' },
  severely_understaffed: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200', label: 'Critical' },
};

function PeopleUtilization() {
  const { people, assignments } = useStore();
  const currentWeek = currentWeekMonday();
  const futureWeeks = getWeeksInRange(
    currentWeek,
    format(addWeeks(parseISO(currentWeek), 7), 'yyyy-MM-dd')
  );

  const chartData = futureWeeks.map((week) => {
    const row: Record<string, number | string> = { week: weekLabel(week) };
    people.forEach((p) => {
      row[p.name] = parseFloat(personActualFteForWeek(p, assignments, week).toFixed(2));
    });
    return row;
  });

  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <h2 className="text-base font-semibold text-slate-800 mb-1">People Utilization (next 8 weeks)</h2>
      <p className="text-xs text-slate-500 mb-4">Weekly FTE assigned per person</p>
      {people.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-8">No people to display</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="week" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={[0, 1.2]} />
            <Tooltip formatter={(v) => typeof v === 'number' ? v.toFixed(2) : v} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine y={1} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: 'Full', position: 'right', fontSize: 10, fill: '#ef4444' }} />
            {people.map((p, i) => (
              <Bar key={p.id} dataKey={p.name} fill={COLORS[i % COLORS.length]} radius={[2, 2, 0, 0]} maxBarSize={30} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function ProjectStaffing() {
  const { projects, assignments } = useStore();

  const allData = projects.flatMap((project) => {
    const months = getMonthsInRange(project.startDate, project.endDate);
    return months.map((month) => {
      const totalPlanned = ROLES.reduce((sum, r) => sum + plannedFteForMonth(project, r, month), 0);
      const totalAssigned = ROLES.reduce(
        (sum, r) => sum + assignedFteForProjectRoleMonth(project, r, month, assignments),
        0
      );
      return {
        label: `${project.name.slice(0, 12)} ${monthLabel(month)}`,
        planned: parseFloat(totalPlanned.toFixed(2)),
        assigned: parseFloat(totalAssigned.toFixed(2)),
      };
    });
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <h2 className="text-base font-semibold text-slate-800 mb-1">Project Staffing (Plan vs Actual)</h2>
      <p className="text-xs text-slate-500 mb-4">Monthly FTE: planned vs assigned per project</p>
      {projects.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-8">No projects to display</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={allData} margin={{ top: 0, right: 10, left: -10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => typeof v === 'number' ? v.toFixed(2) : v} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="planned" name="Planned" fill="#94a3b8" radius={[2, 2, 0, 0]} maxBarSize={24} />
            <Bar dataKey="assigned" name="Assigned" fill="#3b82f6" radius={[2, 2, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function PeopleStatusCards() {
  const { people, assignments } = useStore();
  const currentWeek = currentWeekMonday();

  return (
    <div>
      <h2 className="text-base font-semibold text-slate-800 mb-3">People Status (this week)</h2>
      {people.length === 0 && <p className="text-slate-400 text-sm">No people added yet.</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {people.map((person) => {
          const assigned = personActualFteForWeek(person, assignments, currentWeek);
          const available = personAvailableFteForWeek(person, currentWeek);
          const status = utilizationStatus(available, assigned);
          const colors = statusColors[status];
          const pct = available > 0 ? Math.round((assigned / available) * 100) : 0;

          return (
            <div
              key={person.id}
              className={`rounded-xl border p-4 ${colors.bg} ${colors.border}`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="font-semibold text-sm text-slate-700 leading-tight">{person.name}</span>
                <span className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${colors.dot}`} />
              </div>
              <div className={`text-xs font-medium ${colors.text} mb-2`}>{colors.label}</div>
              <div className="space-y-0.5 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Assigned</span>
                  <span className="font-medium text-slate-700">{assigned.toFixed(2)} FTE</span>
                </div>
                <div className="flex justify-between">
                  <span>Available</span>
                  <span className="font-medium text-slate-700">{available.toFixed(1)} FTE</span>
                </div>
                <div className="flex justify-between">
                  <span>Utilization</span>
                  <span className={`font-semibold ${status === 'overallocated' ? 'text-red-600' : 'text-slate-700'}`}>
                    {pct}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectStatusCards() {
  const { projects, assignments } = useStore();

  return (
    <div>
      <h2 className="text-base font-semibold text-slate-800 mb-3">Project Staffing Status</h2>
      {projects.length === 0 && <p className="text-slate-400 text-sm">No projects added yet.</p>}
      <div className="space-y-3">
        {projects.map((project) => {
          const months = getMonthsInRange(project.startDate, project.endDate);

          return (
            <div key={project.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <h3 className="font-semibold text-slate-800 mb-3">{project.name}</h3>
              <div className="overflow-x-auto">
                <table className="text-xs w-full">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="text-left px-2 py-1.5 font-medium text-slate-500 w-16">Role</th>
                      {months.map((m) => (
                        <th key={m} className="px-2 py-1.5 text-slate-500 text-center min-w-[100px]">
                          {monthLabel(m)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROLES.map((role) => {
                      const hasData = months.some(
                        (m) =>
                          plannedFteForMonth(project, role, m) > 0 ||
                          assignedFteForProjectRoleMonth(project, role, m, assignments) > 0
                      );
                      if (!hasData) return null;

                      return (
                        <tr key={role} className="border-t border-slate-100">
                          <td className="px-2 py-1.5 font-semibold text-slate-600">{role}</td>
                          {months.map((m) => {
                            const planned = plannedFteForMonth(project, role, m);
                            const assigned = assignedFteForProjectRoleMonth(project, role, m, assignments);
                            const status = staffingStatus(planned, assigned);
                            const colors = projectStatusColors[status];

                            return (
                              <td key={m} className="px-2 py-1">
                                <div className={`rounded px-2 py-1 border ${colors.bg} ${colors.border} text-center`}>
                                  <div className={`font-semibold ${colors.text}`}>{colors.label}</div>
                                  <div className="text-slate-500 text-xs mt-0.5">
                                    {assigned.toFixed(1)} / {planned.toFixed(1)}
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Dashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PeopleUtilization />
        <ProjectStaffing />
      </div>

      <PeopleStatusCards />
      <ProjectStatusCards />
    </div>
  );
}
