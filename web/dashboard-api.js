
"use strict";

class FlexiDashboardAPI {
  constructor(config) {
    this.config = config;
    this.abortController = null;
  }

  async request(endpoint, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.config.REQUEST_TIMEOUT
    );

    try {
      const response = await fetch(
        this.config.API_BASE_URL + endpoint,
        {
          method: options.method || "GET",
          headers: {
            "Accept": "application/json",
            ...(options.token
              ? { "Authorization": `Bearer ${options.token}` }
              : {}),
            ...(options.body
              ? { "Content-Type": "application/json" }
              : {})
          },
          body: options.body
            ? JSON.stringify(options.body)
            : undefined,
          credentials: "same-origin",
          signal: controller.signal
        }
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  health() {
    return this.request(this.config.ENDPOINTS.health);
  }

  overview(token) {
    return this.request(
      this.config.ENDPOINTS.overview,
      { token }
    );
  }

  layers(token) {
    return this.request(
      this.config.ENDPOINTS.layers,
      { token }
    );
  }

  devices(token) {
    return this.request(
      this.config.ENDPOINTS.devices,
      { token }
    );
  }

  threats(token) {
    return this.request(
      this.config.ENDPOINTS.threats,
      { token }
    );
  }

  events(token) {
    return this.request(
      this.config.ENDPOINTS.events,
      { token }
    );
  }

  network(token) {
    return this.request(
      this.config.ENDPOINTS.network,
      { token }
    );
  }

  audit(token) {
    return this.request(
      this.config.ENDPOINTS.audit,
      { token }
    );
  }
}

window.FlexiDashboardAPI = FlexiDashboardAPI;
