import helmet from "helmet";
import type { RequestHandler } from "express";

export const securityHeaders: RequestHandler = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      baseUri: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: null
    }
  },

  crossOriginEmbedderPolicy: false,

  referrerPolicy: {
    policy: "no-referrer"
  },

  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: false
  },

  noSniff: true,

  frameguard: {
    action: "deny"
  }
});
