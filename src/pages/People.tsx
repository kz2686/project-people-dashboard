import { useState } from 'react';
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO, addWeeks, subWeeks } from 'date-fns';
import { nanoid } from 'nanoid';
import { useStore } from '../store';
import type { Person, Absence } from '../types';
import {
  currentWeekMonday,
  weekLabel,
  getWeeksInRange,
} from '../utils/dates';
import {
  personActualFteForWeek,
  personAbsenceForWeek,
  personAvailableFteForWeek,
} from '../utils/calculations';

const ABSENCE_OPTIONS = [0.2, 0.4, 0.6, 0.8, 1.0];

function AbsenceGrid({ person }: { person: Person }) {
  const { updatePerson } = useStore();
  const currentWeek = currentWeekMonday();
  const startWeek = format(subWeeks(parseISO(currentWeek), 2), 'yyyy-MM-dd');
  const endWeek = format(addWeeks(parseISO(currentWeek), 10), 'yyyy-MM-dd');
  const weeks = getWeeksInRange(startWeek, endWeek);

  function setAbsence(week: string, fte: number) {
    const filtered = person.absences.filter((a) => a.week !== week);
    const newAbsences: Absence[] = fte > 0 ? [...filtered, { week, fte }] : filtered;
    updatePerson({ ...person, absences: newAbsences });
  }

  return (
    <div className="overflow-x-auto">
      <table className="text-xs w-full">
        <thead>
          <tr className="bg-slate-50">
            <th className="text-left px-2 py-1.5 font-medium text-slate-500 w-24">Week</th>
            <th className="px-2 py-1.5 font-medium text-slate-500 text-center">Absence (FTE)</th>
            <th className="px-2 py-1.5 font-medium text-slate-500 text-center">Available</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => {
            const absence = personAbsenceForWeek(person, week);
            const available = personAvailableFteForWeek(person, week);
            const isCurrent = week === currentWeek;
            return (
              <tr
                key={week}
                className={`border-t border-slate-100 ${isCurrent ? 'bg-blue-50' : ''}`}
              >
                <td className={`px-2 py-1.5 font-medium ${isCurrent ? 'text-blue-700' : 'text-slate-600'}`}>
                  {weekLabel(week)}
                  {isCurrent && <span className="ml-1 text-blue-400 text-xs">(now)</span>}
                </td>
                <td className="px-2 py-1 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <select
                      className="border border-slate-300 rounded px-1 py-0.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={absence}
                      onChange={(e) => setAbsence(week, parseFloat(e.target.value))}
                    >
                      <option value={0}>0</option>
                      {ABSENCE_OPTIONS.map((v) => (
                        <option key={v} value={v}>
                          {v.toFixed(1)} ({Math.round(v * 5)}d)
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td className="px-2 py-1.5 text-center">
                  <span
                    className={`font-medium ${
                      available < 0.5 ? 'text-orange-500' : 'text-emerald-600'
                    }`}
                  >
                    {available.toFixed(1)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AllocationSummary({ person }: { person: Person }) {
  const { assignments } = useStore();
  const currentWeek = currentWeekMonday();
  const weeks = getWeeksInRange(
    format(parseISO(currentWeek), 'yyyy-MM-dd'),
    format(addWeeks(parseISO(currentWeek), 8), 'yyyy-MM-dd')
  );

  return (
    <div className="overflow-x-auto">
      <table className="text-xs w-full">
        <thead>
          <tr className="bg-slate-50">
            <th className="text-left px-2 py-1.5 font-medium text-slate-500">Week</th>
            <th className="px-2 py-1.5 font-medium text-slate-500 text-center">Assigned</th>
            <th className="px-2 py-1.5 font-medium text-slate-500 text-center">Available</th>
            <th className="px-2 py-1.5 font-medium text-slate-500 text-center">Status</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => {
            const assigned = personActualFteForWeek(person, assignments, week);
            const available = personAvailableFteForWeek(person, week);
            const diff = assigned - available;
            const isCurrent = week === currentWeek;

            let statusEl: React.ReactNode;
            if (diff > 0.05) {
              statusEl = <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-xs font-medium">Over</span>;
            } else if (assigned < available * 0.5) {
              statusEl = <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-xs">Under</span>;
            } else {
              statusEl = <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-medium">OK</span>;
            }

            return (
              <tr key={week} className={`border-t border-slate-100 ${isCurrent ? 'bg-blue-50' : ''}`}>
                <td className={`px-2 py-1.5 font-medium ${isCurrent ? 'text-blue-700' : 'text-slate-600'}`}>
                  {weekLabel(week)}
                </td>
                <td className="px-2 py-1.5 text-center text-slate-700">{assigned.toFixed(2)}</td>
                <td className="px-2 py-1.5 text-center text-slate-700">{available.toFixed(1)}</td>
                <td className="px-2 py-1.5 text-center">{statusEl}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PersonCard({ person }: { person: Person }) {
  const { updatePerson, deletePerson } = useStore();
  const [view, setView] = useState<null | 'allocation' | 'absence'>(null);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(person.name);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between p-4">
        <div>
          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePerson({ ...person, name });
                setEditingName(false);
              }}
              className="flex items-center gap-2"
            >
              <input
                autoFocus
                className="border border-blue-400 rounded px-2 py-0.5 text-sm focus:outline-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button type="submit" className="text-xs text-blue-600 font-medium">Save</button>
              <button type="button" onClick={() => setEditingName(false)} className="text-xs text-slate-400">Cancel</button>
            </form>
          ) : (
            <h3 className="font-semibold text-slate-800">{person.name}</h3>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setView(view === 'allocation' ? null : 'allocation')}
            className={`px-2 py-1 text-xs rounded border ${view === 'allocation' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
          >
            Allocation
          </button>
          <button
            onClick={() => setView(view === 'absence' ? null : 'absence')}
            className={`px-2 py-1 text-xs rounded border ${view === 'absence' ? 'bg-orange-50 border-orange-300 text-orange-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
          >
            Absences
          </button>
          <button
            onClick={() => setEditingName(true)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-400"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => deletePerson(person.id)}
            className="p-1.5 rounded hover:bg-red-50 text-red-400"
          >
            <Trash2 size={14} />
          </button>
          {view ? (
            <ChevronUp size={14} className="text-slate-400" />
          ) : (
            <ChevronDown size={14} className="text-slate-400" />
          )}
        </div>
      </div>

      {view === 'allocation' && (
        <div className="border-t border-slate-100 p-4">
          <p className="text-xs text-slate-500 mb-2">Current &amp; upcoming allocation (next 8 weeks)</p>
          <AllocationSummary person={person} />
        </div>
      )}

      {view === 'absence' && (
        <div className="border-t border-slate-100 p-4">
          <p className="text-xs text-slate-500 mb-2">Set absences in 0.2 FTE (1 day) increments</p>
          <AbsenceGrid person={person} />
        </div>
      )}
    </div>
  );
}

export function People() {
  const { people, addPerson } = useStore();
  const [newName, setNewName] = useState('');

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    addPerson({ id: nanoid(), name: newName.trim(), absences: [] });
    setNewName('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">People</h1>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Person name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button
          type="submit"
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Person
        </button>
      </form>

      {people.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg font-medium">No people yet</p>
          <p className="text-sm mt-1">Add team members to start planning</p>
        </div>
      )}

      <div className="space-y-3">
        {people.map((p) => (
          <PersonCard key={p.id} person={p} />
        ))}
      </div>
    </div>
  );
}
