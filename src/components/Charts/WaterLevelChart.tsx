'use client';

import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { Reading } from '@/lib/data-sources/types';

const PARAM_COLORS: Record<string, string> = {
  waterLevel: '#3b82f6',
  discharge: '#ef4444',
  temperature: '#f59e0b',
  dissolvedOxygen: '#22c55e',
  turbidity: '#a855f7',
  pH: '#06b6d4',
  specificConductance: '#ec4899',
};

const PARAM_LABELS: Record<string, string> = {
  waterLevel: 'Water Level',
  discharge: 'Discharge',
  temperature: 'Temperature',
  dissolvedOxygen: 'Dissolved O₂',
  turbidity: 'Turbidity',
  pH: 'pH',
  specificConductance: 'Conductance',
};

interface WaterLevelChartProps {
  readings: Reading[];
  title?: string;
  height?: number;
}

export default function WaterLevelChart({ readings, height = 200 }: WaterLevelChartProps) {
  const { dataByParam, parameters, units } = useMemo(() => {
    const paramMap = new Map<string, { time: number; value: number }[]>();
    const unitMap = new Map<string, string>();

    for (const r of readings) {
      if (!paramMap.has(r.parameter)) paramMap.set(r.parameter, []);
      paramMap.get(r.parameter)!.push({
        time: new Date(r.timestamp).getTime(),
        value: r.value,
      });
      if (r.unit) unitMap.set(r.parameter, r.unit);
    }

    // Sort each parameter's data by time
    for (const [, data] of paramMap) {
      data.sort((a, b) => a.time - b.time);
    }

    return {
      dataByParam: paramMap,
      parameters: Array.from(paramMap.keys()),
      units: unitMap,
    };
  }, [readings]);

  const [activeParam, setActiveParam] = useState<string>(
    parameters.includes('waterLevel') ? 'waterLevel' :
    parameters.includes('discharge') ? 'discharge' :
    parameters[0] || ''
  );

  // Update active param if readings change and current param isn't available
  const currentParam = parameters.includes(activeParam) ? activeParam : parameters[0] || '';
  const chartData = dataByParam.get(currentParam) || [];
  const color = PARAM_COLORS[currentParam] || '#6b7280';
  const unit = units.get(currentParam) || '';

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-36 bg-gray-50 rounded-lg">
        <p className="text-gray-400 text-sm">No data available</p>
      </div>
    );
  }

  const formatTime = (tick: number) => {
    const d = new Date(tick);
    const range = chartData[chartData.length - 1].time - chartData[0].time;
    if (range > 7 * 24 * 3600 * 1000) {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <div>
      {/* Parameter tabs */}
      {parameters.length > 1 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {parameters.map(param => (
            <button
              key={param}
              onClick={() => setActiveParam(param)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all ${
                currentParam === param
                  ? 'text-white shadow-sm'
                  : 'bg-gray-100 text-gray-500 hover:text-gray-700 hover:bg-gray-200'
              }`}
              style={currentParam === param ? { backgroundColor: PARAM_COLORS[param] || '#6b7280' } : {}}
            >
              {PARAM_LABELS[param] || param}
            </button>
          ))}
        </div>
      )}

      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <defs>
            <linearGradient id={`grad-${currentParam}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.2} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatTime}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(1)}
          />
          <Tooltip
            labelFormatter={(val) => new Date(val as number).toLocaleString()}
            formatter={(val) => [`${Number(val).toFixed(2)} ${unit}`, PARAM_LABELS[currentParam] || currentParam]}
            contentStyle={{
              borderRadius: '10px',
              border: '1px solid #e5e7eb',
              fontSize: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#grad-${currentParam})`}
            dot={false}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
