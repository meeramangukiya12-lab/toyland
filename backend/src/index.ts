import { app } from "./app";
import { config } from "./config";
import { prisma } from "./lib/prisma";

// The API must run on its configured port (5000). Express 5 passes a startup error (such as the port
// already being taken) to this callback. In that case we stop with a clear message instead of
// moving to another port.
const server = app.listen(config.port, (error?: NodeJS.ErrnoException) => {
  if (error) {
    if (error.code === "EADDRINUSE") {
      console.error(`❌ Port ${config.port} is already in use. Stop the other program using it, then start the API again.`);
    } else {
      console.error("❌ The API could not start:", error);
    }
    process.exit(1);
  }
  console.log(`🧸 ToyLand API is running at http://localhost:${config.port}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
