import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config";
import { errorHandler, notFound } from "./middleware/error";
import authRoutes from "./routes/auth.routes";
import categoryRoutes from "./routes/category.routes";
import productRoutes from "./routes/product.routes";
import orderRoutes from "./routes/order.routes";
import userRoutes from "./routes/user.routes";
import statsRoutes from "./routes/stats.routes";
import uploadRoutes from "./routes/upload.routes";
import miscRoutes from "./routes/misc.routes";

export const app = express();

// Images are loaded by the storefront and admin from other origins, so allow cross-origin resource loading.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "1mb" }));
if (!config.isProduction) app.use(morgan("dev"));

app.use("/uploads", express.static(config.uploadDir, { maxAge: "7d" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "toyland-api", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api", miscRoutes);

app.use(notFound);
app.use(errorHandler);
