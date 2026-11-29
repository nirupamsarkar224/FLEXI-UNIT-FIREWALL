import express, {
  Request,
  Response,
  NextFunction
} from "express";

import helmet from "helmet";
import { Pool } from "pg";

import process from "node:process";

const app = express();

const NODE_ENV = process.env.NODE_ENV ?? "development";
const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? "0.0.0.0";

const DATABASE_URL = process.env.DATABASE_URL;
const DATABASE_SSL = process.env.DATABASE_SSL === "true";

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("Invalid PORT configuration.");
}

if (NODE_ENV === "production" && !DATABASE_URL) {
  throw new Error("DATABASE_URL is required in production.");
}

const database = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      max: 10,
      ssl: DATABASE_SSL
        ? { rejectUnauthorized: true }
        : undefined
    })
  : null;

app.disable("x-powered-by");

app.use(helmet());

app.use(
  express.json({
    limit: "100kb",
    strict: true
  })
);

app.use(
  express.urlencoded({
    extended: false,
    limit: "100kb"
  })
);

/**
 * Liveness endpoint.
 * Confirms that the Node.js process is responding.
 */
app.get("/health/live", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "alive",
    service: "FLEXI-UNIT-FIREWALL",
    timestamp: new Date().toISOString()
  });
});

/**
 * Readiness endpoint.
 * Confirms database connectivity when configured.
 */
app.get("/health/ready", async (_req: Request, res: Response) => {
  if (!database) {
    res.status(503).json({
      status: "not_ready",
      database: "not_configured"
    });

    return;
  }

  try {
    await database.query("SELECT 1");

    res.status(200).json({
      status: "ready",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch {
    res.status(503).json({
      status: "not_ready",
      database: "disconnected"
    });
  }
});

/**
 * Unknown routes.
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: "NOT_FOUND",
    message: "The requested endpoint does not exist."
  });
});

/**
 * Central error handler.
 */
app.use(
  (
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    if (res.headersSent) {
      return;
    }

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred."
    });
  }
);

/**
 * Start server.
 */
const server = app.listen(PORT, HOST, () => {
  console.log(
    `FLEXI-UNIT-FIREWALL API listening on ${HOST}:${PORT}`
  );
});

/**
 * Graceful shutdown.
 */
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`Received ${signal}. Shutting down...`);

  server.close(async (error) => {
    try {
      if (database) {
        await database.end();
      }

      if (error) {
        console.error("Server shutdown failed.");
        process.exitCode = 1;
      } else {
        console.log("Server shutdown completed.");
      }
    } catch {
      console.error("Database shutdown failed.");
      process.exitCode = 1;
    }
  });

  setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 15000).unref();
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
