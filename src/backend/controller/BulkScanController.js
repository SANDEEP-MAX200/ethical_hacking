import { checkHeuristics } from "../services/Heuristics.js";
import { checkPhishing } from "../services/heuristics-l2.js";

// Scan a single URL and return a normalised result object.
// Never throws — errors are caught and returned as an ERROR entry.
async function scanOne(rawUrl) {
  let url = rawUrl.trim();
  if (!url) return null;

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "http://" + url;
  }

  try {
    const [h2Result, h1Result] = await Promise.all([
      checkPhishing(url),
      checkHeuristics(url),
    ]);

    const isPhishing = h2Result.verdict || h1Result.verdict;

    return {
      url: rawUrl.trim(),
      score: isPhishing ? 8 : 2,
      verdict: isPhishing ? "phishing" : "safe",
      warnings: [
        ...(h1Result.warnings || []),
        ...(h2Result.warnings || []),
      ],
      error: null,
    };
  } catch (err) {
    return {
      url: rawUrl.trim(),
      score: 0,
      verdict: "error",
      warnings: [],
      error: err.message || "Scan failed",
    };
  }
}

// POST /bulk-scan
// Body: { urls: string[] }   — max 50 URLs
export const bulkScanController = async (req, res, next) => {
  try {
    let { urls } = req.body;

    if (!Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({ message: "urls must be a non-empty array." });
    }

    // Sanitise: remove blanks, deduplicate, cap at 50
    urls = [...new Set(urls.map((u) => u.trim()).filter(Boolean))].slice(0, 50);

    // Run all scans in parallel
    const settled = await Promise.allSettled(urls.map(scanOne));

    const results = settled.map((s, i) => {
      if (s.status === "fulfilled" && s.value) return s.value;
      return {
        url: urls[i],
        score: 0,
        verdict: "error",
        warnings: [],
        error: s.reason?.message || "Unknown error",
      };
    });

    return res.status(200).json({ results });
  } catch (err) {
    next(err);
  }
};