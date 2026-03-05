'use client';

import { useState, useCallback } from 'react';
import {
  EBA,
  Classification,
  PayslipLine,
  PayslipUploadData,
  AdditionalHourEntry,
  PDFExtractionResult,
} from '@/lib/engine/types';
import { parsePayslipCSV } from '@/lib/parsers/csvParser';
import { parsePayslipPDF } from '@/lib/parsers/pdfParser';
import AdditionalHours from './AdditionalHours';

interface PayslipUploadProps {
  ebas: EBA[];
  onContinue: (data: PayslipUploadData) => void;
}

export default function PayslipUpload({ ebas, onContinue }: PayslipUploadProps) {
  // Upload state
  const [uploadState, setUploadState] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [uploadError, setUploadError] = useState('');
  const [extractionResult, setExtractionResult] = useState<PDFExtractionResult | null>(null);
  const [fileName, setFileName] = useState('');

  // EBA / classification state
  const [selectedEBAId, setSelectedEBAId] = useState(ebas[0]?.id || '');
  const [classWeek1Code, setClassWeek1Code] = useState('');
  const [classWeek2Code, setClassWeek2Code] = useState('');
  const [sameClassification, setSameClassification] = useState(true);
  const [ebaAutoDetected, setEbaAutoDetected] = useState(false);
  const [classAutoDetected, setClassAutoDetected] = useState(false);

  // Payslip lines
  const [payslipLines, setPayslipLines] = useState<PayslipLine[]>([]);

  // Public holidays
  const [publicHolidayInput, setPublicHolidayInput] = useState('');

  // Additional hours
  const [additionalHours, setAdditionalHours] = useState<AdditionalHourEntry[]>([]);

  const selectedEBA = ebas.find(e => e.id === selectedEBAId);
  const classifications = selectedEBA?.classifications || [];

  const handleFileUpload = useCallback(async (file: File) => {
    setUploadState('processing');
    setUploadError('');
    setFileName(file.name);

    try {
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.pdf')) {
        const result = await parsePayslipPDF(file);
        setExtractionResult(result);

        // Auto-select EBA if detected
        if (result.detectedEBAId) {
          setSelectedEBAId(result.detectedEBAId);
          setEbaAutoDetected(true);
        }

        // Auto-select classification if detected
        if (result.detectedClassificationCodes.length > 0) {
          setClassWeek1Code(result.detectedClassificationCodes[0]);
          setClassAutoDetected(true);
          if (result.detectedClassificationCodes.length > 1) {
            setSameClassification(false);
            setClassWeek2Code(result.detectedClassificationCodes[1]);
          }
        }

        setPayslipLines(result.payslipLines);
        setUploadState('done');
      } else if (lowerName.endsWith('.csv')) {
        const text = await file.text();
        const lines = parsePayslipCSV(text);
        setPayslipLines(lines);
        setExtractionResult(null);
        setUploadState('done');
      } else {
        throw new Error('Unsupported file type. Please upload a PDF or CSV file.');
      }
    } catch (err) {
      setUploadState('error');
      setUploadError(err instanceof Error ? err.message : 'Failed to process file.');
    }
  }, []);

  const getHourlyRate = (code: string) => {
    if (!selectedEBA) return '';
    const c = classifications.find(cl => cl.code === code);
    if (!c) return '';
    const rate = c.weeklyRate / selectedEBA.hourlyDivisor[c.category];
    return `$${rate.toFixed(2)}/hr ($${c.weeklyRate.toFixed(2)}/wk)`;
  };

  const updatePayslipLine = (index: number, field: keyof PayslipLine, value: string | number) => {
    setPayslipLines(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const removePayslipLine = (index: number) => {
    setPayslipLines(prev => prev.filter((_, i) => i !== index));
  };

  const addPayslipLine = () => {
    setPayslipLines(prev => [...prev, { description: '', hours: 0, rate: 0, amount: 0 }]);
  };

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
      payslipLines,
      additionalHours,
    });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">
        Step 1: Upload Your Payslip
      </h2>

      {/* File Upload Zone */}
      <div className="mb-6">
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            uploadState === 'done'
              ? 'border-green-300 bg-green-50'
              : uploadState === 'error'
                ? 'border-red-300 bg-red-50'
                : 'border-gray-300 bg-gray-50 hover:border-[#1e3a5f] hover:bg-blue-50'
          }`}
        >
          {uploadState === 'processing' ? (
            <div className="text-[#1e3a5f]">
              <div className="animate-spin inline-block w-6 h-6 border-2 border-current border-t-transparent rounded-full mb-2" />
              <p className="text-sm font-medium">Extracting payslip data...</p>
            </div>
          ) : uploadState === 'done' ? (
            <div className="text-green-700">
              <p className="text-lg font-semibold mb-1">&#10003; {fileName}</p>
              <p className="text-sm">
                File processed successfully.{' '}
                <button
                  onClick={() => {
                    setUploadState('idle');
                    setExtractionResult(null);
                    setPayslipLines([]);
                    setEbaAutoDetected(false);
                    setClassAutoDetected(false);
                  }}
                  className="text-[#1e3a5f] underline"
                >
                  Upload a different file
                </button>
              </p>
            </div>
          ) : uploadState === 'error' ? (
            <div className="text-red-700">
              <p className="text-sm font-medium mb-1">{uploadError}</p>
              <button
                onClick={() => setUploadState('idle')}
                className="text-sm text-[#1e3a5f] underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <div>
              <p className="text-gray-600 mb-3">
                Upload your payslip to auto-detect your EBA and classification
              </p>
              <label className="inline-block cursor-pointer bg-[#1e3a5f] hover:bg-[#2a5080] text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm">
                Choose PDF or CSV
                <input
                  type="file"
                  accept=".pdf,.csv"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />
              </label>
              <p className="text-xs text-gray-400 mt-2">
                All data stays in your browser — nothing is uploaded to any server.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Extraction warnings */}
      {extractionResult && extractionResult.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <ul className="text-sm text-amber-700 list-disc list-inside">
            {extractionResult.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Extracted text preview */}
      {extractionResult && extractionResult.rawText && (
        <details className="mb-6 border border-gray-200 rounded-lg">
          <summary className="px-4 py-2 text-sm font-medium text-gray-600 cursor-pointer hover:bg-gray-50">
            View extracted text
          </summary>
          <pre className="px-4 py-3 text-xs text-gray-500 overflow-x-auto max-h-48 overflow-y-auto bg-gray-50 whitespace-pre-wrap">
            {extractionResult.rawText}
          </pre>
        </details>
      )}

      {/* EBA Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Enterprise Bargaining Agreement
          {ebaAutoDetected && (
            <span className="ml-2 text-xs text-green-600 font-normal">
              &#10003; Auto-detected
            </span>
          )}
        </label>
        <select
          value={selectedEBAId}
          onChange={e => {
            setSelectedEBAId(e.target.value);
            setEbaAutoDetected(false);
          }}
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent ${
            ebaAutoDetected ? 'border-green-300 bg-green-50' : 'border-gray-300'
          }`}
        >
          {ebas.map(eba => (
            <option key={eba.id} value={eba.id}>
              {eba.shortName} ({eba.rateLabel})
            </option>
          ))}
        </select>
        {selectedEBA && (
          <p className="mt-1 text-xs text-gray-500">
            {selectedEBA.name} — Effective {selectedEBA.effectiveFrom} to{' '}
            {selectedEBA.effectiveTo}
          </p>
        )}
      </div>

      {/* Classification Week 1 */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Classification — Week 1
          {classAutoDetected && (
            <span className="ml-2 text-xs text-green-600 font-normal">
              &#10003; Auto-detected
            </span>
          )}
        </label>
        <select
          value={classWeek1Code}
          onChange={e => {
            setClassWeek1Code(e.target.value);
            setClassAutoDetected(false);
          }}
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent ${
            classAutoDetected ? 'border-green-300 bg-green-50' : 'border-gray-300'
          }`}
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

      {/* Classification Week 2 */}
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

      {/* Payslip Line Items */}
      {payslipLines.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            Extracted Payslip Lines
            <span className="text-xs text-gray-400 font-normal ml-2">
              Review and edit if needed
            </span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 text-left border-b border-gray-200">
                  <th className="px-2 py-2 font-medium text-gray-600">Description</th>
                  <th className="px-2 py-2 font-medium text-gray-600 text-right">Hours</th>
                  <th className="px-2 py-2 font-medium text-gray-600 text-right">Rate</th>
                  <th className="px-2 py-2 font-medium text-gray-600 text-right">Amount</th>
                  <th className="px-2 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {payslipLines.map((line, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="px-2 py-1">
                      <input
                        type="text"
                        value={line.description}
                        onChange={e => updatePayslipLine(i, 'description', e.target.value)}
                        className="w-full border border-gray-200 rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.hours || ''}
                        onChange={e =>
                          updatePayslipLine(i, 'hours', parseFloat(e.target.value) || 0)
                        }
                        className="w-20 border border-gray-200 rounded px-2 py-1 text-sm text-right"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.rate || ''}
                        onChange={e =>
                          updatePayslipLine(i, 'rate', parseFloat(e.target.value) || 0)
                        }
                        className="w-24 border border-gray-200 rounded px-2 py-1 text-sm text-right"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.amount || ''}
                        onChange={e =>
                          updatePayslipLine(i, 'amount', parseFloat(e.target.value) || 0)
                        }
                        className="w-28 border border-gray-200 rounded px-2 py-1 text-sm text-right"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <button
                        onClick={() => removePayslipLine(i)}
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
            onClick={addPayslipLine}
            className="mt-2 text-sm text-[#1e3a5f] hover:underline"
          >
            + Add line
          </button>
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

      {/* Additional Hours */}
      <AdditionalHours entries={additionalHours} onChange={setAdditionalHours} />

      {/* Continue Button */}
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
