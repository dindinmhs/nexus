import { Router } from "express";
import { runCascadeSimulator } from "../agents/orchestrator.js";

export const simulatorRouter = Router();

// POST /api/simulator/run
simulatorRouter.post("/run", async (req, res) => {
  try {
    const { nodeId, failureType, duration } = req.body;

    if (!nodeId || !failureType || !duration) {
      res.status(400).json({ error: "nodeId, failureType, and duration are required" });
      return;
    }

    console.log(`🌊 [Simulator] Running cascade simulation for node ${nodeId}...`);
    const result = await runCascadeSimulator(nodeId, failureType, duration);

    res.json(result);
  } catch (err) {
    console.error("Simulator error:", err);
    res.status(500).json({ error: "Simulation failed" });
  }
});
