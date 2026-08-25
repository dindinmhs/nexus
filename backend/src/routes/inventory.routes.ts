import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const inventoryRouter = Router();

// GET /api/inventory
inventoryRouter.get("/", async (req, res) => {
  try {
    const { nodeId, status } = req.query;

    const where: Record<string, unknown> = {};
    if (nodeId) where.nodeId = nodeId;
    if (status) where.status = status;

    const inventory = await prisma.inventory.findMany({
      where,
      include: {
        node: { select: { id: true, name: true, type: true } },
      },
      orderBy: [{ status: "asc" }, { sku: "asc" }],
    });

    res.json(inventory);
  } catch (err) {
    console.error("Inventory error:", err);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// GET /api/inventory/summary
inventoryRouter.get("/summary", async (_req, res) => {
  try {
    const nodes = await prisma.supplyNode.findMany({
      where: { type: { in: ["DISTRIBUTION_CENTER", "MANUFACTURER"] } },
      include: {
        inventory: {
          select: { currentStock: true, safetyStock: true, status: true },
        },
      },
    });

    const summary = nodes.map((node) => {
      const totalStock = node.inventory.reduce((sum, i) => sum + i.currentStock, 0);
      const totalCapacity = (node.capacity || 1) * node.inventory.length;
      const criticalCount = node.inventory.filter((i) => i.status === "CRITICAL").length;
      const normalCount = node.inventory.filter((i) => i.status === "NORMAL").length;
      const overstockCount = node.inventory.filter((i) => i.status === "OVERSTOCK").length;

      return {
        nodeId: node.id,
        nodeName: node.name,
        capacity: node.capacity,
        currentLoad: node.currentLoad,
        utilizationPct: node.capacity ? Math.round(((node.currentLoad || 0) / node.capacity) * 100) : 0,
        totalItems: node.inventory.length,
        criticalCount,
        normalCount,
        overstockCount,
        totalStock,
      };
    });

    res.json(summary);
  } catch (err) {
    console.error("Inventory summary error:", err);
    res.status(500).json({ error: "Failed to fetch inventory summary" });
  }
});

// Helper to determine status
function calculateStatus(currentStock: number, safetyStock: number) {
  if (currentStock <= safetyStock) return "CRITICAL";
  if (currentStock >= safetyStock * 2) return "OVERSTOCK";
  return "NORMAL";
}

// POST /api/inventory
inventoryRouter.post("/", async (req, res) => {
  try {
    const { sku, productName, currentStock, safetyStock, nodeId } = req.body;
    const status = calculateStatus(Number(currentStock), Number(safetyStock));

    const item = await prisma.inventory.create({
      data: {
        sku,
        productName,
        currentStock: Number(currentStock),
        safetyStock: Number(safetyStock),
        status,
        nodeId,
      },
      include: { node: { select: { id: true, name: true, type: true } } },
    });
    res.json(item);
  } catch (err) {
    console.error("Create inventory error:", err);
    res.status(500).json({ error: "Failed to create inventory item" });
  }
});

// PATCH /api/inventory/:id
inventoryRouter.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { sku, productName, currentStock, safetyStock, nodeId } = req.body;
    
    // Get existing to calc status properly if only partial update
    const existing = await prisma.inventory.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const newCurrent = currentStock !== undefined ? Number(currentStock) : existing.currentStock;
    const newSafety = safetyStock !== undefined ? Number(safetyStock) : existing.safetyStock;
    const status = calculateStatus(newCurrent, newSafety);

    const item = await prisma.inventory.update({
      where: { id },
      data: {
        ...(sku && { sku }),
        ...(productName && { productName }),
        ...(currentStock !== undefined && { currentStock: newCurrent }),
        ...(safetyStock !== undefined && { safetyStock: newSafety }),
        status,
        ...(nodeId && { nodeId }),
      },
      include: { node: { select: { id: true, name: true, type: true } } },
    });
    res.json(item);
  } catch (err) {
    console.error("Update inventory error:", err);
    res.status(500).json({ error: "Failed to update inventory item" });
  }
});

// DELETE /api/inventory/:id
inventoryRouter.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.inventory.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete inventory error:", err);
    res.status(500).json({ error: "Failed to delete inventory item" });
  }
});
