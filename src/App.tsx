import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { KPIGrid } from './components/KPIGrid';
import { ChartCanvas } from './components/ChartCanvas';
import { ChartCustomizer } from './components/ChartCustomizer';
import { PivotTable } from './components/PivotTable';
import { DataTable } from './components/DataTable';
import { AiAssistant } from './components/AiAssistant';

import { Dataset, ChartConfig } from './types';
import { processRawRows, parseCSVFile, aggregateData, SAMPLE_DATASET } from './lib/dataParser';
import { initAuth, googleSignIn, logoutUser, getAccessToken } from './lib/firebase';
import { LayoutDashboard, Grid, Table, Sparkles, FileSpreadsheet, RefreshCw, AlertCircle, X } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [dataset, setDataset] = useState<Dataset>(SAMPLE_DATASET);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals & Drawers
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pivot' | 'table'>('dashboard');

  // Chart Configuration State
  const [chartConfig, setChartConfig] = useState<ChartConfig>({
    id: 'chart_1',
    title: 'Dataset Visual Analytics',
    type: 'bar',
    xAxisKey: SAMPLE_DATASET.columns[0]?.key || '',
    yAxisKeys: [SAMPLE_DATASET.columns.find(c => c.type === 'number')?.key || SAMPLE_DATASET.columns[0]?.key || ''],
    aggregation: 'sum',
    colorScheme: 'indigo',
    showGrid: true,
    showLegend: true
  });

  // Fetch data from Google Sheets API via backend proxy
  const fetchGoogleSheetData = useCallback(async (spreadsheetId: string, range = 'A1:ZZ1000', isSilentAutoFetch = false) => {
    setIsLoading(true);
    if (!isSilentAutoFetch) {
      setErrorMessage(null);
    }

    try {
      const accessToken = getAccessToken();
      const res = await fetch('/api/sheets/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spreadsheetId,
          range,
          accessToken: accessToken || undefined
        })
      });

      const responseText = await res.text();
      let json: any;
      try {
        json = JSON.parse(responseText);
      } catch {
        throw new Error(`Invalid response format from server (Status ${res.status}). Ensure backend dev server is active and spreadsheet link is valid.`);
      }

      if (!res.ok) {
        throw new Error(json.details || json.error || 'Failed to fetch spreadsheet');
      }

      if (!json.rawData || json.rawData.length === 0) {
        throw new Error('Spreadsheet returned empty rows');
      }

      const headers = json.rawData[0];
      const dataRows = json.rawData.slice(1);
      const { columns, rawRows } = processRawRows(headers, dataRows);

      const newDataset: Dataset = {
        id: `gs_${spreadsheetId}`,
        name: json.activeSheet ? `Sheet: ${json.activeSheet}` : 'Google Spreadsheet',
        source: 'google_sheets',
        spreadsheetId,
        sheetName: json.activeSheet,
        columns,
        rawRows,
        totalCount: rawRows.length,
        updatedAt: new Date().toISOString()
      };

      setDataset(newDataset);

      // Auto update chart config
      const numCol = columns.find(c => c.type === 'number');
      setChartConfig(prev => ({
        ...prev,
        title: `${newDataset.name} Analysis`,
        xAxisKey: columns[0]?.key || '',
        yAxisKeys: [numCol ? numCol.key : columns[0]?.key || '']
      }));

      setSheetsModalOpen(false);
    } catch (err: any) {
      if (!isSilentAutoFetch) {
        console.error('Error fetching Google Sheet:', err);
        setErrorMessage(err.message || 'Could not load Google Sheet.');
      } else {
        console.info('Initial Google Sheet auto-fetch info (using sample dataset until user connects):', err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Init Auth listener
  useEffect(() => {
    const unsubscribe = initAuth((authedUser) => {
      setUser(authedUser);
    });

    // Auto-attempt fetching user's specified spreadsheet ID on initial mount
    const promptSpreadsheetId = '1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0';
    fetchGoogleSheetData(promptSpreadsheetId, 'A1:ZZ1000', true);

    return () => unsubscribe();
  }, [fetchGoogleSheetData]);

  // Auth Handlers
  const handleGoogleSignIn = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        // Refresh sheet with token
        if (dataset.spreadsheetId) {
          fetchGoogleSheetData(dataset.spreadsheetId);
        }
      }
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
  };

  // CSV File upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const { columns, rawRows } = await parseCSVFile(file);
      const newDataset: Dataset = {
        id: `csv_${Date.now()}`,
        name: file.name.replace(/\.csv$/i, ''),
        source: 'csv_upload',
        columns,
        rawRows,
        totalCount: rawRows.length,
        updatedAt: new Date().toISOString()
      };

      setDataset(newDataset);

      const numCol = columns.find(c => c.type === 'number');
      setChartConfig(prev => ({
        ...prev,
        title: `${newDataset.name} Overview`,
        xAxisKey: columns[0]?.key || '',
        yAxisKeys: [numCol ? numCol.key : columns[0]?.key || '']
      }));
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse CSV file');
    } finally {
      setIsLoading(false);
    }
  };

  // Compute aggregated chart data
  const aggregatedChartData = useMemo(() => {
    return aggregateData(
      dataset.rawRows,
      chartConfig.xAxisKey,
      chartConfig.yAxisKeys,
      chartConfig.aggregation
    );
  }, [dataset.rawRows, chartConfig.xAxisKey, chartConfig.yAxisKeys, chartConfig.aggregation]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
      
      {/* Navbar */}
      <Navbar
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
        onLogout={handleLogout}
        onOpenSheetsModal={() => setSheetsModalOpen(true)}
        onFileUpload={handleFileUpload}
        onToggleAiDrawer={() => setAiDrawerOpen(!aiDrawerOpen)}
        onRefreshData={() => dataset.spreadsheetId && fetchGoogleSheetData(dataset.spreadsheetId)}
        activeDatasetName={dataset.name}
        activeDatasetSource={dataset.source}
        isLoading={isLoading}
        aiOpen={aiDrawerOpen}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Error Alert Banner */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="font-bold text-sm">Spreadsheet Connection Notice</p>
                <p className="text-rose-700/90">{errorMessage}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setSheetsModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition shadow-2xs"
              >
                Connect / Sign In
              </button>
              <button
                onClick={() => setErrorMessage(null)}
                className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-700 transition"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Executive Metrics KPIGrid */}
        <KPIGrid columns={dataset.columns} totalRows={dataset.totalCount} />

        {/* Navigation View Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-indigo-600" />
              <span>Chart Studio</span>
            </button>

            <button
              onClick={() => setActiveTab('pivot')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'pivot'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Grid className="w-4 h-4 text-indigo-600" />
              <span>Pivot Matrix</span>
            </button>

            <button
              onClick={() => setActiveTab('table')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'table'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Table className="w-4 h-4 text-indigo-600" />
              <span>Raw Data Grid</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span>Rows: <strong className="text-slate-800">{dataset.totalCount}</strong></span>
            <span>•</span>
            <span>Cols: <strong className="text-slate-800">{dataset.columns.length}</strong></span>
          </div>
        </div>

        {/* View Tab 1: Chart Dashboard Studio */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Chart Display Canvas Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm relative">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{chartConfig.title}</h2>
                  <p className="text-xs text-slate-500">
                    Grouped by <strong className="text-indigo-600">{chartConfig.xAxisKey}</strong> ({chartConfig.aggregation.toUpperCase()})
                  </p>
                </div>
                {isLoading && (
                  <div className="flex items-center gap-2 text-xs text-indigo-600">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Loading...</span>
                  </div>
                )}
              </div>

              <ChartCanvas config={chartConfig} data={aggregatedChartData} />
            </div>

            {/* Interactive Chart Customizer */}
            <ChartCustomizer
              columns={dataset.columns}
              config={chartConfig}
              onChangeConfig={(newCfg) => setChartConfig(newCfg)}
            />

          </div>
        )}

        {/* View Tab 2: Pivot Matrix */}
        {activeTab === 'pivot' && (
          <PivotTable columns={dataset.columns} data={dataset.rawRows} />
        )}

        {/* View Tab 3: Raw Data Grid */}
        {activeTab === 'table' && (
          <DataTable columns={dataset.columns} data={dataset.rawRows} datasetName={dataset.name} />
        )}

      </main>

      {/* Google Sheets Connector Modal */}
      <GoogleSheetsModal
        isOpen={sheetsModalOpen}
        onClose={() => setSheetsModalOpen(false)}
        onLoadSheet={(id, range) => fetchGoogleSheetData(id, range)}
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
        currentSpreadsheetId={dataset.spreadsheetId || '1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0'}
        isLoading={isLoading}
        errorMessage={errorMessage}
      />

      {/* AI Assistant Drawer */}
      <AiAssistant
        isOpen={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        columns={dataset.columns}
        dataSample={dataset.rawRows}
        datasetName={dataset.name}
      />

    </div>
  );
}
