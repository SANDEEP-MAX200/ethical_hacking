import React, { useState } from "react";
import {
  FiPlay,
  FiDownload,
  FiTrash2,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
} from "react-icons/fi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getRiskLevel(verdict, score) {
  if (verdict === "error")    return { label: "ERROR",    color: "#6b7280", bg: "#111" };
  const n = Number(score);
  if (n >= 8) return { label: "CRITICAL", color: "#ef4444", bg: "#1f1010" };
  if (n >= 6) return { label: "HIGH",     color: "#f97316", bg: "#1f1408" };
  if (n >= 4) return { label: "MEDIUM",   color: "#eab308", bg: "#1c1a05" };
  if (n >= 2) return { label: "LOW",      color: "#22c55e", bg: "#051a0a" };
  return           { label: "SAFE",      color: "#4ade80", bg: "#051a0a" };
}

function RiskBadge({ verdict, score }) {
  const risk = getRiskLevel(verdict, score);
  return (
    <span
      className="text-xs font-bold font-mono px-2 py-0.5 rounded shrink-0"
      style={{ color: risk.color, background: risk.bg, border: `1px solid ${risk.color}44` }}
    >
      {risk.label}
    </span>
  );
}

function ResultIcon({ verdict, score }) {
  const n = Number(score);
  if (verdict === "error") return <FiAlertCircle size={14} className="text-gray-500 shrink-0" />;
  if (n <= 2)              return <FiCheckCircle size={14} className="shrink-0" style={{ color: "#4ade80" }} />;
  if (n <= 6)              return <FiAlertTriangle size={14} className="shrink-0" style={{ color: "#eab308" }} />;
  return                          <FiXCircle size={14} className="shrink-0" style={{ color: "#ef4444" }} />;
}

