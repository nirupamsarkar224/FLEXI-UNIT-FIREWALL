
"use strict";

class FlexiLiveConnection {
  constructor(url, onMessage, onStatus) {
    this.url = url;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.socket = null;
    this.reconnectTimer = null;
    this.stopped = false;
  }

  connect() {
    if (this.stopped) return;

    try {
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        this.onStatus("CONNECTED");
      };

      this.socket.onmessage = event => {
        try {
          const message = JSON.parse(event.data);
          this.onMessage(message);
        } catch {
          this.onStatus("INVALID_MESSAGE");
        }
      };

      this.socket.onerror = () => {
        this.onStatus("CONNECTION_ERROR");
      };

      this.socket.onclose = () => {
        this.onStatus("DISCONNECTED");

        if (!this.stopped) {
          this.reconnectTimer = setTimeout(
            () => this.connect(),
            5000
          );
        }
      };
    } catch {
      this.onStatus("DISCONNECTED");
    }
  }

  disconnect() {
    this.stopped = true;
    clearTimeout(this.reconnectTimer);

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }

    this.onStatus("DISCONNECTED");
  }
}

window.FlexiLiveConnection = FlexiLiveConnection;
