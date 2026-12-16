import express from "express";
import cors from "cors";
import { z } from "zod";
import productRoutes from "./routes/product.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import orderRoutes from "./routes/order.routes.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

// Thông báo lỗi kiểm tra dữ liệu bằng tiếng Việt
z.config(z.locales.vi());

const app = express();

// Chỉ cho phép front-end của mình gọi API
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);

app.use(notFound); // sau tất cả route
app.use(errorHandler); // luôn đặt cuối cùng

export default app;
