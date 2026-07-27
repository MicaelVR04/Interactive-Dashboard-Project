import { ColumnMeta, ColumnType, Dataset, AggregationType } from '../types';
import Papa from 'papaparse';

export function detectColumnType(values: any[]): ColumnType {
  const nonNulls = values.filter(v => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonNulls.length === 0) return 'string';

  let numCount = 0;
  let dateCount = 0;
  let boolCount = 0;

  for (const val of nonNulls.slice(0, 50)) {
    const str = String(val).trim();
    if (!isNaN(Number(str)) && str !== '') {
      numCount++;
    } else if (['true', 'false', 'yes', 'no'].includes(str.toLowerCase())) {
      boolCount++;
    } else if (!isNaN(Date.parse(str)) && str.length >= 6 && /\d/.test(str)) {
      dateCount++;
    }
  }

  const sampleSize = Math.min(nonNulls.length, 50);
  if (numCount / sampleSize > 0.7) return 'number';
  if (boolCount / sampleSize > 0.7) return 'boolean';
  if (dateCount / sampleSize > 0.7) return 'date';
  return 'string';
}

export function processRawRows(headerRow: string[], dataRows: any[][]): { columns: ColumnMeta[]; rawRows: Record<string, any>[] } {
  // Clean header keys
  const headers = headerRow.map((h, i) => (h && String(h).trim() !== '' ? String(h).trim() : `Column_${i + 1}`));

  const rawRows: Record<string, any>[] = [];

  dataRows.forEach(row => {
    if (!row || row.length === 0) return;
    const obj: Record<string, any> = {};
    let hasValue = false;

    headers.forEach((h, colIdx) => {
      let val = row[colIdx];
      if (val !== undefined && val !== null) {
        const strVal = String(val).trim();
        if (strVal !== '') {
          hasValue = true;
          // Attempt numeric conversion if possible
          if (!isNaN(Number(strVal))) {
            obj[h] = Number(strVal);
          } else {
            obj[h] = strVal;
          }
        } else {
          obj[h] = null;
        }
      } else {
        obj[h] = null;
      }
    });

    if (hasValue) {
      rawRows.push(obj);
    }
  });

  // Calculate column metadata
  const columns: ColumnMeta[] = headers.map(h => {
    const allValues = rawRows.map(r => r[h]).filter(v => v !== null && v !== undefined);
    const type = detectColumnType(allValues);

    const uniqueSet = new Set(allValues);
    const meta: ColumnMeta = {
      key: h,
      label: h,
      type,
      sampleValues: Array.from(uniqueSet).slice(0, 5),
      uniqueCount: uniqueSet.size
    };

    if (type === 'number') {
      const numVals = allValues.map(v => Number(v)).filter(v => !isNaN(v));
      if (numVals.length > 0) {
        meta.min = Math.min(...numVals);
        meta.max = Math.max(...numVals);
        const sum = numVals.reduce((acc, curr) => acc + curr, 0);
        meta.avg = Math.round((sum / numVals.length) * 100) / 100;
      }
    }

    return meta;
  });

  return { columns, rawRows };
}

export function parseCSVFile(file: File): Promise<{ columns: ColumnMeta[]; rawRows: Record<string, any>[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          reject(new Error("CSV file is empty"));
          return;
        }
        const data = results.data as string[][];
        const headers = data[0];
        const rows = data.slice(1);
        const parsed = processRawRows(headers, rows);
        resolve(parsed);
      },
      error: (err) => reject(err)
    });
  });
}

