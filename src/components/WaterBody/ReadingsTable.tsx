'use client';

import type { Reading } from '@/lib/data-sources/types';
import { formatNumber, relativeTime } from '@/lib/utils';

interface ReadingsTableProps {
  readings: Reading[];
}

export default function ReadingsTable({ readings }: ReadingsTableProps) {
  if (readings.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        No readings available
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Time</th>
            <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Parameter</th>
            <th className="text-right py-2 px-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Value</th>
            <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Unit</th>
            <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Quality</th>
          </tr>
        </thead>
        <tbody>
          {readings.slice(0, 100).map((r, i) => (
            <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
              <td className="py-2 px-3 text-gray-600">{relativeTime(r.timestamp)}</td>
              <td className="py-2 px-3 text-gray-900 font-medium">{r.parameter}</td>
              <td className="py-2 px-3 text-gray-900 text-right font-mono">{formatNumber(r.value)}</td>
              <td className="py-2 px-3 text-gray-500">{r.unit}</td>
              <td className="py-2 px-3">
                {r.qualifiers?.map(q => (
                  <span key={q} className="text-xs px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 mr-1">
                    {q}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {readings.length > 100 && (
        <p className="text-center text-xs text-gray-400 py-2">
          Showing 100 of {readings.length} readings
        </p>
      )}
    </div>
  );
}
