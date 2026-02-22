'use client';

import { useState } from 'react';
import { EBA, Classification } from '@/lib/engine/types';

interface EBASelectorProps {
  ebas: EBA[];
  onContinue: (data: {
    eba: EBA;
    classificationWeek1: Classification;
    classificationWeek2: Classification;
    publicHolidayDates: string[];
  }) => void;
}

export default function EBASelector({ ebas, onContinue }: EBASelectorProps) {
  const [selectedEBAId, setSelectedEBAId] = useState(ebas[0]?.id || '');
  const [classWeek1Code, setClassWeek1Code] = useState('');
  const [classWeek2Code, setClassWeek2Code] = useState('');
  const [sameClassification, setSameClassification] = useState(true);
  const [publicHolidayInput, setPublicHolidayInput] = useState('');

  const selectedEBA = ebas.find(e => e.id === selectedEBAId);
  const classifications = selectedEBA?.classifications || [];

  const handleSubmit = () => {
    if (!selectedEBA || !classWeek1Code) return;
    const c1 = classifications.find(c => c.code === classWeek1Code);
    const c2 = sameClassification
      ? c1
      : classifications.find(c => c.code === classWeek2Code);
    if (!c1 || !c2) return;

    const phDates = publicHolidayInput
      .split(',')
      .map(d => d.trim())
      .filter(d => /^\d{2}\/\d{2}\/\d{4}$/.test(d));

    onContinue({
      eba: selectedEBA,
      classificationWeek1: c1,
      classificationWeek2: c2,
      publicHolidayDates: phDates,
    });
  };

  const getHourlyRate = (code: string) => {
    if (!selectedEBA) return '';
    const c = classifications.find(cl => cl.code === code);
    if (!c) return '';
    const rate = c.weeklyRate / selectedEBA.hourlyDivisor[c.category];
    return `$${rate.toFixed(2)}/hr ($${c.weeklyRate.toFixed(2)}/wk)`;
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">
        Step 1: Select your EBA &amp; Classification
      </h2>

      {/* EBA Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Enterprise Bargaining Agreement
        </label>
        <select
          value={selectedEBAId}
          onChange={e => setSelectedEBAId(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
        >
          {ebas.map(eba => (
            <option key={eba.id} value={eba.id}>
              {eba.shortName} ({eba.rateLabel})
            </option>
          ))}
        </select>
        {selectedEBA && (
          <p className="mt-1 text-xs text-gray-500">
            {selectedEBA.name} — Effective {selectedEBA.effectiveFrom} to {selectedEBA.effectiveTo}
          </p>
        )}
      </div>

      {/* Classification Week 1 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Classification — Week 1
        </label>
        <select
          value={classWeek1Code}
          onChange={e => setClassWeek1Code(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
        >
          <option value="">Select classification...</option>
          {classifications.map(c => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.label}
            </option>
          ))}
        </select>
        {classWeek1Code && (
          <p className="mt-1 text-xs text-gray-500">{getHourlyRate(classWeek1Code)}</p>
        )}
      </div>

      {/* Same classification toggle */}
      <div className="mb-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={sameClassification}
            onChange={e => setSameClassification(e.target.checked)}
            className="rounded border-gray-300"
          />
          Same classification for Week 2
        </label>
      </div>

      {/* Classification Week 2 (if different) */}
      {!sameClassification && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Classification — Week 2
          </label>
          <select
            value={classWeek2Code}
            onChange={e => setClassWeek2Code(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
          >
            <option value="">Select classification...</option>
            {classifications.map(c => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.label}
              </option>
            ))}
          </select>
          {classWeek2Code && (
            <p className="mt-1 text-xs text-gray-500">{getHourlyRate(classWeek2Code)}</p>
          )}
        </div>
      )}

      {/* Public Holidays */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Public Holiday Dates (optional)
        </label>
        <input
          type="text"
          value={publicHolidayInput}
          onChange={e => setPublicHolidayInput(e.target.value)}
          placeholder="e.g. 26/01/2026, 25/04/2026"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
        />
        <p className="mt-1 text-xs text-gray-500">
          Comma-separated dd/mm/yyyy dates. Enter any public holidays in the pay period.
        </p>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!classWeek1Code || (!sameClassification && !classWeek2Code)}
        className="w-full bg-[#1e3a5f] hover:bg-[#2a5080] disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-colors"
      >
        Continue &rarr;
      </button>
    </div>
  );
}
