import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { getNearestHub } from "../utils/geo.js";

export const shipmentRouter = Router();

// GET /api/shipments
shipmentRouter.get("/", async (req, res) => {
  try {
    const { status } = req.query;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        originNode: { select: { id: true, name: true, type: true, lat: true, lng: true } },
        destNode: { select: { id: true, name: true, type: true, lat: true, lng: true } },
        carrier: { select: { id: true, name: true, onTimeRatePct: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const hubs = await prisma.supplyNode.findMany({
      where: { type: { in: ["PORT", "AIRPORT", "STATION"] } },
      select: { id: true, name: true, type: true, lat: true, lng: true }
    });

    // Convert BigInt to string and attach computed hubs
    const serialized = shipments.map((s) => {
      let originHub = null;
      let destHub = null;
      
      const tType = (s as any).transportType;
      if (tType === "SHIP" || tType === "FLIGHT" || tType === "TRAIN") {
        const hubType = tType === "SHIP" ? "PORT" : tType === "TRAIN" ? "STATION" : "AIRPORT";
        originHub = getNearestHub(s.originNode.lat, s.originNode.lng, hubType, hubs);
        destHub = getNearestHub(s.destNode.lat, s.destNode.lng, hubType, hubs);
      }
      
      return {
        ...s,
        cargoValue: s.cargoValue.toString(),
        originHub,
        destHub
      };
    });

    res.json(serialized);
  } catch (err) {
    console.error("Shipments error:", err);
    res.status(500).json({ error: "Failed to fetch shipments" });
  }
});

// GET /api/shipments/carriers (Get all carriers for form dropdown)
shipmentRouter.get("/carriers", async (req, res) => {
  try {
    const carriers = await prisma.carrier.findMany({
      orderBy: { name: "asc" },
    });
    res.json(carriers);
  } catch (err) {
    console.error("Fetch carriers error:", err);
    res.status(500).json({ error: "Failed to fetch carriers" });
  }
});

// GET /api/shipments/:id
shipmentRouter.get("/:id", async (req, res) => {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: {
        originNode: true,
        destNode: true,
        carrier: true,
        incidents: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!shipment) {
      res.status(404).json({ error: "Shipment not found" });
      return;
    }

    res.json({ ...shipment, cargoValue: shipment.cargoValue.toString() });
  } catch (err) {
    console.error("Shipment detail error:", err);
    res.status(500).json({ error: "Failed to fetch shipment" });
  }
});

// POST /api/shipments
shipmentRouter.post("/", async (req, res) => {
  try {
    const { code, originNodeId, destNodeId, carrierId, transportType, commodity, cargoValue, weightKg, etaOriginal, status, currentLat, currentLng } = req.body;

    if (!code || !originNodeId || !destNodeId || !carrierId || !commodity || !cargoValue || !etaOriginal) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const newShipment = await prisma.shipment.create({
      data: {
        code,
        originNodeId,
        destNodeId,
        carrierId,
        transportType: transportType || "TRUCK",
        commodity,
        cargoValue: BigInt(cargoValue),
        weightKg: weightKg ? parseFloat(weightKg.toString()) : null,
        etaOriginal: new Date(etaOriginal),
        status: status || "ON_TRACK",
        currentLat: currentLat ? parseFloat(currentLat.toString()) : null,
        currentLng: currentLng ? parseFloat(currentLng.toString()) : null,
      },
    });

    res.status(201).json({ ...newShipment, cargoValue: newShipment.cargoValue.toString() });
  } catch (err) {
    console.error("Create shipment error:", err);
    res.status(500).json({ error: "Failed to create shipment" });
  }
});

// PATCH /api/shipments/:id
shipmentRouter.patch("/:id", async (req, res) => {
  try {
    const { code, originNodeId, destNodeId, carrierId, transportType, commodity, cargoValue, weightKg, etaOriginal, status, currentLat, currentLng } = req.body;

    const data: Record<string, any> = {};
    if (code) data.code = code;
    if (originNodeId) data.originNodeId = originNodeId;
    if (destNodeId) data.destNodeId = destNodeId;
    if (carrierId) data.carrierId = carrierId;
    if (transportType) data.transportType = transportType;
    if (commodity) data.commodity = commodity;
    if (cargoValue !== undefined) data.cargoValue = BigInt(cargoValue);
    if (weightKg !== undefined) data.weightKg = weightKg ? parseFloat(weightKg.toString()) : null;
    if (etaOriginal) data.etaOriginal = new Date(etaOriginal);
    if (status) data.status = status;
    if (currentLat !== undefined) data.currentLat = currentLat ? parseFloat(currentLat.toString()) : null;
    if (currentLng !== undefined) data.currentLng = currentLng ? parseFloat(currentLng.toString()) : null;
    if (etaOriginal) data.etaOriginal = new Date(etaOriginal);
    if (status) data.status = status;

    const updatedShipment = await prisma.shipment.update({
      where: { id: req.params.id },
      data,
    });

    res.json({ ...updatedShipment, cargoValue: updatedShipment.cargoValue.toString() });
  } catch (err) {
    console.error("Update shipment error:", err);
    res.status(500).json({ error: "Failed to update shipment" });
  }
});

// DELETE /api/shipments/:id
shipmentRouter.delete("/:id", async (req, res) => {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { incidents: true } } },
    });

    if (!shipment) {
      res.status(404).json({ error: "Shipment not found" });
      return;
    }

    if (shipment._count.incidents > 0) {
      res.status(409).json({ error: "Tidak bisa menghapus jalur karena memiliki insiden (Incident) terkait." });
      return;
    }

    await prisma.shipment.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: "Shipment deleted successfully" });
  } catch (err) {
    console.error("Delete shipment error:", err);
    res.status(500).json({ error: "Failed to delete shipment" });
  }
});
