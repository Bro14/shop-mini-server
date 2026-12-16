import * as Order from "../models/order.model.js";
import { HttpError } from "../utils/HttpError.js";

export async function create(req, res) {
  const order = await Order.create({ ...req.valid.body, userId: req.user.id });
  res.status(201).json(order);
}

export async function getMine(req, res) {
  res.json(await Order.findByUser(req.user.id));
}

export async function getById(req, res) {
  const order = await Order.findById(req.valid.params.id);
  if (!order || (order.userId !== req.user.id && req.user.role !== "admin")) {
    throw new HttpError(404, "Không tìm thấy đơn hàng");
  }
  res.json(order);
}