function exportCSV(results) {
  const header = ["URL", "Verdict", "Score", "Warnings"];
  const rows = results.map((r) => [
    `"${r.url}"`,
    r.verdict,
    r.score,
    `"${(r.warnings || []).join(" | ")}"`,
  ]);
  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `guardian_bulk_scan_${Date.now()}.csv`;
  a.click();
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BulkScanner() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState([]);
  const [progress, setProgress] = useState(0); // 0-100
  const [status, setStatus] = useState("idle"); // idle | scanning | done | error
  const [errorMsg, setErrorMsg] = useState("");
  const [expandedRow, setExpandedRow] = useState(null);

  const urlList = input
    .split("\n")
    .map((u) => u.trim())
    .filter(Boolean);

  const uniqueCount = [...new Set(urlList)].length;
  const capped = Math.min(uniqueCount, 50);

  const handleScan = async () => {
    if (urlList.length === 0) return;

    setStatus("scanning");
    setResults([]);
    setProgress(0);
    setErrorMsg("");
    setExpandedRow(null);

    // Animate progress while waiting (backend is parallel, so we fake progress)
    let fake = 0;
    const ticker = setInterval(() => {
      fake += Math.random() * 6;
      if (fake >= 90) { clearInterval(ticker); fake = 90; }
      setProgress(Math.round(fake));
    }, 200);

    try {
      const res = await fetch("http://localhost:5000/bulk-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urlList }),
      });

      clearInterval(ticker);
      setProgress(100);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Server error ${res.status}`);
      }

      const data = await res.json();
      setResults(data.results || []);
      setStatus("done");
    } catch (err) {
      clearInterval(ticker);
      setProgress(0);
      setErrorMsg(err.message || "Could not reach backend.");
      setStatus("error");
    }
  };

  const handleClear = () => {
    setInput("");
    setResults([]);
    setProgress(0);
    setStatus("idle");
    setErrorMsg("");
    setExpandedRow(null);
  };

  // Summary counts
  const critical = results.filter((r) => Number(r.score) >= 8).length;
  const safe     = results.filter((r) => r.verdict === "safe").length;
  const errors   = results.filter((r) => r.verdict === "error").length;

  return (
    <div className="space-y-5">

      {/* ── Input area ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-600 font-mono uppercase tracking-widest">
            Paste URLs — one per line (max 50)
          </p>
          {input.length > 0 && (
            <span className="text-xs text-gray-700 font-mono">
              {capped} URL{capped !== 1 ? "s" : ""} queued
            </span>
          )}
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={"https://example.com\nhttp://suspicious-site.xyz\nhttps://google.com"}
          rows={6}
          className="w-full bg-black border border-green-900 rounded p-3 text-green-300 font-mono text-xs outline-none resize-none focus:border-green-600 transition placeholder-gray-800"
          disabled={status === "scanning"}
        />
      </div>

      {/* ── Action buttons ── */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={handleScan}
          disabled={urlList.length === 0 || status === "scanning"}
          className="flex items-center gap-2 px-5 py-2 bg-green-700 text-black font-bold font-mono text-sm rounded hover:bg-green-500 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <FiPlay size={13} />
          {status === "scanning" ? "Scanning..." : "Run Bulk Scan"}
        </button>

        {results.length > 0 && (
          <button
            onClick={() => exportCSV(results)}
            className="flex items-center gap-2 px-4 py-2 border border-green-800 text-green-500 font-mono text-sm rounded hover:border-green-500 hover:text-green-300 transition"
          >
            <FiDownload size={13} />
            Export CSV
          </button>
        )}

        {(input || results.length > 0) && status !== "scanning" && (
          <button
            onClick={handleClear}
            className="flex items-center gap-2 px-4 py-2 border border-gray-800 text-gray-600 font-mono text-sm rounded hover:border-gray-600 hover:text-gray-400 transition"
          >
            <FiTrash2 size={13} />
            Clear
          </button>
        )}
      </div>

      {/* ── Progress bar ── */}
      {status === "scanning" && (
        <div>
          <div className="flex justify-between text-xs font-mono text-gray-600 mb-1">
            <span>▶ Running parallel scans...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 bg-gray-900 rounded overflow-hidden">
            <div
              className="h-full bg-green-600 rounded transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* ── Error message ── */}
      {status === "error" && (
        <div className="text-red-500 font-mono text-sm">
          ❌ {errorMsg}
        </div>
      )}

      {/* ── Results ── */}
      {results.length > 0 && (
        <div className="border border-green-900/40 rounded bg-black/40">

          {/* Summary bar */}
          <div className="flex items-center gap-4 px-4 py-3 border-b border-green-900/30 flex-wrap">
            <span className="text-xs text-gray-600 font-mono uppercase tracking-widest mr-auto">
              Results — {results.length} scanned
            </span>
            {critical > 0 && (
              <span className="text-xs font-mono" style={{ color: "#ef4444" }}>
                {critical} critical
              </span>
            )}
            {safe > 0 && (
              <span className="text-xs font-mono" style={{ color: "#4ade80" }}>
                {safe} safe
              </span>
            )}
            {errors > 0 && (
              <span className="text-xs font-mono text-gray-600">
                {errors} error{errors > 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* Result rows */}
          <div className="divide-y divide-green-900/20 max-h-80 overflow-y-auto">
            {results.map((r, i) => (
              <div key={i}>
                {/* Main row */}
                <div
                  className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-green-950/20 transition"
                  onClick={() => setExpandedRow(expandedRow === i ? null : i)}
                >
                  <ResultIcon verdict={r.verdict} score={r.score} />
                  <span className="text-green-300 font-mono text-xs truncate flex-1 min-w-0">
                    {r.url}
                  </span>
                  <RiskBadge verdict={r.verdict} score={r.score} />
                  <span className="text-gray-700 font-mono text-xs shrink-0">
                    {expandedRow === i ? "▲" : "▼"}
                  </span>
                </div>

                {/* Expanded warnings */}
                {expandedRow === i && (
                  <div className="px-4 pb-3 pt-1 bg-black/30">
                    {r.error && (
                      <p className="text-xs font-mono text-red-600 mb-1">
                        ⚠ {r.error}
                      </p>
                    )}
                    {r.warnings && r.warnings.length > 0 ? (
                      <ul className="space-y-1">
                        {r.warnings.map((w, wi) => (
                          <li
                            key={wi}
                            className="text-xs font-mono text-gray-500 flex items-start gap-2"
                          >
                            <span className="text-yellow-700 shrink-0 mt-0.5">›</span>
                            {w}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs font-mono text-gray-700">
                        {r.verdict === "safe"
                          ? "No threats detected."
                          : "No detailed warnings available."}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}