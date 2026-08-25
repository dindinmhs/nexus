import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const decisionRouter = Router();

// POST /api/decisions/:id/accept
decisionRouter.post("/:id/accept", async (req, res) => {
  try {
    const { selectedOption, userId } = req.body;

    let validUserId = userId;
    const userExists = await prisma.user.findUnique({ where: { id: validUserId } });
    if (!userExists) {
      const fallbackUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
      if (fallbackUser) validUserId = fallbackUser.id;
    }

    const decision = await prisma.decision.update({
      where: { id: req.params.id },
      data: {
        selectedOption,
        status: "ACCEPTED",
        decidedById: validUserId,
      },
    });

    // Auto-Execution Logic (Agentic Action)
    const optionsArray = decision.optionsJson as any[];
    const chosenOption = optionsArray?.find((o: any) => o.id === selectedOption);
    
    if (chosenOption && (chosenOption.executable_actions || chosenOption.executable_action)) {
      // Support both array and single object for backward compatibility
      const actions = Array.isArray(chosenOption.executable_actions) 
        ? chosenOption.executable_actions 
        : [chosenOption.executable_action].filter(Boolean);

      for (const action of actions) {
        try {
          if (action.type === "REROUTE_SHIPMENT" && action.shipmentId && action.destNodeId) {
            // Verify shipment exists to prevent Prisma P2025 error
            const shipmentExists = await prisma.shipment.findUnique({ where: { id: action.shipmentId } });
            const destNodeExists = await prisma.supplyNode.findUnique({ where: { id: action.destNodeId } });
            
            if (shipmentExists && destNodeExists) {
              await prisma.shipment.update({
                where: { id: action.shipmentId },
                data: { destNodeId: action.destNodeId, status: "ON_TRACK" }
              });
              console.log(`🚀 [Agent Action] Rerouted Shipment ${action.shipmentId} to Node ${action.destNodeId}`);
            } else {
              console.warn(`⚠️ [Agent Action] Reroute failed: Shipment or DestNode not found in DB (AI hallucinated ID)`);
            }
          } else if (action.type === "UPDATE_SHIPMENT_STATUS" && action.shipmentId && action.status) {
            const shipmentExists = await prisma.shipment.findUnique({ where: { id: action.shipmentId } });
            if (shipmentExists) {
              await prisma.shipment.update({
                where: { id: action.shipmentId },
                data: { status: action.status }
              });
              console.log(`🚀 [Agent Action] Updated Shipment ${action.shipmentId} status to ${action.status}`);
            }
          } else if (action.type === "UPDATE_NODE_STATUS" && action.nodeId && action.status) {
            const nodeExists = await prisma.supplyNode.findUnique({ where: { id: action.nodeId } });
            
            if (nodeExists) {
              await prisma.supplyNode.update({
                where: { id: action.nodeId },
                data: { status: action.status }
              });
              console.log(`🚀 [Agent Action] Updated Node ${action.nodeId} status to ${action.status}`);

              // If node goes offline, cascade disruption to all active connected shipments
              if (action.status === "OFFLINE") {
                await prisma.shipment.updateMany({
                  where: {
                    OR: [{ originNodeId: action.nodeId }, { destNodeId: action.nodeId }],
                    status: { notIn: ["DELIVERED", "CANCELLED"] }
                  },
                  data: { status: "DISRUPTED" }
                });
                console.log(`🚀 [Agent Action] Cascaded DISRUPTED status to shipments connected to Node ${action.nodeId}`);
              }
            } else {
              console.warn(`⚠️ [Agent Action] Update Node failed: Node not found in DB (AI hallucinated ID)`);
            }
          }
        } catch (execErr) {
          console.error("⚠️ [Agent Action] Execution error:", execErr);
          // We don't throw here so the decision is still accepted and loop continues
        }
      }
    }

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

    let validUserId = userId;
    const userExists = await prisma.user.findUnique({ where: { id: validUserId } });
    if (!userExists) {
      const fallbackUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
      if (fallbackUser) validUserId = fallbackUser.id;
    }

    const decision = await prisma.decision.update({
      where: { id: req.params.id },
      data: {
        reason,
        status: "REJECTED",
        decidedById: validUserId,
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
