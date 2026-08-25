import { Router } from "express";
import { runOrchestrator, runInventoryAdvisor, runSeverityScorer } from "../agents/orchestrator.js";

export const copilotRouter = Router();

// POST /api/copilot/analyze (Streaming)
copilotRouter.post("/analyze", async (req, res) => {
  const { shipmentId, nodeId, description, userId } = req.body;

  if (!description || !userId) {
    res.status(400).json({ error: "description and userId are required" });
    return;
  }

  // Setup SSE
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders(); // flush the headers to establish SSE

  const onProgress = (agent: string, message: string, data?: any) => {
    const payload = JSON.stringify({ agent, message, data });
    res.write(`data: ${payload}\n\n`);
  };

  try {
    console.log("🚀 [Copilot] Starting streaming analysis...");
    
    const result = await runOrchestrator({
      shipmentId,
      nodeId,
      description,
      userId,
      onProgress,
    });

    // Send final result
    res.write(`data: ${JSON.stringify({ type: "COMPLETE", payload: result })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Copilot analyze error:", err);
    res.write(`data: ${JSON.stringify({ type: "ERROR", message: "AI analysis failed" })}\n\n`);
    res.end();
  }
});

// POST /api/copilot/inventory-advice
copilotRouter.post("/inventory-advice", async (_req, res) => {
  try {
    const result = await runInventoryAdvisor();
    res.json(result);
  } catch (err) {
    console.error("Inventory advice error:", err);
    res.status(500).json({ error: "Inventory analysis failed" });
  }
});

// POST /api/copilot/score-severity
copilotRouter.post("/score-severity", async (req, res) => {
  try {
    const { description, shipmentId, nodeId } = req.body;

    if (!description) {
      res.status(400).json({ error: "description is required" });
      return;
    }

    const result = await runSeverityScorer(description, shipmentId, nodeId);
    res.json(result);
  } catch (err) {
    console.error("Severity scoring error:", err);
    res.status(500).json({ error: "Severity scoring failed" });
  }
});
