import { config } from "../config";
import { checkDatabaseConnection } from "../database";

export interface HealthStatus {
  service: string;
  environment: string;
  database: "connected" | "disconnected" | "not_configured";
  timestamp: string;
}

export async function getHealthStatus(): Promise<HealthStatus> {
  let databaseStatus: HealthStatus["database"] = "not_configured";

  if (config.databaseUrl) {
    const connected = await checkDatabaseConnection();

    databaseStatus = connected
      ? "connected"
      : "disconnected";
  }

  return {
    service: "FLEXI-UNIT-FIREWALL",
    environment: config.environment,
    database: databaseStatus,
    timestamp: new Date().toISOString()
  };
}

export async function isSystemReady(): Promise<boolean> {
  if (!config.databaseUrl) {
    return false;
  }

  return checkDatabaseConnection();
}
