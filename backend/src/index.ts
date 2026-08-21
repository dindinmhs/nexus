import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRouter } from "./routes/auth.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { nodeRouter } from "./routes/node.routes.js";
import { shipmentRouter } from "./routes/shipment.routes.js";
import { incidentRouter } from "./routes/incident.routes.js";
import { inventoryRouter } from "./routes/inventory.routes.js";
import { decisionRouter } from "./routes/decision.routes.js";
import { copilotRouter } from "./routes/copilot.routes.js";
import { notificationRouter } from "./routes/notification.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { simulatorRouter } from "./routes/simulator.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/nodes", nodeRouter);
app.use("/api/shipments", shipmentRouter);
app.use("/api/incidents", incidentRouter);
app.use("/api/inventory", inventoryRouter);
app.use("/api/decisions", decisionRouter);
app.use("/api/copilot", copilotRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/simulator", simulatorRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 NEXUS Backend running on http://localhost:${PORT}`);
});

export default app;
