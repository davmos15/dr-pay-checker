'use client';

import { useState } from 'react';
import { EBA } from '@/lib/engine/types';
import ebaData from '../../../data/ebas/dit-vphs-ama-2022-2026.json';

const initialEBAs: EBA[] = [ebaData as EBA];

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [ebas, setEbas] = useState<EBA[]>(initialEBAs);
  const [selectedEBAId, setSelectedEBAId] = useState<string | null>(null);

  // Simple password protection (placeholder for NextAuth Google OAuth)
  const handleLogin = () => {
    // In production, this will use NextAuth.js with Google OAuth
    // For now, use a simple check to prevent casual access
    if (password === 'admin') {
      setAuthenticated(true);
    }
  };

  const selectedEBA = ebas.find(e => e.id === selectedEBAId);

  const handleExportJSON = (eba: EBA) => {
    const blob = new Blob([JSON.stringify(eba, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${eba.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authenticated) {
    return (
      <div className="py-16 px-4">
        <div className="max-w-md mx-auto text-center">
          <h1 className="text-2xl font-bold text-[#1e3a5f] mb-6">Admin Panel</h1>
          <p className="text-gray-600 mb-6">
            This area is restricted to authorised administrators.
            In production, this will use Google OAuth.
          </p>
          <div className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="Enter admin password"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-center"
            />
            <button
              onClick={handleLogin}
              className="w-full bg-[#1e3a5f] hover:bg-[#2a5080] text-white py-2 rounded-lg font-medium"
            >
              Log In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-[#1e3a5f] mb-6">EBA Management</h1>

        {/* EBA List */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-lg">Loaded EBAs</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {ebas.map(eba => (
              <div
                key={eba.id}
                className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 cursor-pointer"
                onClick={() => setSelectedEBAId(eba.id === selectedEBAId ? null : eba.id)}
              >
                <div>
                  <p className="font-medium">{eba.shortName}</p>
                  <p className="text-sm text-gray-500">
                    {eba.state} | {eba.effectiveFrom} – {eba.effectiveTo} | {eba.classifications.length} classifications
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportJSON(eba);
                    }}
                    className="text-sm px-3 py-1 border border-gray-300 rounded hover:bg-gray-100"
                  >
                    Export JSON
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EBA Detail */}
        {selectedEBA && (
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-lg">{selectedEBA.name}</h2>
              <p className="text-sm text-gray-500">{selectedEBA.rateLabel}</p>
            </div>

            {/* Classifications Table */}
            <div className="px-6 py-4">
              <h3 className="font-medium text-sm text-gray-700 mb-3">Classifications</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-3 py-2">Code</th>
                      <th className="px-3 py-2">Label</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2 text-right">Weekly Rate</th>
                      <th className="px-3 py-2 text-right">Hourly Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEBA.classifications.map(c => (
                      <tr key={c.code} className="border-b border-gray-100">
                        <td className="px-3 py-2 font-mono">{c.code}</td>
                        <td className="px-3 py-2">{c.label}</td>
                        <td className="px-3 py-2">{c.category}</td>
                        <td className="px-3 py-2 text-right font-mono">
                          ${c.weeklyRate.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          ${(c.weeklyRate / selectedEBA.hourlyDivisor[c.category]).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Penalty Rates */}
            <div className="px-6 py-4 border-t border-gray-200">
              <h3 className="font-medium text-sm text-gray-700 mb-3">Shift Penalties (per shift)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(selectedEBA.shiftPenaltyPerShift).map(([cat, rate]) => (
                  <div key={cat} className="bg-gray-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-500">{cat}</p>
                    <p className="font-mono font-semibold">${rate.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Overtime Rates */}
            <div className="px-6 py-4 border-t border-gray-200">
              <h3 className="font-medium text-sm text-gray-700 mb-3">Overtime Multipliers</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Mon-Sat first 2h</p>
                  <p className="font-semibold">{selectedEBA.overtime.monSatFirst2Hours}x</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Mon-Sat after 2h</p>
                  <p className="font-semibold">{selectedEBA.overtime.monSatAfter2Hours}x</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Sunday all hours</p>
                  <p className="font-semibold">{selectedEBA.overtime.sundayAllHours}x</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Public Holiday</p>
                  <p className="font-semibold">{selectedEBA.overtime.publicHolidayAllHours}x</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
