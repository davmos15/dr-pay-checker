'use client';

import { useState, useCallback } from 'react';
import { Shift, AdditionalHourEntry } from '@/lib/engine/types';
import { parseShiftPDF } from '@/lib/parsers/pdfParser';
import AdditionalHours from './AdditionalHours';

interface ShiftInputProps {
  onContinue: (shifts: Shift[], payPeriodStart: string, additionalHours: AdditionalHourEntry[]) => void;
  onBack: () => void;
}

interface ShiftRow {
  date: string;
  startTime: string;
  endTime: string;
  isOncall: boolean;
  isPublicHoliday: boolean;
}

const EMPTY_SHIFT: ShiftRow = {
  date: '',
  startTime: '',
  endTime: '',
  isOncall: false,
  isPublicHoliday: false,
};

function createEmptyRows(count: number): ShiftRow[] {
  return Array.from({ length: count }, () => ({ ...EMPTY_SHIFT }));
}

function parseTimeToDecimal(time: string): number {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return h + (m || 0) / 60;
}

function calculateShiftHours(startTime: string, endTime: string): number {
  const start = parseTimeToDecimal(startTime);
  const end = parseTimeToDecimal(endTime);
  if (end === 0 && start > 0) {
    // Midnight
    return 24 - start;
  }
  if (end <= start) {
    // Crosses midnight
    return 24 - start + end;
  }
  return end - start;
}

