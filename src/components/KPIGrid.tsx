import React from 'react';
import { ColumnMeta } from '../types';
import { TrendingUp, Hash, Layers, PieChart } from 'lucide-react';

interface KPIGridProps {
  columns: ColumnMeta[];
  totalRows: number;
}

export const KPIGrid: React.FC<KPIGridProps> = ({ columns, totalRows }) => {
  const numericCols = columns.filter(c => c.type === 'number');
  const categoricalCols = columns.filter(c => c.type === 'string' || c.type === 'date');

  // Pick top 3 numeric columns for key metric display
  const primaryNumeric = numericCols.slice(0, 3);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* Total Records Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
          <span>Total Records</span>
          <Hash className="w-4 h-4 text-indigo-600" />
        </div>
        <p className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
          {totalRows.toLocaleString()}
        </p>
        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5 font-medium">
          <Layers className="w-3 h-3 text-indigo-600" />
          <span>{columns.length} columns detected</span>
        </p>
      </div>

      {/* Primary Numeric Summary Cards */}
      {primaryNumeric.map((col, idx) => {
        const sum = col.avg ? Math.round((col.avg * totalRows) * 10) / 10 : 0;
        const colorClasses = [
          'text-emerald-600 bg-emerald-50',
          'text-indigo-600 bg-indigo-50',
          'text-amber-600 bg-amber-50',
        ];
        const colorClass = colorClasses[idx % colorClasses.length];

        return (
          <div key={col.key} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span className="truncate max-w-[140px] font-semibold text-slate-700">{col.label}</span>
              <div className={`p-1 rounded-md ${colorClass}`}>
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
              {sum >= 1000 ? sum.toLocaleString() : sum}
            </p>
            <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between font-medium">
              <span>Avg: <strong className="text-slate-800 font-mono">{col.avg?.toLocaleString() ?? 0}</strong></span>
              <span>Range: <strong className="text-slate-700 font-mono">{col.min}~{col.max}</strong></span>
            </div>
          </div>
        );
      })}

      {/* Categorical Breakdown Card if not enough numeric cards */}
      {primaryNumeric.length < 3 && categoricalCols.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Primary Categories</span>
            <PieChart className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
            {categoricalCols[0].uniqueCount} {categoricalCols[0].label}
          </p>
          <div className="mt-2 text-[11px] text-slate-500 truncate font-medium">
            Samples: {categoricalCols[0].sampleValues.join(', ')}
          </div>
        </div>
      )}

    </div>
  );
};