export function aggregateData(
  rows: Record<string, any>[],
  xAxisKey: string,
  yAxisKeys: string[],
  aggregation: AggregationType
): Record<string, any>[] {
  if (!xAxisKey || rows.length === 0) return [];

  const groups: Record<string, Record<string, number[]>> = {};

  rows.forEach(r => {
    const rawX = r[xAxisKey];
    const xVal = rawX !== null && rawX !== undefined ? String(rawX) : '(Blank)';

    if (!groups[xVal]) {
      groups[xVal] = {};
      yAxisKeys.forEach(yk => (groups[xVal][yk] = []));
    }

    yAxisKeys.forEach(yk => {
      const v = Number(r[yk]);
      if (!isNaN(v)) {
        groups[xVal][yk].push(v);
      }
    });
  });

  const result: Record<string, any>[] = [];

  Object.entries(groups).forEach(([xLabel, yMap]) => {
    const item: Record<string, any> = { [xAxisKey]: xLabel };

    yAxisKeys.forEach(yk => {
      const arr = yMap[yk] || [];
      if (arr.length === 0) {
        item[yk] = 0;
        return;
      }

      switch (aggregation) {
        case 'sum':
          item[yk] = Math.round(arr.reduce((a, b) => a + b, 0) * 100) / 100;
          break;
        case 'avg':
          item[yk] = Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100;
          break;
        case 'count':
          item[yk] = arr.length;
          break;
        case 'min':
          item[yk] = Math.min(...arr);
          break;
        case 'max':
          item[yk] = Math.max(...arr);
          break;
        default:
          item[yk] = Math.round(arr.reduce((a, b) => a + b, 0) * 100) / 100;
      }
    });

    result.push(item);
  });

  return result;
}

export const SAMPLE_DATASET: Dataset = (() => {
  const headers = ['Month', 'Region', 'Product', 'Sales', 'Units', 'Profit', 'SatisfactionRating'];
  const rows = [
    ['Jan', 'North', 'Pro Tablet', 12500, 250, 4200, 4.8],
    ['Jan', 'South', 'Pro Tablet', 9800, 196, 3100, 4.5],
    ['Jan', 'East', 'Pro Tablet', 15400, 308, 5600, 4.9],
    ['Jan', 'West', 'Pro Tablet', 11200, 224, 3900, 4.6],
    ['Feb', 'North', 'Pro Tablet', 13800, 276, 4700, 4.7],
    ['Feb', 'South', 'Pro Tablet', 10500, 210, 3400, 4.4],
    ['Feb', 'East', 'Pro Tablet', 16900, 338, 6200, 4.9],
    ['Feb', 'West', 'Pro Tablet', 12100, 242, 4300, 4.7],
    ['Mar', 'North', 'Ultra Laptop', 28500, 190, 9500, 4.9],
    ['Mar', 'South', 'Ultra Laptop', 21400, 142, 6800, 4.6],
    ['Mar', 'East', 'Ultra Laptop', 34200, 228, 11800, 5.0],
    ['Mar', 'West', 'Ultra Laptop', 25600, 170, 8400, 4.8],
    ['Apr', 'North', 'Smart Watch', 8900, 445, 2900, 4.3],
    ['Apr', 'South', 'Smart Watch', 7600, 380, 2400, 4.2],
    ['Apr', 'East', 'Smart Watch', 11200, 560, 3900, 4.6],
    ['Apr', 'West', 'Smart Watch', 9400, 470, 3100, 4.4],
    ['May', 'North', 'Wireless Buds', 6700, 670, 2800, 4.5],
    ['May', 'South', 'Wireless Buds', 5900, 590, 2300, 4.3],
    ['May', 'East', 'Wireless Buds', 8300, 830, 3600, 4.7],
    ['May', 'West', 'Wireless Buds', 7100, 710, 3000, 4.6],
    ['Jun', 'North', 'Ultra Laptop', 31200, 208, 10600, 4.9],
    ['Jun', 'South', 'Ultra Laptop', 23800, 158, 7700, 4.7],
    ['Jun', 'East', 'Ultra Laptop', 38900, 259, 13400, 5.0],
    ['Jun', 'West', 'Ultra Laptop', 29100, 194, 9800, 4.8]
  ];

  const { columns, rawRows } = processRawRows(headers, rows);

  return {
    id: 'sample_sales',
    name: 'Q1-Q2 Tech Retail Sales',
    source: 'sample',
    columns,
    rawRows,
    totalCount: rawRows.length,
    updatedAt: new Date().toISOString()
  };
})();
