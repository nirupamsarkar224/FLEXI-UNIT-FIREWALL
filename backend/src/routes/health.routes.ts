import { Router } from "express";
import { checkDatabaseConnection } from "../database";

const router = Router();

router.get("/live", (_req, res) => {
  res.status(200).json({
    status: "alive",
    service: "FLEXI-UNIT-FIREWALL",
    timestamp: new Date().toISOString()
  });
});

router.get("/ready", async (_req, res, next) => {
  try {
    const connected = await checkDatabaseConnection();

    if (!connected) {
      res.status(503).json({
        status: "not_ready",
        database: "disconnected"
      });
      return;
    }

    res.status(200).json({
      status: "ready",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

export default router;
