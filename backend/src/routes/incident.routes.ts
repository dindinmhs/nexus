import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const incidentRouter = Router();

// GET /api/incidents
incidentRouter.get("/", async (req, res) => {
  try {
    const { severity, status } = req.query;

    const where: Record<string, unknown> = {};
    if (severity) where.severity = severity;
    if (status) where.status = status;

    const incidents = await prisma.incident.findMany({
      where,
      include: {
        shipment: { select: { code: true, cargoValue: true, commodity: true } },
        node: { select: { name: true, type: true } },
        reportedBy: { select: { name: true } },
        _count: { select: { decisions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const serialized = incidents.map((i) => ({
      ...i,
      shipment: i.shipment ? { ...i.shipment, cargoValue: i.shipment.cargoValue.toString() } : null,
    }));

    res.json(serialized);
  } catch (err) {
    console.error("Incidents error:", err);
    res.status(500).json({ error: "Failed to fetch incidents" });
  }
});

// GET /api/incidents/:id
incidentRouter.get("/:id", async (req, res) => {
  try {
    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id },
      include: {
        shipment: { include: { originNode: true, destNode: true, carrier: true } },
        node: true,
        reportedBy: { select: { name: true, role: true } },
        decisions: {
          include: { decidedBy: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!incident) {
      res.status(404).json({ error: "Incident not found" });
      return;
    }

    const serialized = {
      ...incident,
      shipment: incident.shipment
        ? { ...incident.shipment, cargoValue: incident.shipment.cargoValue.toString() }
        : null,
    };

    res.json(serialized);
  } catch (err) {
    console.error("Incident detail error:", err);
    res.status(500).json({ error: "Failed to fetch incident" });
  }
});

// POST /api/incidents
incidentRouter.post("/", async (req, res) => {
  try {
    const { shipmentId, nodeId, type, description, reportedById } = req.body;

    if (!type || !description || !reportedById) {
      res.status(400).json({ error: "type, description, and reportedById are required" });
      return;
    }

    const incident = await prisma.incident.create({
      data: {
        shipmentId: shipmentId || null,
        nodeId: nodeId || null,
        type,
        description,
        reportedById,
        status: "REPORTED",
      },
      include: {
        shipment: { select: { code: true } },
        node: { select: { name: true } },
      },
    });

    res.status(201).json(incident);
  } catch (err) {
    console.error("Create incident error:", err);
    res.status(500).json({ error: "Failed to create incident" });
  }
});

// PATCH /api/incidents/:id
incidentRouter.patch("/:id", async (req, res) => {
  try {
    const { severity, severityReason, status } = req.body;

    const data: Record<string, unknown> = {};
    if (severity) data.severity = severity;
    if (severityReason) data.severityReason = severityReason;
    if (status) data.status = status;

    const incident = await prisma.incident.update({
      where: { id: req.params.id },
      data,
    });

    res.json(incident);
  } catch (err) {
    console.error("Update incident error:", err);
    res.status(500).json({ error: "Failed to update incident" });
  }
});
