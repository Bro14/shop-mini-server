import { pool } from "../config/db.js";
import { HttpError } from "../utils/HttpError.js";

export async function hasPurchased(userId, productId) {
  if (!userId) return false;
  const { rows } = await pool.query(
    `SELECT 1
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1 AND oi.product_id = $2
     LIMIT 1`,
    [userId, productId]
  );
  return rows.length > 0;
}

export async function findByProduct(productId, currentUserId = null) {
  const [{ rows: summaryRows }, { rows: items }, canReview] = await Promise.all([
    pool.query(
      `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float AS "avgRating",
              COUNT(*)::int AS "count"
       FROM reviews
       WHERE product_id = $1`,
      [productId]
    ),
    pool.query(
      `SELECT r.id, r.product_id AS "productId", r.user_id AS "userId",
              u.full_name AS "fullName", r.rating, r.comment, r.created_at AS "createdAt"
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`,
      [productId]
    ),
    hasPurchased(currentUserId, productId),
  ]);

  const myReview = currentUserId ? items.find((i) => i.userId === currentUserId) ?? null : null;

  return {
    summary: summaryRows[0],
    canReview,
    myReview,
    items,
  };
}

export async function upsert({ productId, userId, rating, comment }) {
  const { rows: prodRows } = await pool.query("SELECT id FROM products WHERE id = $1", [productId]);
  if (prodRows.length === 0) {
    throw new HttpError(404, "Không tìm thấy sản phẩm");
  }

  const purchased = await hasPurchased(userId, productId);
  if (!purchased) {
    throw new HttpError(403, "Bạn cần mua sản phẩm này trước khi đánh giá");
  }

  await pool.query(
    `INSERT INTO reviews (product_id, user_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (product_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()`,
    [productId, userId, rating, comment]
  );

  return findByProduct(productId, userId);
}
