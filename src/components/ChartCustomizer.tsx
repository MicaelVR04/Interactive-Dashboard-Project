import React from 'react';
import { ColumnMeta, ChartConfig, ChartType, AggregationType } from '../types';
import { BarChart3, LineChart, AreaChart as AreaIcon, PieChart, ScatterChart, Radar as RadarIcon, Layers, Palette, Sliders, Check } from 'lucide-react';

interface ChartCustomizerProps {
  columns: ColumnMeta[];
  config: ChartConfig;
  onChangeConfig: (newConfig: ChartConfig) => void;
}

export const ChartCustomizer: React.FC<ChartCustomizerProps> = ({ columns, config, onChangeConfig }) => {
  const numericCols = columns.filter(c => c.type === 'number');

  const chartTypes: Array<{ type: ChartType; label: string; icon: React.ReactNode }> = [
    { type: 'bar', label: 'Bar', icon: <BarChart3 className="w-4 h-4" /> },
    { type: 'line', label: 'Line', icon: <LineChart className="w-4 h-4" /> },
    { type: 'area', label: 'Area', icon: <AreaIcon className="w-4 h-4" /> },
    { type: 'pie', label: 'Pie', icon: <PieChart className="w-4 h-4" /> },
    { type: 'scatter', label: 'Scatter', icon: <ScatterChart className="w-4 h-4" /> },
    { type: 'radar', label: 'Radar', icon: <RadarIcon className="w-4 h-4" /> },
    { type: 'combi', label: 'Combi', icon: <Layers className="w-4 h-4" /> },
  ];

  const aggregations: Array<{ type: AggregationType; label: string }> = [
    { type: 'sum', label: 'Sum' },
    { type: 'avg', label: 'Average' },
    { type: 'count', label: 'Count' },
    { type: 'min', label: 'Min' },
    { type: 'max', label: 'Max' },
  ];

  const colorPalettes = [
    { key: 'indigo', label: 'Indigo / Cyan', color: 'bg-indigo-600' },
    { key: 'emerald', label: 'Emerald / Mint', color: 'bg-emerald-600' },
    { key: 'sunset', label: 'Sunset Warm', color: 'bg-amber-500' },
    { key: 'cyber', label: 'Neon Cyber', color: 'bg-fuchsia-600' },
  ];

  const handleYAxisToggle = (key: string) => {
    let current = [...config.yAxisKeys];
    if (current.includes(key)) {
      if (current.length > 1) {
        current = current.filter(k => k !== key);
      }
    } else {
      current.push(key);
    }
    onChangeConfig({ ...config, yAxisKeys: current });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-5 text-slate-800">
      
      {/* Title & Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Chart Settings</h3>
        </div>
        <input
          type="text"
          value={config.title}
          onChange={(e) => onChangeConfig({ ...config, title: e.target.value })}
          placeholder="Chart Title..."
          className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600 w-48"
        />
      </div>

      {/* Chart Type Selector */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wider">
          Visualization Type
        </label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {chartTypes.map((ct) => (
            <button
              key={ct.type}
              onClick={() => onChangeConfig({ ...config, type: ct.type })}
              className={`flex flex-col items-center justify-center p-2 rounded-lg text-xs font-medium transition border ${
                config.type === ct.type
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {ct.icon}
              <span className="text-[10px] mt-1">{ct.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Axis & Metrics Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* X-Axis Dimension */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
            X-Axis Category / Grouping
          </label>
          <select
            value={config.xAxisKey}
            onChange={(e) => onChangeConfig({ ...config, xAxisKey: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            {columns.map(c => (
              <option key={c.key} value={c.key}>
                {c.label} ({c.type})
              </option>
            ))}
          </select>
        </div>

        {/* Aggregation Function */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
            Aggregation Formula
          </label>
          <select
            value={config.aggregation}
            onChange={(e) => onChangeConfig({ ...config, aggregation: e.target.value as AggregationType })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            {aggregations.map(a => (
              <option key={a.type} value={a.type}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        {/* Color Palette */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
            Color Palette
          </label>
          <div className="flex items-center gap-1.5">
            {colorPalettes.map(p => (
              <button
                key={p.key}
                onClick={() => onChangeConfig({ ...config, colorScheme: p.key })}
                title={p.label}
                className={`flex-1 py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-xs transition ${
                  config.colorScheme === p.key
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${p.color}`} />
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Y-Axis Multi Metric Toggles */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
          Y-Axis Metrics (Select one or more)
        </label>
        <div className="flex flex-wrap gap-2">
          {(numericCols.length > 0 ? numericCols : columns).map(c => {
            const isSelected = config.yAxisKeys.includes(c.key);
            return (
              <button
                key={c.key}
                onClick={() => handleYAxisToggle(c.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition border ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-indigo-600" />}
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Display Toggles */}
      <div className="pt-2 flex items-center gap-4 text-xs text-slate-600 border-t border-slate-100">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!!config.stacked}
            onChange={(e) => onChangeConfig({ ...config, stacked: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600 focus:ring-0"
          />
          <span>Stacked Bars/Areas</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!!config.showGrid}
            onChange={(e) => onChangeConfig({ ...config, showGrid: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600 focus:ring-0"
          />
          <span>Grid Lines</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!!config.showLegend}
            onChange={(e) => onChangeConfig({ ...config, showLegend: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600 focus:ring-0"
          />
          <span>Legend</span>
        </label>
      </div>

    </div>
  );
};