export default function ShiftInput({ onContinue, onBack }: ShiftInputProps) {
  const [activeTab, setActiveTab] = useState<'manual' | 'csv' | 'pdf'>('manual');
  const [payPeriodStart, setPayPeriodStart] = useState('');
  const [rows, setRows] = useState<ShiftRow[]>(createEmptyRows(14));
  const [csvText, setCsvText] = useState('');
  const [pdfProcessing, setPdfProcessing] = useState(false);
  const [pdfWarnings, setPdfWarnings] = useState<string[]>([]);
  const [additionalHours, setAdditionalHours] = useState<AdditionalHourEntry[]>([]);

  const updateRow = useCallback((index: number, field: keyof ShiftRow, value: string | boolean) => {
    setRows(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }, []);

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_SHIFT }]);

  const removeRow = (index: number) => {
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  const parseCSV = (text: string): ShiftRow[] => {
    const lines = text.trim().split('\n');
    return lines
      .slice(1) // skip header
      .map(line => {
        const parts = line.split(',').map(p => p.trim());
        return {
          date: parts[0] || '',
          startTime: parts[1] || '',
          endTime: parts[2] || '',
          isOncall: (parts[3] || '').toLowerCase() === 'true' || parts[3] === '1',
          isPublicHoliday: (parts[4] || '').toLowerCase() === 'true' || parts[4] === '1',
        };
      })
      .filter(r => r.date);
  };

  const handlePDFUpload = async (file: File) => {
    setPdfProcessing(true);
    setPdfWarnings([]);
    try {
      const result = await parseShiftPDF(file);
      setPdfWarnings(result.warnings);

      if (result.shifts.length > 0) {
        const extractedRows: ShiftRow[] = result.shifts.map(s => ({
          date: s.date,
          startTime: s.startTime,
          endTime: s.endTime,
          isOncall: s.isOncall,
          isPublicHoliday: false,
        }));
        setRows(extractedRows);
        setActiveTab('manual'); // Switch to manual tab for review/editing
      }
    } catch {
      setPdfWarnings(['Failed to read PDF file. Please try CSV or manual entry.']);
    } finally {
      setPdfProcessing(false);
    }
  };

  const handleSubmit = () => {
    if (!payPeriodStart) return;

    const shiftRows = activeTab === 'csv' ? parseCSV(csvText) : rows;

    const shifts: Shift[] = shiftRows
      .filter(r => r.date && (r.isOncall || (r.startTime && r.endTime)))
      .map(r => {
        const startHour = parseTimeToDecimal(r.startTime);
        const endHour = parseTimeToDecimal(r.endTime);
        const hours = r.isOncall
          ? calculateShiftHours(r.startTime, r.endTime)
          : calculateShiftHours(r.startTime, r.endTime);
        const finishesNextDay = !r.isOncall && endHour !== 0 && endHour < startHour;

        return {
          date: r.date,
          startHour,
          endHour,
          hours,
          finishesNextDay,
          isOncall: r.isOncall,
          oncallHours: r.isOncall ? hours : 0,
          isPublicHoliday: r.isPublicHoliday,
        };
      });

    if (shifts.length === 0) return;
    onContinue(shifts, payPeriodStart, additionalHours);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">
        Step 2: Enter Your Shifts
      </h2>

      {/* Pay Period Start */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Pay Period Start Date (first day of the fortnight)
        </label>
        <input
          type="text"
          value={payPeriodStart}
          onChange={e => setPayPeriodStart(e.target.value)}
          placeholder="dd/mm/yyyy"
          className="w-64 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
        />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-4">
        <button
          onClick={() => setActiveTab('manual')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'manual'
              ? 'border-[#1e3a5f] text-[#1e3a5f]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Manual Entry
        </button>
        <button
          onClick={() => setActiveTab('csv')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'csv'
              ? 'border-[#1e3a5f] text-[#1e3a5f]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          CSV Upload
        </button>
        <button
          onClick={() => setActiveTab('pdf')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'pdf'
              ? 'border-[#1e3a5f] text-[#1e3a5f]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          PDF Upload
        </button>
      </div>

      {activeTab === 'manual' && (
        <>
          {/* Manual Entry Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-2 py-2 font-medium text-gray-600">Date</th>
                  <th className="px-2 py-2 font-medium text-gray-600">Start</th>
                  <th className="px-2 py-2 font-medium text-gray-600">End</th>
                  <th className="px-2 py-2 font-medium text-gray-600 text-center">On-Call</th>
                  <th className="px-2 py-2 font-medium text-gray-600 text-center">Pub Hol</th>
                  <th className="px-2 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="px-2 py-1">
                      <input
                        type="text"
                        value={row.date}
                        onChange={e => updateRow(i, 'date', e.target.value)}
                        placeholder="dd/mm/yyyy"
                        className="w-28 border border-gray-200 rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="time"
                        value={row.startTime}
                        onChange={e => updateRow(i, 'startTime', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="time"
                        value={row.endTime}
                        onChange={e => updateRow(i, 'endTime', e.target.value)}
                        className="border border-gray-200 rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        checked={row.isOncall}
                        onChange={e => updateRow(i, 'isOncall', e.target.checked)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        checked={row.isPublicHoliday}
                        onChange={e => updateRow(i, 'isPublicHoliday', e.target.checked)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={() => removeRow(i)}
                        className="text-red-400 hover:text-red-600 text-xs"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={addRow}
            className="mt-2 text-sm text-[#1e3a5f] hover:underline"
          >
            + Add shift
          </button>
        </>
      )}

      {activeTab === 'csv' && (
        <>
          {/* CSV Input */}
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">
              Paste CSV with columns: <code className="bg-gray-100 px-1 rounded text-xs">date,start,end,oncall,publicholiday</code>
            </p>
            <textarea
              value={csvText}
              onChange={e => setCsvText(e.target.value)}
              rows={12}
              placeholder={`date,start,end,oncall,publicholiday\n26/01/2026,07:30,17:00,false,true\n28/01/2026,14:00,00:00,false,false`}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
            />
          </div>
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-700 mb-1">Or upload a CSV file</p>
            <label className="inline-block cursor-pointer bg-[#1e3a5f] hover:bg-[#2a5080] text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm">
              Choose CSV File
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = ev => setCsvText(ev.target?.result as string || '');
                    reader.readAsText(file);
                  }
                }}
              />
            </label>
          </div>
        </>
      )}

      {activeTab === 'pdf' && (
        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-3">
            Upload a roster or timesheet PDF. We&apos;ll extract shift dates and times, then show them
            in the manual entry table for you to review and edit.
          </p>
          <label className="inline-block cursor-pointer bg-[#1e3a5f] hover:bg-[#2a5080] text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm">
            Choose PDF File
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handlePDFUpload(file);
              }}
            />
          </label>
          {pdfProcessing && (
            <p className="mt-2 text-sm text-[#1e3a5f]">
              <span className="inline-block animate-spin mr-2">&#9696;</span>
              Extracting shift data from PDF...
            </p>
          )}
          {pdfWarnings.length > 0 && (
            <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <ul className="text-sm text-amber-700 list-disc list-inside">
                {pdfWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Additional Hours */}
      <div className="mt-4">
        <AdditionalHours entries={additionalHours} onChange={setAdditionalHours} />
      </div>

      {/* Nav buttons */}
      <div className="flex gap-3 mt-6">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
        >
          &larr; Back
        </button>
        <button
          onClick={handleSubmit}
          disabled={!payPeriodStart}
          className="flex-1 bg-[#1e3a5f] hover:bg-[#2a5080] disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg transition-colors"
        >
          Calculate Pay &rarr;
        </button>
      </div>
    </div>
  );
}
