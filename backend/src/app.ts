import express from "express";
import helmet from "helmet";

import healthRoutes from "./routes/health.routes";
import {
  errorHandler,
  notFoundHandler
} from "./middleware/error-handler";
import { requestIdMiddleware } from "./middleware/request-id";
import { globalRateLimit } from "./middleware/rate-limit";
import { securityHeaders } from "./middleware/security-headers";

const app = express();

app.disable("x-powered-by");
app.disable("etag");

app.use(requestIdMiddleware);
app.use(securityHeaders);

app.use(
  express.json({
    limit: "100kb",
    strict: true,
    type: "application/json"
  })
);

app.use(
  express.urlencoded({
    extended: false,
    limit: "100kb"
  })
);

app.use(globalRateLimit);

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "FLEXI-UNIT-FIREWALL",
    api: "available",
    documentation: "Not configured"
  });
});

app.use("/health", healthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
