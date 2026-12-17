import * as User from "../models/user.model.js";
import { HttpError } from "../utils/HttpError.js";

export async function getAll(req, res) {
  res.json(await User.findAll());
}

export async function updateRole(req, res) {
  const id = req.valid.params.id;
  const { role } = req.valid.body;

  if (id === req.user.id && role !== "admin") {
    throw new HttpError(400, "Không thể tự hạ quyền tài khoản đang đăng nhập");
  }

  const updated = await User.updateRole(id, role);
  if (!updated) throw new HttpError(404, "Không tìm thấy tài khoản");
  res.json(updated);
}

export async function remove(req, res) {
  const id = req.valid.params.id;
  if (id === req.user.id) {
    throw new HttpError(400, "Không thể tự xóa tài khoản đang đăng nhập");
  }

  const deleted = await User.remove(id);
  if (!deleted) throw new HttpError(404, "Không tìm thấy tài khoản");
  res.status(204).end();
}
