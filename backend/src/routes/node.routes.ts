import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { getNearestHub } from "../utils/geo.js";

export const nodeRouter = Router();

// GET /api/nodes/all — Return ALL nodes (no shipment filter, for admin management)
nodeRouter.get("/all", async (req, res) => {
  try {
    const nodes = await prisma.supplyNode.findMany({
      include: {
        _count: {
          select: { originShipments: true, destShipments: true, inventory: true, incidents: true },
        },
      },
      orderBy: { name: "asc" },
    });
    res.json(nodes);
  } catch (err) {
    console.error("All nodes error:", err);
    res.status(500).json({ error: "Failed to fetch all nodes" });
  }
});

// GET /api/nodes
nodeRouter.get("/", async (req, res) => {
  try {
    const { type, status } = req.query;

    const activeShipments = await prisma.shipment.findMany({
      where: { status: { not: "DELIVERED" } },
      include: { originNode: true, destNode: true }
    });
    
    const hubs = await prisma.supplyNode.findMany({
      where: { type: { in: ["PORT", "AIRPORT", "STATION"] } },
      select: { id: true, name: true, type: true, lat: true, lng: true }
    });
    
    const activeNodeIds = new Set<string>();
    for (const s of activeShipments) {
      activeNodeIds.add(s.originNodeId);
      activeNodeIds.add(s.destNodeId);
      const tType = (s as any).transportType;
      if (tType === "SHIP" || tType === "FLIGHT" || tType === "TRAIN") {
        const hubType = tType === "SHIP" ? "PORT" : tType === "TRAIN" ? "STATION" : "AIRPORT";
        const oHub = getNearestHub(s.originNode.lat, s.originNode.lng, hubType, hubs);
        const dHub = getNearestHub(s.destNode.lat, s.destNode.lng, hubType, hubs);
        if (oHub) activeNodeIds.add(oHub.id);
        if (dHub) activeNodeIds.add(dHub.id);
      }
    }

    const where: Record<string, unknown> = {
      id: { in: Array.from(activeNodeIds) }
    };
    if (type) where.type = type;
    if (status) where.status = status;

    const nodes = await prisma.supplyNode.findMany({
      where,
      include: {
        _count: {
          select: { originShipments: true, destShipments: true, inventory: true, incidents: true },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json(nodes);
  } catch (err) {
    console.error("Nodes error:", err);
    res.status(500).json({ error: "Failed to fetch nodes" });
  }
});

// GET /api/nodes/:id
nodeRouter.get("/:id", async (req, res) => {
  try {
    const node = await prisma.supplyNode.findUnique({
      where: { id: req.params.id },
      include: {
        originShipments: { include: { carrier: true, destNode: true } },
        destShipments: { include: { carrier: true, originNode: true } },
        inventory: true,
        incidents: { orderBy: { createdAt: "desc" }, take: 5 },
        suppliers: true,
      },
    });

    if (!node) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    res.json(node);
  } catch (err) {
    console.error("Node detail error:", err);
    res.status(500).json({ error: "Failed to fetch node" });
  }
});

// POST /api/nodes — Create a new node
nodeRouter.post("/", async (req, res) => {
  try {
    const { name, type, lat, lng, address, capacity, status } = req.body;

    if (!name || !type || lat === undefined || lng === undefined) {
      res.status(400).json({ error: "name, type, lat, and lng are required" });
      return;
    }

    const validTypes = ["SUPPLIER", "MANUFACTURER", "DISTRIBUTION_CENTER", "PORT", "AIRPORT", "STATION", "CUSTOMER"];
    if (!validTypes.includes(type)) {
      res.status(400).json({ error: `Invalid type. Must be one of: ${validTypes.join(", ")}` });
      return;
    }

    const node = await prisma.supplyNode.create({
      data: {
        name,
        type,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        address: address || null,
        capacity: capacity ? parseInt(capacity) : null,
        currentLoad: 0,
        status: status || "ACTIVE",
      },
    });

    console.log(`✅ Node created: ${node.name} (${node.type}) at [${node.lat}, ${node.lng}]`);
    res.status(201).json(node);
  } catch (err) {
    console.error("Create node error:", err);
    res.status(500).json({ error: "Failed to create node" });
  }
});

// PATCH /api/nodes/:id — Update a node
nodeRouter.patch("/:id", async (req, res) => {
  try {
    const { name, type, lat, lng, address, capacity, currentLoad, status } = req.body;

    const existing = await prisma.supplyNode.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    if (type) {
      const validTypes = ["SUPPLIER", "MANUFACTURER", "DISTRIBUTION_CENTER", "PORT", "AIRPORT", "STATION", "CUSTOMER"];
      if (!validTypes.includes(type)) {
        res.status(400).json({ error: `Invalid type. Must be one of: ${validTypes.join(", ")}` });
        return;
      }
    }

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (type !== undefined) data.type = type;
    if (lat !== undefined) data.lat = parseFloat(lat);
    if (lng !== undefined) data.lng = parseFloat(lng);
    if (address !== undefined) data.address = address;
    if (capacity !== undefined) data.capacity = capacity ? parseInt(capacity) : null;
    if (currentLoad !== undefined) data.currentLoad = currentLoad ? parseInt(currentLoad) : null;
    if (status !== undefined) data.status = status;

    const node = await prisma.supplyNode.update({
      where: { id: req.params.id },
      data,
    });

    console.log(`✏️ Node updated: ${node.name} (${node.id})`);
    res.json(node);
  } catch (err) {
    console.error("Update node error:", err);
    res.status(500).json({ error: "Failed to update node" });
  }
});

// DELETE /api/nodes/:id — Delete a node (only if no active relations)
nodeRouter.delete("/:id", async (req, res) => {
  try {
    const node = await prisma.supplyNode.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: {
            originShipments: true,
            destShipments: true,
            inventory: true,
            incidents: true,
            suppliers: true,
            supervisors: true,
          },
        },
      },
    });

    if (!node) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    const totalRelations =
      node._count.originShipments +
      node._count.destShipments +
      node._count.inventory +
      node._count.incidents +
      node._count.suppliers +
      node._count.supervisors;

    if (totalRelations > 0) {
      res.status(409).json({
        error: "Tidak bisa menghapus node karena masih memiliki data terkait.",
        details: {
          originShipments: node._count.originShipments,
          destShipments: node._count.destShipments,
          inventory: node._count.inventory,
          incidents: node._count.incidents,
          suppliers: node._count.suppliers,
          supervisors: node._count.supervisors,
        },
      });
      return;
    }

    await prisma.supplyNode.delete({ where: { id: req.params.id } });

    console.log(`🗑️ Node deleted: ${node.name} (${node.id})`);
    res.json({ success: true, message: `Node "${node.name}" berhasil dihapus.` });
  } catch (err) {
    console.error("Delete node error:", err);
    res.status(500).json({ error: "Failed to delete node" });
  }
});
