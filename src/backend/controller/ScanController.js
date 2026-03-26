import { checkHeuristics } from "../services/Heuristics.js";
import { checkPhishing } from "../services/heuristics-l2.js";

export const scanUrlController = async (req, res, next) => {
  let { url } = req.body;

  if (!url) {
    return res.status(200).json({
      message: "URL is required.",
      result: null,
      threatType: null,
    });
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "http://" + url;
  }

try {
      const h2Result = await checkPhishing(url);
      const  h1Result = await checkHeuristics(url);
      
      console.log(h1Result);
      console.log("h2Result", h2Result);

      if (h2Result.verdict || h1Result.verdict ) {
          return res.status(200).json({
            message: 8,
            Score: 8,
            Verdict: "phishing"
          });
        }

    return res.status(200).json({
      message: 2,
      Score: 2,
      Verdict: "safe"
    });
} 
  catch (err) {
    console.log("Error in scanUrlController:", err);
    next(err);
  }
};
