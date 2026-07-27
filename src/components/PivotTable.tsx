import React, { useState } from 'react';
import { ColumnMeta, AggregationType } from '../types';
import { Grid, Layers } from 'lucide-react';

interface PivotTableProps {
  columns: ColumnMeta[];
  data: Record<string, any>[];
}

export const PivotTable: React.FC<PivotTableProps> = ({ columns, data }) => {
  const [rowField, setRowField] = useState<string>(columns[0]?.key || '');
  const [colField, setColField] = useState<string>(columns[1]?.key || '');
  const [valueField, setValueField] = useState<string>(
    columns.find(c => c.type === 'number')?.key || columns[0]?.key || ''
  );
  const [aggType, setAggType] = useState<AggregationType>('sum');

  if (!data || data.length === 0) return null;

  // Build matrix
  const rowKeys: string[] = (Array.from(new Set(data.map(d => String(d[rowField] ?? '(Blank)')))) as string[]).sort();
  const colKeys: string[] = (Array.from(new Set(data.map(d => String(d[colField] ?? '(Blank)')))) as string[]).sort();

  const matrix: Record<string, Record<string, number[]>> = {};

  data.forEach(d => {
    const r = String(d[rowField] ?? '(Blank)');
    const c = String(d[colField] ?? '(Blank)');
    const val = Number(d[valueField]);

    if (!matrix[r]) matrix[r] = {};
    if (!matrix[r][c]) matrix[r][c] = [];

    if (!isNaN(val)) {
      matrix[r][c].push(val);
    }
  });

  const computeCell = (arr: number[] | undefined): number => {
    if (!arr || arr.length === 0) return 0;
    switch (aggType) {
      case 'sum':
        return Math.round(arr.reduce((a, b) => a + b, 0) * 10) / 10;
      case 'avg':
        return Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;
      case 'count':
        return arr.length;
      case 'min':
        return Math.min(...arr);
      case 'max':
        return Math.max(...arr);
      default:
        return Math.round(arr.reduce((a, b) => a + b, 0) * 10) / 10;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4 text-slate-800">
      
      {/* Header & Controls */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Grid className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Interactive Pivot Matrix</h3>
        </div>
        <span className="text-xs text-slate-500">Cross-tabulate data dimensions</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">Rows (Y-Axis)</label>
          <select
            value={rowField}
            onChange={(e) => setRowField(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">Columns (X-Axis)</label>
          <select
            value={colField}
            onChange={(e) => setColField(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">Values Field</label>
          <select
            value={valueField}
            onChange={(e) => setValueField(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">Aggregation</label>
          <select
            value={aggType}
            onChange={(e) => setAggType(e.target.value as AggregationType)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-600"
          >
            <option value="sum">Sum</option>
            <option value="avg">Average</option>
            <option value="count">Count</option>
            <option value="min">Min</option>
            <option value="max">Max</option>
          </select>
        </div>
      </div>

      {/* Pivot Grid Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-80">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-10 text-slate-600 font-bold uppercase border-b border-slate-200">
            <tr>
              <th className="p-2.5 border-r border-slate-200 bg-slate-50 text-slate-700">
                {rowField} \ {colField}
              </th>
              {colKeys.map(ck => (
                <th key={ck} className="p-2.5 text-right border-r border-slate-200 min-w-[90px]">
                  {ck}
                </th>
              ))}
              <th className="p-2.5 text-right bg-indigo-50 text-indigo-700 font-bold">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
            {rowKeys.map(rk => {
              const rowValues = colKeys.map(ck => matrix[rk]?.[ck] || []);
              const allRowVals = rowValues.flat();
              const rowTotal = computeCell(allRowVals);

              return (
                <tr key={rk} className="hover:bg-slate-50 transition">
                  <td className="p-2.5 font-semibold font-sans text-slate-900 border-r border-slate-200 bg-slate-50/50">
                    {rk}
                  </td>
                  {colKeys.map((ck, i) => {
                    const cellVal = computeCell(rowValues[i]);
                    return (
                      <td key={ck} className="p-2.5 text-right border-r border-slate-200/80">
                        {cellVal !== 0 ? cellVal.toLocaleString() : '-'}
                      </td>
                    );
                  })}
                  <td className="p-2.5 text-right font-bold text-indigo-600 bg-indigo-50/50">
                    {rowTotal.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
};
