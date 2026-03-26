import React, { useState, useEffect } from "react";
import {
  FiSearch,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
} from "react-icons/fi";

export default function Scanner() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [typingText, setTypingText] = useState("");

  // Fake terminal typing animation
  useEffect(() => {
    const text = "Initializing Guardian Scanner...";
    let i = 0;

    const interval = setInterval(() => {
      setTypingText(text.slice(0, i));
      i++;
      if (i > text.length) clearInterval(interval);
    }, 40);

    return () => clearInterval(interval);
  }, []);

  const getResultByScore = (score) => {
    const numScore = Number(score);

    if (numScore <= 4) {
      return {
        icon: <FiCheckCircle className="text-green-400" size={40} />,
        text: "SAFE",
        color: "text-green-400",
      };
    } else if (numScore <= 7) {
      return {
        icon: <FiAlertTriangle className="text-yellow-400" size={40} />,
        text: "SUSPICIOUS",
        color: "text-yellow-400",
      };
    } else {
      return {
        icon: <FiXCircle className="text-red-500" size={40} />,
        text: "DANGEROUS",
        color: "text-red-500",
      };
    }
  };

const sendData = async () => {
  if (!input) return;

  setIsLoading(true);
  setScanResult(null);

  try {
    const res = await fetch("http://localhost:5000/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: input }),
      
    });

    const data = await res.json();

    if (res.status === 401) {
      setScanResult({
        status: "error",
        message: "Unauthorized. Please login.",
      });
      return;
    }

    if (res.status === 402) {
      setScanResult({
        status: "funds_error",
        message: data.message || "Insufficient tokens",
      });
      return;
    }

    if (!res.ok) {
      setScanResult({
        status: "error",
        message: data.message || "Something went wrong",
      });
      return;
    }

    setScanResult({
      type: data.type,
      score: data.Score,
      message: data.message,
    });

  } catch (e) {
    setScanResult({
      status: "error",
      message: "Backend not reachable",
    });
  } finally {
    setIsLoading(false);
  }
};

  const ResultPanel = () => {
    if (isLoading) {
      return (
        <div className="mt-6 font-mono text-green-400 animate-pulse">
          ▶ Scanning target...
        </div>
      );
    }

    if (!scanResult) return null;

    if (scanResult.status === "error") {
      return (
        <div className="mt-6 text-red-500 font-mono">
          ❌ {scanResult.message}
        </div>
      );
    }

    const result = getResultByScore(scanResult.score);

    return (
      <div className="mt-6 p-4 border border-green-500 rounded-lg bg-black/60 font-mono">
        <div className="flex items-center gap-4">
          {result.icon}
          <div>
            <p className={`text-xl ${result.color}`}>
              {result.text}
            </p>
            <p className="text-gray-400 text-sm">
              Score: {scanResult.score}/10
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-green-400 flex flex-col items-center justify-center px-4">

      {/* Title */}
      <h1 className="text-4xl font-bold font-mono mb-4 tracking-widest">
        GUARDIAN.EXE
      </h1>

      {/* Terminal Box */}
      <div className="w-full max-w-2xl bg-black border border-green-500 rounded-lg p-6 shadow-lg">

        {/* Terminal Header */}
        <div className="mb-4 text-sm text-gray-500">
          root@guardian:~$
        </div>

        {/* Typing Effect */}
        <div className="font-mono mb-4 text-green-400">
          {typingText}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendData()}
            placeholder="Enter target URL..."
            className="flex-1 bg-black border border-green-500 p-3 outline-none text-green-400 font-mono"
          />

          <button
            onClick={sendData}
            className="px-4 py-2 bg-green-500 text-black font-bold hover:bg-green-400 transition"
          >
            SCAN
          </button>
        </div>

        {/* Result */}
        <ResultPanel />
      </div>

      {/* Footer */}
      <p className="mt-6 text-gray-600 text-xs font-mono">
        ⚠ Unauthorized scanning is prohibited
      </p>
    </div>
  );
}