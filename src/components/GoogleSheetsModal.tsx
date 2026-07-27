import React, { useState } from 'react';
import { X, FileSpreadsheet, ExternalLink, KeyRound, AlertCircle, CheckCircle } from 'lucide-react';
import { User } from 'firebase/auth';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadSheet: (spreadsheetId: string, range?: string) => Promise<void>;
  user: User | null;
  onGoogleSignIn: () => void;
  currentSpreadsheetId: string;
  isLoading: boolean;
  errorMessage: string | null;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  onLoadSheet,
  user,
  onGoogleSignIn,
  currentSpreadsheetId,
  isLoading,
  errorMessage
}) => {
  const [sheetInput, setSheetInput] = useState(
    currentSpreadsheetId || '1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0'
  );
  const [rangeInput, setRangeInput] = useState('A1:ZZ1000');

  if (!isOpen) return null;

  const extractSpreadsheetId = (input: string): string => {
    const trimmed = input.trim();
    if (trimmed.includes('/d/')) {
      const match = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match && match[1]) return match[1];
    }
    return trimmed;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(sheetInput);
    if (!id) return;
    await onLoadSheet(id, rangeInput);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl text-slate-800 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">Connect Google Sheet</h3>
              <p className="text-xs text-slate-500">Import real-time data directly from Google Sheets</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth status banner */}
        <div className="my-4 p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-600" />
            <span>
              {user ? (
                <span className="text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 inline" /> Connected as {user.email}
                </span>
              ) : (
                <span className="text-slate-600">Sign in with Google to access private spreadsheets</span>
              )}
            </span>
          </div>
          {!user && (
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-semibold hover:bg-slate-800 text-[11px] transition"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Error notification */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Failed to fetch sheet</p>
              <p className="text-[11px] text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Google Sheet URL or Spreadsheet ID
            </label>
            <input
              type="text"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/1Xln.../edit"
              required
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-indigo-600 font-mono text-xs"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Example provided sheet: <span className="text-indigo-600 font-mono">1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0</span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cell Range (Optional)
            </label>
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              placeholder="A1:ZZ1000"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-indigo-600 font-mono text-xs"
            />
          </div>

          {/* Preset Buttons */}
          <div className="pt-2">
            <p className="text-[11px] font-semibold text-slate-500 mb-1.5">User Provided Spreadsheet:</p>
            <button
              type="button"
              onClick={() => {
                setSheetInput('1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0');
              }}
              className="w-full text-left p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs transition flex items-center justify-between"
            >
              <div className="truncate">
                <span className="font-medium text-slate-800">User Prompt Spreadsheet</span>
                <p className="text-[10px] text-slate-500 font-mono truncate">1XlnZW0Kt_w4cs5SmL2wULCB-VnPY_FhatWJFIToQyv0</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
            </button>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !sheetInput.trim()}
              className="px-5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs transition disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Loading Data...</span>
                </>
              ) : (
                <span>Load Dataset</span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
