import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import orderRoutes from "./routes/order.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import userRoutes from "./routes/user.routes.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Thiếu JWT_SECRET trong .env (cần ít nhất 32 ký tự)");
}

// Thông báo lỗi kiểm tra dữ liệu bằng tiếng Việt
z.config(z.locales.vi());

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // cho phép client tải ảnh từ /uploads
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use("/uploads", express.static("uploads"));
app.use("/api/upload", uploadRoutes);
app.use(express.json({ limit: "100kb" })); // giới hạn kích thước body

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);

app.use(notFound); // sau tất cả route
app.use(errorHandler); // luôn đặt cuối cùng

export default app;
