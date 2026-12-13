
"use strict";

/*
 * FLEXI-UNIT-FIREWALL
 * Dashboard API Configuration
 *
 * Backend base URL can be configured through:
 * window.FLEXI_CONFIG
 */

window.FLEXI_CONFIG = Object.freeze({
  API_BASE_URL:
    window.location.hostname === "localhost"
      ? "http://localhost:3000/api/v1"
      : "/api/v1",

  WS_URL:
    window.location.hostname === "localhost"
      ? "ws://localhost:3000/ws"
      : `wss://${window.location.host}/ws`,

  REQUEST_TIMEOUT: 10000,
  RECONNECT_INTERVAL: 5000,

  ENDPOINTS: Object.freeze({
    health: "/health",
    overview: "/dashboard/overview",
    layers: "/security/layers",
    devices: "/devices",
    threats: "/threats",
    events: "/events",
    network: "/network/telemetry",
    audit: "/audit"
  })
});
