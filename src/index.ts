import "dotenv/config";
import express from "express";
import cors from "cors";
import { summarizeDrive, SummaryInput } from "./openai";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/summarize-drive", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "OPENAI_API_KEY is not configured." });
    }
    const body = req.body as Partial<SummaryInput> | undefined;
    if (!body || typeof body !== "object") {
      return res.status(400).json({ error: "Missing JSON body." });
    }
    const required: Array<keyof SummaryInput> = [
      "distanceKm",
      "durationMinutes",
      "maxSpeedKmh",
      "averageSpeedKmh",
      "topSpeedLimit",
      "events"
    ];
    for (const key of required) {
      if (!(key in body)) {
        return res.status(400).json({ error: `Missing field: ${key}` });
      }
    }
    const summary = await summarizeDrive(body as SummaryInput);
    return res.json({ summary });
  } catch (err) {
    console.error("summarize-drive failed:", err);
    return res.status(502).json({ error: "Failed to summarize the drive." });
  }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`KjørePilot backend listening on http://0.0.0.0:${port}`);
});
