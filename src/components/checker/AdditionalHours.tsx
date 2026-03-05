'use client';

import { useState } from 'react';
import {
  AdditionalHourEntry,
  AdditionalHourType,
  ADDITIONAL_HOUR_TYPES,
} from '@/lib/engine/types';

interface AdditionalHoursProps {
  entries: AdditionalHourEntry[];
  onChange: (entries: AdditionalHourEntry[]) => void;
}

export default function AdditionalHours({ entries, onChange }: AdditionalHoursProps) {
  const [showSection, setShowSection] = useState(entries.length > 0);

  const addEntry = () => {
    onChange([...entries, { type: 'Overtime', hours: 0 }]);
  };

  const updateEntry = (
    index: number,
    field: keyof AdditionalHourEntry,
    value: string | number
  ) => {
    const next = [...entries];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const removeEntry = (index: number) => {
    onChange(entries.filter((_, i) => i !== index));
  };

  return (
    <div className="mb-6">
      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={showSection}
          onChange={e => {
            setShowSection(e.target.checked);
            if (!e.target.checked) onChange([]);
          }}
          className="rounded border-gray-300"
        />
        Add overtime / other hours
      </label>
      <p className="mt-1 text-xs text-gray-500 ml-6">
        Enable this if you need to add overtime, conference leave, or other hours not included in your shifts.
      </p>

      {showSection && (
        <div className="mt-3 ml-4 pl-4 border-l-2 border-[#14b8a6]">
          {entries.map((entry, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 mb-2">
              <select
                value={entry.type}
                onChange={e =>
                  updateEntry(i, 'type', e.target.value as AdditionalHourType)
                }
                className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
              >
                {ADDITIONAL_HOUR_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <input
                type="number"
                step="0.5"
                min="0"
                value={entry.hours || ''}
                onChange={e =>
                  updateEntry(i, 'hours', parseFloat(e.target.value) || 0)
                }
                placeholder="Hours"
                className="w-20 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
              />

              <input
                type="text"
                value={entry.date || ''}
                onChange={e => updateEntry(i, 'date', e.target.value)}
                placeholder="dd/mm/yyyy (optional)"
                className="w-40 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
              />

              <button
                onClick={() => removeEntry(i)}
                className="text-red-400 hover:text-red-600 text-xs"
              >
                Remove
              </button>
            </div>
          ))}

          <button
            onClick={addEntry}
            className="mt-1 text-sm text-[#1e3a5f] hover:underline"
          >
            + Add entry
          </button>
        </div>
      )}
    </div>
  );
}
