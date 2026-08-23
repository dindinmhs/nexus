import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const dashboardRouter = Router();

// GET /api/dashboard/kpi
dashboardRouter.get("/kpi", async (_req, res) => {
  try {
    const [
      totalShipments,
      activeShipments,
      deliveredShipments,
      onTrackShipments,
      openIncidents,
      allInventory,
      atRiskShipments,
      delayedShipments,
      disruptedShipments,
    ] = await Promise.all([
      prisma.shipment.count(),
      prisma.shipment.count({ where: { status: { not: "DELIVERED" } } }),
      prisma.shipment.count({ where: { status: "DELIVERED" } }),
      prisma.shipment.count({ where: { status: "ON_TRACK" } }),
      prisma.incident.count({ where: { status: { not: "RESOLVED" } } }),
      prisma.inventory.findMany({ select: { currentStock: true, safetyStock: true, status: true } }),
      prisma.shipment.count({ where: { status: "AT_RISK" } }),
      prisma.shipment.count({ where: { status: "DELAYED" } }),
      prisma.shipment.count({ where: { status: "DISRUPTED" } }),
    ]);

    // Calculate OTD Rate
    const otdRate = totalShipments > 0
      ? Math.round(((onTrackShipments + deliveredShipments) / totalShipments) * 100)
      : 0;

    // Calculate Financial Exposure (sum of cargo value for at-risk/delayed/disrupted)
    const atRiskShipmentsData = await prisma.shipment.findMany({
      where: { status: { in: ["AT_RISK", "DELAYED", "DISRUPTED"] } },
      select: { cargoValue: true },
    });
    const financialExposure = atRiskShipmentsData.reduce(
      (sum, s) => sum + Number(s.cargoValue),
      0
    );

    // Inventory Health Score
    const normalCount = allInventory.filter((i) => i.status === "NORMAL").length;
    const inventoryHealthScore = allInventory.length > 0
      ? Math.round((normalCount / allInventory.length) * 100)
      : 0;

    res.json({
      otdRate,
      activeShipments,
      financialExposure,
      openIncidents,
      inventoryHealthScore,
      breakdown: {
        onTrack: onTrackShipments,
        atRisk: atRiskShipments,
        delayed: delayedShipments,
        disrupted: disruptedShipments,
        delivered: deliveredShipments,
      },
    });
  } catch (err) {
    console.error("Dashboard KPI error:", err);
    res.status(500).json({ error: "Failed to fetch KPI data" });
  }
});

// GET /api/dashboard/alerts
dashboardRouter.get("/alerts", async (_req, res) => {
  try {
    const incidents = await prisma.incident.findMany({
      where: { status: { not: "RESOLVED" } },
      include: {
        shipment: { select: { code: true, cargoValue: true } },
        node: { select: { name: true, type: true } },
      },
      orderBy: [
        { severity: "desc" },
        { createdAt: "desc" },
      ],
      take: 10,
    });

    const serialized = incidents.map((incident) => ({
      ...incident,
      shipment: incident.shipment
        ? { ...incident.shipment, cargoValue: incident.shipment.cargoValue.toString() }
        : null,
    }));

    res.json(serialized);
  } catch (err) {
    console.error("Dashboard alerts error:", err);
    res.status(500).json({ error: "Failed to fetch alerts" });
  }
});

// GET /api/dashboard/recent-decisions
dashboardRouter.get("/recent-decisions", async (_req, res) => {
  try {
    const decisions = await prisma.decision.findMany({
      include: {
        incident: {
          select: {
            id: true,
            description: true,
            shipment: { select: { code: true } },
          },
        },
        decidedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    res.json(decisions);
  } catch (err) {
    console.error("Recent decisions error:", err);
    res.status(500).json({ error: "Failed to fetch decisions" });
  }
});
