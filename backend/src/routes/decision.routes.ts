import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const decisionRouter = Router();

// POST /api/decisions/:id/accept
decisionRouter.post("/:id/accept", async (req, res) => {
  try {
    const { selectedOption, userId } = req.body;

    const decision = await prisma.decision.update({
      where: { id: req.params.id },
      data: {
        selectedOption,
        status: "ACCEPTED",
        decidedById: userId,
      },
    });

    // Update related incident status
    await prisma.incident.update({
      where: { id: decision.incidentId },
      data: { status: "IN_PROGRESS" },
    });

    // Create notification
    if (userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            type: "ACTION_COMPLETED",
            title: "✅ Keputusan Diterima",
            message: `${user?.name || "User"} menerima opsi ${selectedOption} untuk insiden.`,
            relatedId: decision.id,
          },
        });
      }
    }

    res.json(decision);
  } catch (err) {
    console.error("Accept decision error:", err);
    res.status(500).json({ error: "Failed to accept decision" });
  }
});

// POST /api/decisions/:id/reject
decisionRouter.post("/:id/reject", async (req, res) => {
  try {
    const { reason, userId } = req.body;

    const decision = await prisma.decision.update({
      where: { id: req.params.id },
      data: {
        reason,
        status: "REJECTED",
        decidedById: userId,
      },
    });

    res.json(decision);
  } catch (err) {
    console.error("Reject decision error:", err);
    res.status(500).json({ error: "Failed to reject decision" });
  }
});

// GET /api/decisions
decisionRouter.get("/", async (_req, res) => {
  try {
    const decisions = await prisma.decision.findMany({
      include: {
        incident: {
          select: { id: true, description: true, severity: true, shipment: { select: { code: true } } },
        },
        decidedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(decisions);
  } catch (err) {
    console.error("Decisions error:", err);
    res.status(500).json({ error: "Failed to fetch decisions" });
  }
});
