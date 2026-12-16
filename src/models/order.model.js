import { pool } from "../config/db.js";
import { HttpError } from "../utils/HttpError.js";

// Tạo đơn hàng trong một TRANSACTION: hoặc tất cả thành công, hoặc không có gì thay đổi
export async function create({ customerName, phone, address, items, userId = null }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let total = 0;
    const lines = [];
    for (const { productId, quantity } of items) {
      // FOR UPDATE: khóa dòng sản phẩm cho tới khi commit, tránh hai người mua cùng lúc
      const { rows } = await client.query(
        "SELECT id, name, price, stock FROM products WHERE id = $1 FOR UPDATE",
        [productId]
      );
      const product = rows[0];
      if (!product) throw new HttpError(400, `Sản phẩm #${productId} không tồn tại`);
      if (product.stock < quantity) {
        throw new HttpError(409, `"${product.name}" chỉ còn ${product.stock} sản phẩm`);
      }
      total += product.price * quantity; // giá lấy từ CSDL, không tin giá client gửi lên
      lines.push({ ...product, quantity });
    }

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (user_id, customer_name, phone, address, total)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, customerName, phone, address, total]
    );
    const orderId = orderRows[0].id;

    for (const line of lines) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)",
        [orderId, line.id, line.quantity, line.price]
      );
      await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
        line.quantity,
        line.id,
      ]);
    }

    await client.query("COMMIT");
    return findById(orderId);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function findById(id) {
  const { rows: orders } = await pool.query(
    `SELECT id, user_id AS "userId", customer_name AS "customerName", phone, address,
            total, status, created_at AS "createdAt"
     FROM orders WHERE id = $1`,
    [id]
  );
  const order = orders[0];
  if (!order) return undefined;

  const { rows: items } = await pool.query(
    `SELECT oi.product_id AS "productId", p.name, oi.quantity, oi.unit_price AS "unitPrice"
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1`,
    [id]
  );
  return { ...order, items };
}

export async function findByUser(userId) {
  const { rows } = await pool.query(
    `SELECT id, total, status, created_at AS "createdAt"
     FROM orders WHERE user_id = $1 ORDER BY id DESC`,
    [userId]
  );
  return rows;
}
