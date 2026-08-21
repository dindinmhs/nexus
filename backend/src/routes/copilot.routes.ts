import { Router } from "express";
import { runOrchestrator, runInventoryAdvisor, runSeverityScorer } from "../agents/orchestrator.js";

export const copilotRouter = Router();

// POST /api/copilot/analyze
copilotRouter.post("/analyze", async (req, res) => {
  try {
    const { shipmentId, nodeId, description, userId } = req.body;

    if (!description || !userId) {
      res.status(400).json({ error: "description and userId are required" });
      return;
    }

    console.log("🚀 [Copilot] Starting analysis...");
    const result = await runOrchestrator({ shipmentId, nodeId, description, userId });

    res.json(result);
  } catch (err) {
    console.error("Copilot analyze error:", err);
    res.status(500).json({ error: "AI analysis failed" });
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
