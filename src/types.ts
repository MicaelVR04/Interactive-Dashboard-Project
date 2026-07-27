export type ColumnType = 'number' | 'string' | 'date' | 'boolean';

export interface ColumnMeta {
  key: string;
  label: string;
  type: ColumnType;
  sampleValues: any[];
  min?: number;
  max?: number;
  avg?: number;
  uniqueCount: number;
}

export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'radar' | 'combi';

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';

export interface ChartConfig {
  id: string;
  title: string;
  type: ChartType;
  xAxisKey: string;
  yAxisKeys: string[];
  aggregation: AggregationType;
  colorScheme: string;
  stacked?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
}

export interface Dataset {
  id: string;
  name: string;
  source: 'google_sheets' | 'csv_upload' | 'sample';
  spreadsheetId?: string;
  sheetName?: string;
  columns: ColumnMeta[];
  rawRows: Record<string, any>[];
  totalCount: number;
  updatedAt: string;
}

export interface AiInsightResponse {
  summary?: string;
  insights?: string[];
  recommendedCharts?: Array<{
    type: ChartType;
    xAxisKey: string;
    yAxisKeys: string[];
    title: string;
    reason: string;
  }>;
}
