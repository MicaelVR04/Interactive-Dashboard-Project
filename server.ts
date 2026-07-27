import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import Papa from "papaparse";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Initialize Gemini Client lazily
let aiClient: GoogleGenAI | null = null;
function getAIClient() {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiClient;
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Helper: Clean full spreadsheet URLs into plain ID
function cleanSpreadsheetId(idOrUrl: string): string {
  const trimmed = String(idOrUrl || "").trim();
  if (trimmed.includes("/d/")) {
    const match = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) return match[1];
  }
  return trimmed.split("?")[0].split("#")[0].split("/")[0];
}

// Helper: Attempt to fetch public sheet via multiple CSV export formats
async function fetchPublicSheetCsv(spreadsheetId: string): Promise<string[][] | null> {
  const cleanId = cleanSpreadsheetId(spreadsheetId);
  if (!cleanId) return null;

  const exportUrls = [
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/gviz/tq?tqx=out:csv`,
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/export?format=csv`,
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/pub?output=csv`
  ];

  for (const csvUrl of exportUrls) {
    try {
      const response = await fetch(csvUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });
      if (!response.ok) continue;

      const text = await response.text();
      const trimmed = text.trim();
      if (
        trimmed.startsWith("<!DOCTYPE") ||
        trimmed.startsWith("<html") ||
        trimmed.includes("google-site-verification") ||
        trimmed.includes("accounts.google.com")
      ) {
        continue; // Private sheet or HTML login redirect
      }

      const parsed = Papa.parse(trimmed, { skipEmptyLines: true });
      if (parsed.data && parsed.data.length > 0) {
        return parsed.data as string[][];
      }
    } catch (err) {
      console.warn(`Public CSV probe attempt for ${csvUrl}:`, err);
    }
  }

  return null;
}

// Proxy endpoint for Google Sheets API
app.post("/api/sheets/fetch", async (req, res) => {
  try {
    const { spreadsheetId: rawSpreadsheetId, range = "A1:ZZ2000", accessToken } = req.body;

    if (!rawSpreadsheetId) {
      res.status(400).json({ error: "Missing spreadsheetId parameter" });
      return;
    }

    const spreadsheetId = cleanSpreadsheetId(rawSpreadsheetId);

    // 1. Try Google Sheets v4 API if accessToken is provided
    if (accessToken) {
      const headers = { Authorization: `Bearer ${accessToken}` };
      const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties`;
      const metaRes = await fetch(metaUrl, { headers });

      if (metaRes.ok) {
        const metaData = await metaRes.json();
        const sheetsList = (metaData.sheets || []).map((s: any) => s.properties?.title).filter(Boolean);
        const targetRange = sheetsList.length > 0 && !range.includes("!") ? `'${sheetsList[0]}'!${range}` : range;
        const valuesUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(targetRange)}`;
        const valuesRes = await fetch(valuesUrl, { headers });

        if (valuesRes.ok) {
          const valuesData = await valuesRes.json();
          const rows: string[][] = valuesData.values || [];
          res.json({
            spreadsheetId,
            sheets: sheetsList,
            activeSheet: sheetsList[0] || "Sheet1",
            rowsCount: rows.length,
            rawData: rows
          });
          return;
        }
      }
    }

    // 2. Fallback: Try fetching as public CSV export
    const csvRows = await fetchPublicSheetCsv(spreadsheetId);
    if (csvRows && csvRows.length > 0) {
      res.json({
        spreadsheetId,
        sheets: ["PublicSheet"],
        activeSheet: "PublicSheet",
        rowsCount: csvRows.length,
        rawData: csvRows
      });
      return;
    }

    // 3. If neither method worked, return clear JSON error
    res.status(401).json({
      error: "Could not access Google Sheet. If this sheet is private, please click 'Sign In' with Google in the top bar. If public, ensure sharing is set to 'Anyone with the link'."
    });
  } catch (error: any) {
    console.error("Error fetching sheets data:", error);
    res.status(500).json({ error: error.message || "Failed to fetch spreadsheet data" });
  }
});

// AI Insights and Natural Language Query endpoint
app.post("/api/ai/analyze", async (req, res) => {
  try {
    const { dataSample, columns, question, chartContext } = req.body;

    const ai = getAIClient();
    if (!ai) {
      res.status(503).json({ error: "Gemini API key is not configured in server environment." });
      return;
    }

    const prompt = question 
      ? `You are an expert Data Analyst and Visualization Advisor.
Analyzed Dataset Columns: ${JSON.stringify(columns)}
Data Sample (first 10 rows): ${JSON.stringify(dataSample?.slice(0, 10))}

User Question: "${question}"

Provide a concise, highly actionable answer based on the data. Include key statistics, trends, anomalies, or answers to the user's specific question. Respond in clean Markdown format with bold highlights and bullet points.`
      : `You are an expert Data Analyst and Executive BI Specialist.
Dataset Columns: ${JSON.stringify(columns)}
Data Sample (first 15 rows): ${JSON.stringify(dataSample?.slice(0, 15))}

Analyze this dataset and generate key insights:
1. **Executive Summary**: A 2-sentence high-level takeaway.
2. **Key Metrics & Anomalies**: 3 bullet points highlighting noticeable patterns, top categories, or numerical averages.
3. **Recommended Visualizations**: Suggest 3 specific chart types (e.g. Bar, Line, Pie, Scatter, Radar) and explain why they fit these specific numeric or categorical columns.

Format response cleanly in Markdown without fluff.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    res.json({ text: response.text || "No insights generated." });
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI insights." });
  }
});

// Setup Vite or Static File Server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
