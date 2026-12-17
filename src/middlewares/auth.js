import * as User from "../models/user.model.js";
import { verifyToken } from "../utils/token.js";
import { HttpError } from "../utils/HttpError.js";

// Bắt buộc đăng nhập: đọc header "Authorization: Bearer <token>"
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Bạn cần đăng nhập");
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new HttpError(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn");
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, "Tài khoản không còn tồn tại");

  req.user = user;
  next();
}

// Tùy chọn đăng nhập: nếu có token hợp lệ thì gắn req.user, không thì bỏ qua
export async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme === "Bearer" && token) {
    try {
      const payload = verifyToken(token);
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    } catch {
      // Token hết hạn hoặc không hợp lệ -> xem như khách
    }
  }
  next();
}

// Phân quyền: chỉ cho phép các vai trò được liệt kê
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new HttpError(403, "Bạn không có quyền thực hiện thao tác này");
  }
  next();
};
