import React, { useState, useEffect, useRef } from "react";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiTrash2,
  FiClock,
  FiBarChart2,
  FiShield,
  FiList,
} from "react-icons/fi";
import BulkScanner from "./BulkScanner";

// ─── localStorage helpers ────────────────────────────────────────────────────
const STORAGE_KEY = "guardian_scan_history";

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

// ─── Risk helpers ─────────────────────────────────────────────────────────────
function getRiskLevel(score) {
  const n = Number(score);
  if (n >= 8) return { label: "CRITICAL", color: "#ef4444", bg: "#1f1010" };
  if (n >= 6) return { label: "HIGH",     color: "#f97316", bg: "#1f1408" };
  if (n >= 4) return { label: "MEDIUM",   color: "#eab308", bg: "#1c1a05" };
  if (n >= 2) return { label: "LOW",      color: "#22c55e", bg: "#051a0a" };
  return           { label: "SAFE",      color: "#4ade80", bg: "#051a0a" };
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ value, label, color }) {
  return (
    <div className="flex-1 border border-green-900 rounded p-3 bg-black/40 text-center min-w-[80px]">
      <p className="text-2xl font-bold font-mono" style={{ color }}>{value}</p>
      <p className="text-xs text-gray-500 mt-1 font-mono">{label}</p>
    </div>
  );
}

