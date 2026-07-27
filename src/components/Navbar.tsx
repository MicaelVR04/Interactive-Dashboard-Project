import React from 'react';
import { User } from 'firebase/auth';
import { LayoutDashboard, FileSpreadsheet, Upload, Sparkles, LogIn, LogOut, CheckCircle2, RefreshCw } from 'lucide-react';

interface NavbarProps {
  user: User | null;
  onGoogleSignIn: () => void;
  onLogout: () => void;
  onOpenSheetsModal: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleAiDrawer: () => void;
  onRefreshData: () => void;
  activeDatasetName: string;
  activeDatasetSource: 'google_sheets' | 'csv_upload' | 'sample';
  isLoading: boolean;
  aiOpen: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onGoogleSignIn,
  onLogout,
  onOpenSheetsModal,
  onFileUpload,
  onToggleAiDrawer,
  onRefreshData,
  activeDatasetName,
  activeDatasetSource,
  isLoading,
  aiOpen
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg tracking-tight text-slate-900">
              VisuHub Pro
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="truncate max-w-[160px] sm:max-w-[240px] font-medium text-indigo-600">
                {activeDatasetName}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                {activeDatasetSource === 'google_sheets' && (
                  <>
                    <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                    Google Sheets
                  </>
                )}
                {activeDatasetSource === 'csv_upload' && (
                  <>
                    <Upload className="w-3 h-3 text-cyan-600" />
                    CSV File
                  </>
                )}
                {activeDatasetSource === 'sample' && (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-amber-600" />
                    Sample Dataset
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Middle & Right Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Refresh button if google sheets */}
          {activeDatasetSource === 'google_sheets' && (
            <button
              onClick={onRefreshData}
              disabled={isLoading}
              title="Refresh Google Sheet Data"
              className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            </button>
          )}

          {/* Connect Google Sheets Button */}
          <button
            onClick={onOpenSheetsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition border border-emerald-600"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Google Sheets</span>
          </button>

          {/* Upload CSV hidden input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileUpload}
            accept=".csv"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs transition"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Upload CSV</span>
          </button>

          {/* Gemini AI Insights Button */}
          <button
            onClick={onToggleAiDrawer}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition border ${
              aiOpen
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
            }`}
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="hidden md:inline">AI Insights</span>
          </button>

          {/* Google Auth Sign In / User Profile */}
          <div className="pl-2 border-l border-slate-200">
            {user ? (
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full border border-slate-300" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-semibold flex items-center justify-center text-xs">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <button
                  onClick={onLogout}
                  title="Sign Out"
                  className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onGoogleSignIn}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 shadow-2xs transition"
              >
                <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                <span>Sign In</span>
              </button>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
