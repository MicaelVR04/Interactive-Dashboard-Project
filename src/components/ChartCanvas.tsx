import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ChartConfig } from '../types';

interface ChartCanvasProps {
  config: ChartConfig;
  data: Record<string, any>[];
}

const COLOR_PALETTES: Record<string, string[]> = {
  indigo: ['#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
  emerald: ['#10b981', '#059669', '#34d399', '#06b6d4', '#3b82f6', '#84cc16', '#eab308'],
  sunset: ['#f43f5e', '#fb923c', '#f59e0b', '#eab308', '#84cc16', '#06b6d4', '#6366f1'],
  cyber: ['#00f5d4', '#7b2cbf', '#f72585', '#4cc9f0', '#4361ee', '#3a0ca3', '#7209b7']
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 p-3 rounded-xl shadow-lg text-xs text-slate-800 z-50">
        <p className="font-bold text-slate-900 border-b border-slate-100 pb-1 mb-1.5">{label}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 font-medium" style={{ color: entry.color || entry.fill }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-slate-900">
                {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export const ChartCanvas: React.FC<ChartCanvasProps> = ({ config, data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-80 flex flex-col items-center justify-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
        <p className="text-sm font-medium">No aggregate data available for this chart configuration.</p>
        <p className="text-xs text-slate-400 mt-1">Try selecting different X or Y axis metrics.</p>
      </div>
    );
  }

  const palette = COLOR_PALETTES[config.colorScheme] || COLOR_PALETTES.indigo;

  return (
    <div className="w-full h-[400px] sm:h-[450px] p-2">
      <ResponsiveContainer width="100%" height="100%">
        {(() => {
          switch (config.type) {
            
            // 1. BAR / COLUMN CHART
            case 'bar':
              return (
                <BarChart data={data} margin={{ top: 20, right: 20, left: 10, bottom: 60 }}>
                  {config.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />}
                  <XAxis
                    dataKey={config.xAxisKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />}
                  {config.yAxisKeys.map((yKey, i) => (
                    <Bar
                      key={yKey}
                      dataKey={yKey}
                      fill={palette[i % palette.length]}
                      stackId={config.stacked ? 'a' : undefined}
                      radius={config.stacked ? [0, 0, 0, 0] : [6, 6, 0, 0]}
                    />
                  ))}
                </BarChart>
              );

            // 2. LINE CHART
            case 'line':
              return (
                <LineChart data={data} margin={{ top: 20, right: 20, left: 10, bottom: 60 }}>
                  {config.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />}
                  <XAxis
                    dataKey={config.xAxisKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />}
                  {config.yAxisKeys.map((yKey, i) => (
                    <Line
                      key={yKey}
                      type="monotone"
                      dataKey={yKey}
                      stroke={palette[i % palette.length]}
                      strokeWidth={3}
                      dot={{ r: 4, fill: palette[i % palette.length] }}
                      activeDot={{ r: 6 }}
                    />
                  ))}
                </LineChart>
              );

            // 3. AREA CHART
            case 'area':
              return (
                <AreaChart data={data} margin={{ top: 20, right: 20, left: 10, bottom: 60 }}>
                  <defs>
                    {config.yAxisKeys.map((yKey, i) => {
                      const color = palette[i % palette.length];
                      return (
                        <linearGradient key={`grad-${yKey}`} id={`grad-${yKey}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={color} stopOpacity={0.6} />
                          <stop offset="95%" stopColor={color} stopOpacity={0.05} />
                        </linearGradient>
                      );
                    })}
                  </defs>
                  {config.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />}
                  <XAxis
                    dataKey={config.xAxisKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />}
                  {config.yAxisKeys.map((yKey, i) => (
                    <Area
                      key={yKey}
                      type="monotone"
                      dataKey={yKey}
                      stroke={palette[i % palette.length]}
                      fillOpacity={1}
                      fill={`url(#grad-${yKey})`}
                      stackId={config.stacked ? 'a' : undefined}
                    />
                  ))}
                </AreaChart>
              );

            // 4. PIE / DONUT CHART
            case 'pie':
              const primaryYKey = config.yAxisKeys[0] || '';
              return (
                <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
                  <Pie
                    data={data}
                    dataKey={primaryYKey}
                    nameKey={config.xAxisKey}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={3}
                    label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    labelLine={false}
                  >
                    {data.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={palette[index % palette.length]} />
                    ))}
                  </Pie>
                </PieChart>
              );

            // 5. SCATTER PLOT
            case 'scatter':
              const scatterYKey = config.yAxisKeys[0] || '';
              return (
                <ScatterChart margin={{ top: 20, right: 20, left: 10, bottom: 40 }}>
                  {config.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />}
                  <XAxis
                    dataKey={config.xAxisKey}
                    name={config.xAxisKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    dataKey={scatterYKey}
                    name={scatterYKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
                  <Scatter name={scatterYKey} data={data} fill={palette[0]}>
                    {data.map((_, index) => (
                      <Cell key={`scatter-cell-${index}`} fill={palette[index % palette.length]} />
                    ))}
                  </Scatter>
                </ScatterChart>
              );

            // 6. RADAR CHART
            case 'radar':
              return (
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey={config.xAxisKey} stroke="#64748b" fontSize={11} />
                  <PolarRadiusAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
                  {config.yAxisKeys.map((yKey, i) => (
                    <Radar
                      key={yKey}
                      name={yKey}
                      dataKey={yKey}
                      stroke={palette[i % palette.length]}
                      fill={palette[i % palette.length]}
                      fillOpacity={0.4}
                    />
                  ))}
                </RadarChart>
              );

            // 7. COMBI CHART (BAR + LINE)
            case 'combi':
              const barKey = config.yAxisKeys[0];
              const lineKey = config.yAxisKeys[1] || config.yAxisKeys[0];
              return (
                <ComposedChart data={data} margin={{ top: 20, right: 20, left: 10, bottom: 60 }}>
                  {config.showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />}
                  <XAxis
                    dataKey={config.xAxisKey}
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis yAxisId="left" stroke="#64748b" fontSize={11} tickLine={false} />
                  {config.yAxisKeys.length > 1 && (
                    <YAxis yAxisId="right" orientation="right" stroke="#0284c7" fontSize={11} tickLine={false} />
                  )}
                  <Tooltip content={<CustomTooltip />} />
                  {config.showLegend && <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />}
                  {barKey && (
                    <Bar
                      yAxisId="left"
                      dataKey={barKey}
                      fill={palette[0]}
                      radius={[6, 6, 0, 0]}
                    />
                  )}
                  {lineKey && (
                    <Line
                      yAxisId={config.yAxisKeys.length > 1 ? 'right' : 'left'}
                      type="monotone"
                      dataKey={lineKey}
                      stroke={palette[1] || '#f59e0b'}
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  )}
                </ComposedChart>
              );

            default:
              return null;
          }
        })()}
      </ResponsiveContainer>
    </div>
  );
};