function MiniBar({ label, count, max, color }) {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs font-mono text-gray-400 mb-1">
        <span>{label}</span>
        <span>{count} ({pct}%)</span>
      </div>
      <div className="h-1.5 bg-gray-900 rounded overflow-hidden">
        <div
          className="h-full rounded transition-all duration-500"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

function HistoryRow({ entry, onDelete }) {
  const risk = getRiskLevel(entry.score);
  return (
    <div className="flex items-center gap-3 py-2 border-b border-green-900/20 group">
      <span
        className="text-xs font-bold font-mono px-2 py-0.5 rounded shrink-0"
        style={{ color: risk.color, background: risk.bg, border: `1px solid ${risk.color}33` }}
      >
        {risk.label}
      </span>
      <span className="text-green-300 font-mono text-xs truncate flex-1 min-w-0">
        {entry.url}
      </span>
      <span className="text-gray-700 text-xs font-mono shrink-0 hidden sm:block">
        {formatTime(entry.timestamp)}
      </span>
      <button
        onClick={() => onDelete(entry.id)}
        className="text-gray-800 hover:text-red-500 transition shrink-0 opacity-0 group-hover:opacity-100"
        title="Remove entry"
      >
        <FiTrash2 size={13} />
      </button>
    </div>
  );
}

function Dashboard({ history, onClearAll, onDeleteEntry }) {
  const total = history.length;
  const critical = history.filter((h) => Number(h.score) >= 8).length;
  const safe = history.filter((h) => Number(h.score) <= 2).length;
  const threatRate = total > 0 ? Math.round((critical / total) * 100) : 0;

  const byRisk = history.reduce((acc, h) => {
    const label = getRiskLevel(h.score).label;
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});

  const bars = [
    { label: "CRITICAL", color: "#ef4444" },
    { label: "HIGH",     color: "#f97316" },
    { label: "MEDIUM",   color: "#eab308" },
    { label: "LOW",      color: "#22c55e" },
    { label: "SAFE",     color: "#4ade80" },
  ].filter((b) => byRisk[b.label]);

  if (total === 0) {
    return (
      <div className="text-center text-gray-700 font-mono text-sm py-16">
        <FiBarChart2 size={36} className="mx-auto mb-3 opacity-20" />
        <p>No scans recorded yet.</p>
        <p className="text-xs mt-1 text-gray-800">Run your first scan to populate the dashboard.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Stat cards */}
      <div className="flex gap-3 flex-wrap">
        <StatCard value={total}            label="Total Scans" color="#4ade80" />
        <StatCard value={critical}         label="Critical"    color="#ef4444" />
        <StatCard value={safe}             label="Safe"        color="#4ade80" />
        <StatCard value={`${threatRate}%`} label="Threat Rate" color="#f97316" />
      </div>

      {/* Breakdown bars */}
      <div className="border border-green-900/40 rounded p-4 bg-black/40">
        <p className="text-xs text-gray-600 font-mono uppercase tracking-widest mb-4">
          Result Breakdown
        </p>
        {bars.map((b) => (
          <MiniBar
            key={b.label}
            label={b.label}
            count={byRisk[b.label]}
            max={total}
            color={b.color}
          />
        ))}
      </div>

      {/* Scan log */}
      <div className="border border-green-900/40 rounded p-4 bg-black/40">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-gray-600 font-mono uppercase tracking-widest">
            Scan Log ({total})
          </p>
          <button
            onClick={onClearAll}
            className="flex items-center gap-1 text-xs text-red-900 hover:text-red-500 font-mono transition"
          >
            <FiTrash2 size={12} /> Clear All
          </button>
        </div>
        <div className="max-h-60 overflow-y-auto pr-1">
          {[...history].reverse().map((entry) => (
            <HistoryRow key={entry.id} entry={entry} onDelete={onDeleteEntry} />
          ))}
        </div>
      </div>

    </div>
  );
}

// ─── Main Scanner ─────────────────────────────────────────────────────────────
export default function Scanner() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [typingText, setTypingText] = useState("");
  const [activeTab, setActiveTab] = useState("scanner");
  const [history, setHistory] = useState(loadHistory);

  // Terminal typing animation on mount
  useEffect(() => {
    const text = "Initializing Guardian Scanner...";
    let i = 0;
    const iv = setInterval(() => {
      setTypingText(text.slice(0, i));
      i++;
      if (i > text.length) clearInterval(iv);
    }, 40);
    return () => clearInterval(iv);
  }, []);

  // Persist history to localStorage on every change
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // ── Scan handler ──
  const sendData = async () => {
    if (!input.trim()) return;
    setIsLoading(true);
    setScanResult(null);

    try {
      const res = await fetch("http://localhost:5000/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim() }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setScanResult({ status: "error", message: "Unauthorized. Please login." });
        return;
      }
      if (res.status === 402) {
        setScanResult({ status: "funds_error", message: data.message || "Insufficient tokens" });
        return;
      }
      if (!res.ok) {
        setScanResult({ status: "error", message: data.message || "Something went wrong" });
        return;
      }

      setScanResult({ score: data.Score, verdict: data.Verdict });

      // Save scan to history
      setHistory((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          url: input.trim(),
          score: data.Score,
          verdict: data.Verdict,
          timestamp: new Date().toISOString(),
        },
      ]);

    } catch {
      setScanResult({ status: "error", message: "Backend not reachable" });
    } finally {
      setIsLoading(false);
    }
  };

  // ── History actions ──
  const handleClearAll = () => {
    if (window.confirm("Clear all scan history? This cannot be undone.")) {
      setHistory([]);
    }
  };
  const handleDeleteEntry = (id) => setHistory((prev) => prev.filter((e) => e.id !== id));

  // ── Result panel ──
  const ResultPanel = () => {
    if (isLoading) {
      return (
        <div className="mt-6 font-mono text-green-400 animate-pulse text-sm">
          ▶ Scanning target...
        </div>
      );
    }
    if (!scanResult) return null;

    if (scanResult.status === "error" || scanResult.status === "funds_error") {
      return (
        <div className="mt-6 text-red-500 font-mono text-sm">
          ❌ {scanResult.message}
        </div>
      );
    }

    const risk = getRiskLevel(scanResult.score);
    const Icon =
      risk.label === "SAFE" || risk.label === "LOW"
        ? FiCheckCircle
        : risk.label === "MEDIUM"
        ? FiAlertTriangle
        : FiXCircle;

    return (
      <div
        className="mt-6 p-4 rounded-lg bg-black/60 font-mono border"
        style={{ borderColor: risk.color + "55" }}
      >
        <div className="flex items-center gap-4">
          <Icon size={36} style={{ color: risk.color }} />
          <div>
            <p className="text-xl font-bold" style={{ color: risk.color }}>
              {risk.label}
            </p>
            <p className="text-gray-500 text-xs mt-0.5">
              Threat Score: {scanResult.score} / 10
            </p>
          </div>
        </div>
        <p className="text-gray-700 text-xs mt-3">
          Saved to history ·{" "}
          <button
            className="text-green-700 hover:text-green-400 underline transition"
            onClick={() => setActiveTab("dashboard")}
          >
            View Dashboard →
          </button>
        </p>
      </div>
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-black text-green-400 flex flex-col items-center justify-center px-4 py-10">

      <h1 className="text-4xl font-bold font-mono mb-1 tracking-widest">
        GUARDIAN.EXE
      </h1>
      <p className="text-gray-700 text-xs font-mono mb-7 tracking-widest">
        PHISHING DETECTION SYSTEM · v2.0
      </p>

      {/* Tab bar */}
      <div className="w-full max-w-2xl flex border border-green-900 rounded-t-lg overflow-hidden">
        {[
          { id: "scanner",   icon: <FiShield size={13} />,   label: "Scanner"   },
          { id: "bulk",      icon: <FiList size={13} />,      label: "Bulk Scan" },
          { id: "dashboard", icon: <FiBarChart2 size={13} />, label: "Dashboard" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex-1 flex items-center justify-center gap-2 py-3 text-sm font-mono transition ${
              activeTab === tab.id
                ? "bg-green-950 text-green-400 border-b-2 border-green-500"
                : "bg-black text-gray-700 hover:text-gray-500"
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.id === "dashboard" && history.length > 0 && (
              <span className="absolute top-2 right-5 min-w-[16px] h-4 bg-green-800 text-green-200 text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                {history.length > 99 ? "99+" : history.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Panel */}
      <div className="w-full max-w-2xl bg-black border border-t-0 border-green-900 rounded-b-lg p-6 shadow-lg">

        {activeTab === "scanner" && (
          <>
            <div className="mb-3 text-sm text-gray-600 font-mono">
              root@guardian:~$
            </div>
            <div className="font-mono mb-4 text-green-400 text-sm min-h-[20px]">
              {typingText}
            </div>
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendData()}
                placeholder="Enter target URL..."
                className="flex-1 bg-black border border-green-800 p-3 outline-none text-green-400 font-mono text-sm rounded focus:border-green-500 transition"
              />
              <button
                onClick={sendData}
                disabled={isLoading}
                className="px-5 py-2 bg-green-600 text-black font-bold font-mono hover:bg-green-400 transition rounded disabled:opacity-50"
              >
                {isLoading ? "..." : "SCAN"}
              </button>
            </div>
            <ResultPanel />
          </>
        )}

        {activeTab === "bulk" && (
          <>
            <div className="flex items-center gap-2 mb-5 text-sm text-gray-600 font-mono">
              <FiList size={13} />
              <span>Bulk URL Scanner — up to 50 URLs</span>
            </div>
            <BulkScanner />
          </>
        )}

        {activeTab === "dashboard" && (
          <>
            <div className="flex items-center gap-2 mb-5 text-sm text-gray-600 font-mono">
              <FiClock size={13} />
              <span>Scan History & Analytics</span>
            </div>
            <Dashboard
              history={history}
              onClearAll={handleClearAll}
              onDeleteEntry={handleDeleteEntry}
            />
          </>
        )}
      </div>

      <p className="mt-5 text-gray-800 text-xs font-mono">
        ⚠ Unauthorized scanning is prohibited · History stored locally in browser
      </p>
    </div>
  );
}