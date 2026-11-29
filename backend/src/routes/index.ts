import { Router } from "express";
import healthRoutes from "./health.routes";

const router = Router();

router.use("/health", healthRoutes);

router.get("/", (_req, res) => {
  res.status(200).json({
    service: "FLEXI-UNIT-FIREWALL",
    version: "v1",
    status: "available",
    modules: {
      health: "configured",
      authentication: "not_configured",
      organizations: "not_configured",
      devices: "not_configured",
      policies: "not_configured",
      licensing: "not_configured",
      dns: "not_configured"
    }
  });
});

export default router;
