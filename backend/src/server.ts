import process from "node:process";
import type { Server } from "node:http";

import app from "./app";
import { config } from "./config";
import { closeDatabase } from "./database";

let server: Server;
let shuttingDown = false;

const shutdownTimeout = setTimeout(() => {
  console.error("Shutdown timed out.");
  process.exit(1);
}, 15000);

shutdownTimeout.unref();

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;

  shuttingDown = true;
  console.log(`Received ${signal}. Shutting down...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await closeDatabase();

    console.log("Shutdown completed.");
  } catch {
    console.error("Graceful shutdown failed.");
    process.exitCode = 1;
  } finally {
    clearTimeout(shutdownTimeout);
  }
}

server = app.listen(config.port, config.host, () => {
  console.log(
    `FLEXI-UNIT-FIREWALL API listening on ${config.host}:${config.port}`
  );
  console.log(`Environment: ${config.environment}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error(`Server startup/runtime error: ${error.code ?? "UNKNOWN"}`);
  process.exitCode = 1;
  void shutdown("SERVER_ERROR");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
