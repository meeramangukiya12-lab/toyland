import net from "node:net";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** The admin panel always runs on this port. */
const PORT = 3000;

/** Fails if any program already listens on `port` at `host` (default: every address, IPv6 + IPv4). */
function ensurePortIsFree(port: number, host?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`Port ${port} is already in use. Stop the other program using it, then start the admin again.`));
      } else if (error.code === "EADDRNOTAVAIL" || error.code === "EAFNOSUPPORT") {
        resolve(); // this address family isn't available on this machine, so nothing can be using it
      } else {
        reject(error);
      }
    });
    probe.listen({ port, host }, () => probe.close(() => resolve()));
  });
}

/**
 * Vite listens on "localhost" only, and on Windows that can succeed even when another app already
 * holds the same port on all addresses, so two servers end up sharing it. strictPort doesn't catch
 * that case. This check does, so the admin never shares or changes its port.
 */
function strictPortCheck(): Plugin {
  // Vite reloads this file when it restarts itself (after a config or .env change) while its own
  // server still holds the port, so only check on the first start of the process.
  const state = globalThis as typeof globalThis & { __toylandPortChecked?: boolean };
  const check = async () => {
    if (state.__toylandPortChecked) return;
    await ensurePortIsFree(PORT);
    await ensurePortIsFree(PORT, "127.0.0.1");
    state.__toylandPortChecked = true;
  };
  return {
    name: "toyland-strict-port",
    configureServer: check,
    configurePreviewServer: check,
  };
}

// strictPort makes Vite stop with an error instead of moving to another port when 3000 is taken.
export default defineConfig({
  plugins: [react(), strictPortCheck()],
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true },
});
