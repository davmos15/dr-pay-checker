'use client';

import { CalculationResult } from '@/lib/engine/types';
import { formatCurrency } from '@/lib/utils/currency';

interface ResultsSummaryProps {
  result: CalculationResult;
  onBack: () => void;
  onStartOver: () => void;
}

export default function ResultsSummary({ result, onBack, onStartOver }: ResultsSummaryProps) {
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">
        Step 3: Your Pay Breakdown
      </h2>

      {/* Summary Card */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <p className="text-sm text-blue-700 font-medium">EBA Calculated Gross</p>
            <p className="text-3xl font-bold text-[#1e3a5f] font-mono-amount mt-1">
              {formatCurrency(result.totalEBA)}
            </p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
            <p className="text-sm text-gray-600 font-medium">Total Pay Lines</p>
            <p className="text-3xl font-bold text-gray-800 mt-1">
              {result.lines.length}
            </p>
          </div>
        </div>
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <h3 className="text-sm font-semibold text-amber-800 mb-1">Notes</h3>
          <ul className="text-sm text-amber-700 list-disc list-inside">
            {result.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Shift Breakdown */}
      <div className="mb-8">
        <h3 className="text-lg font-bold text-[#1e3a5f] mb-3">Shift Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 text-left border-b border-gray-200">
                <th className="px-3 py-2 font-medium text-gray-600">Date</th>
                <th className="px-3 py-2 font-medium text-gray-600">Day</th>
                <th className="px-3 py-2 font-medium text-gray-600">Time</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-right">Hours</th>
                <th className="px-3 py-2 font-medium text-gray-600">Class</th>
                <th className="px-3 py-2 font-medium text-gray-600">Week</th>
                <th className="px-3 py-2 font-medium text-gray-600">Flags</th>
              </tr>
            </thead>
            <tbody>
              {result.shifts.map((shift, i) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono-amount">{shift.date}</td>
                  <td className="px-3 py-2">{shift.dayName}</td>
                  <td className="px-3 py-2 font-mono-amount">{shift.startTime}–{shift.endTime}</td>
                  <td className="px-3 py-2 text-right font-mono-amount">{shift.hours.toFixed(1)}</td>
                  <td className="px-3 py-2">{shift.classification}</td>
                  <td className="px-3 py-2 text-center">{shift.week}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {shift.flags.map((flag, fi) => (
                        <span
                          key={fi}
                          className={`inline-block text-xs px-2 py-0.5 rounded-full ${
                            flag === 'Public Holiday'
                              ? 'bg-red-100 text-red-700'
                              : flag === 'On-Call'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {flag}
                        </span>
                      ))}
                      {shift.overtimeHours > 0 && (
                        <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                          OT {shift.overtimeHours.toFixed(1)}h
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay Calculation Detail */}
      <div className="mb-8">
        <h3 className="text-lg font-bold text-[#1e3a5f] mb-3">EBA Pay Calculation</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 text-left border-b border-gray-200">
                <th className="px-3 py-2 font-medium text-gray-600">Type</th>
                <th className="px-3 py-2 font-medium text-gray-600">Description</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-right">Hours</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-right">Rate</th>
                <th className="px-3 py-2 font-medium text-gray-600 text-right">Amount</th>
                <th className="px-3 py-2 font-medium text-gray-600">Clause</th>
              </tr>
            </thead>
            <tbody>
              {result.lines.map((line, i) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{line.type}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {line.description}
                    {line.note && (
                      <span className="block text-xs text-gray-400 mt-0.5">{line.note}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-amount">
                    {line.hours > 0 ? line.hours.toFixed(2) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-amount">
                    {line.rate > 0 ? `$${line.rate.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-amount font-semibold">
                    {formatCurrency(line.amount)}
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-500">{line.clause}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#1e3a5f] text-white font-bold">
                <td className="px-3 py-3" colSpan={4}>
                  TOTAL GROSS
                </td>
                <td className="px-3 py-3 text-right font-mono-amount text-lg">
                  {formatCurrency(result.totalEBA)}
                </td>
                <td className="px-3 py-3"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-sm text-yellow-800">
        <strong>Disclaimer:</strong> This is an estimate based on our interpretation of the EBA.
        It is not legal, financial, or employment advice. Always verify with your payroll department or union.
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
        >
          &larr; Back
        </button>
        <button
          onClick={onStartOver}
          className="px-6 py-3 bg-[#1e3a5f] hover:bg-[#2a5080] text-white font-semibold rounded-lg transition-colors"
        >
          Start Over
        </button>
        <button
          onClick={() => window.print()}
          className="px-6 py-3 border border-[#1e3a5f] text-[#1e3a5f] rounded-lg font-medium hover:bg-blue-50 transition-colors"
        >
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
