/**
 * PM2 setup for ToyLand: runs the built API, storefront and admin in the background.
 *
 *   npm run live          update the database, build everything, then start (or restart) all three
 *   npm run live:status   see what is running
 *   npm run live:logs     follow the logs (Ctrl+C stops watching; the servers keep running)
 *   npm run live:restart  restart all three
 *   npm run live:stop     stop all three and free the ports
 *
 * Ports are fixed: admin 3000, storefront 4000, API 5000. If a port is already taken, that app
 * never moves to another port: PM2 retries a few times, then marks it "errored". Stop the dev
 * servers (`npm run dev`) first, because they use the same ports.
 */
const path = require("node:path");

/** Settings shared by all three apps. */
const common = {
  interpreter: "node",
  exec_mode: "fork",
  instances: 1,
  autorestart: true, // start the app again if it crashes
  min_uptime: "10s", // dying sooner than this after starting counts as a failed start...
  max_restarts: 5, // ...and after 5 failed starts in a row (for example, the port is taken) PM2 gives up
  restart_delay: 2000,
  time: true, // timestamps in the logs
};

module.exports = {
  apps: [
    {
      ...common,
      name: "toyland-api",
      cwd: path.join(__dirname, "backend"),
      script: "dist/index.js",
      // These take priority over backend/.env. The other settings (database, JWT, CORS) still come from .env.
      env: { NODE_ENV: "production", PORT: "5000" },
    },
    {
      ...common,
      name: "toyland-store",
      cwd: path.join(__dirname, "frontend"),
      script: "node_modules/next/dist/bin/next",
      args: "start --port 4000",
      env: { NODE_ENV: "production" },
    },
    {
      ...common,
      name: "toyland-admin",
      cwd: path.join(__dirname, "admin"),
      script: "node_modules/vite/bin/vite.js",
      args: "preview", // serves the built admin (admin/dist) on port 3000, set in admin/vite.config.ts
      env: { NODE_ENV: "production" },
    },
  ],
};
