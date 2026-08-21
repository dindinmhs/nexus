import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const notificationRouter = Router();

// GET /api/notifications?userId=xxx
notificationRouter.get("/", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      res.status(400).json({ error: "userId is required" });
      return;
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: userId as string },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json(notifications);
  } catch (err) {
    console.error("Notifications error:", err);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

// GET /api/notifications/count?userId=xxx
notificationRouter.get("/count", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      res.status(400).json({ error: "userId is required" });
      return;
    }

    const count = await prisma.notification.count({
      where: { userId: userId as string, isRead: false },
    });

    res.json({ count });
  } catch (err) {
    console.error("Notification count error:", err);
    res.status(500).json({ error: "Failed to count notifications" });
  }
});

// PATCH /api/notifications/:id/read
notificationRouter.patch("/:id/read", async (req, res) => {
  try {
    const notification = await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });

    res.json(notification);
  } catch (err) {
    console.error("Mark read error:", err);
    res.status(500).json({ error: "Failed to mark notification as read" });
  }
});

// PATCH /api/notifications/read-all?userId=xxx
notificationRouter.patch("/read-all", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      res.status(400).json({ error: "userId is required" });
      return;
    }

    await prisma.notification.updateMany({
      where: { userId: userId as string, isRead: false },
      data: { isRead: true },
    });

    res.json({ success: true });
  } catch (err) {
    console.error("Read all error:", err);
    res.status(500).json({ error: "Failed to mark all as read" });
  }
});
