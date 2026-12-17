import { pool } from "../config/db.js";

// Đổi tên cột sang camelCase để front-end dùng thẳng
const SELECT_PRODUCT = `
  SELECT p.id, p.name, p.price, p.image_url AS image, p.description, p.stock,
         p.category_id AS "categoryId", c.name AS category,
         p.is_featured AS "isFeatured",
         COALESCE(r.avg_rating, 0)::float AS "avgRating",
         COALESCE(r.review_count, 0)::int AS "reviewCount"
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN (
    SELECT product_id,
           ROUND(AVG(rating)::numeric, 1) AS avg_rating,
           COUNT(*) AS review_count
    FROM reviews
    GROUP BY product_id
  ) r ON r.product_id = p.id`;

const ORDER_BY = {
  newest: "p.id DESC",
  price_asc: "p.price ASC",
  price_desc: "p.price DESC",
};

export async function findAll({ keyword, categoryId, featured, sort = "newest", page = 1, limit = 12 }) {
  const where = [];
  const params = [];

  if (keyword) {
    params.push(`%${keyword}%`);
    where.push(`p.name ILIKE $${params.length}`);
  }
  if (categoryId) {
    params.push(categoryId);
    where.push(`p.category_id = $${params.length}`);
  }
  if (featured) {
    where.push("p.is_featured = true");
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const offset = (page - 1) * limit;
  const orderSql = ORDER_BY[sort] || ORDER_BY.newest;

  // Tham số $1, $2... giúp pg tự escape giá trị, chống SQL Injection
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const [{ rows: items }, { rows: countRows }] = await Promise.all([
    pool.query(
      `${SELECT_PRODUCT} ${whereSql} ORDER BY ${orderSql} LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, limit, offset]
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM products p ${whereSql}`, params),
  ]);
  const total = countRows[0].total;

  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function findById(id) {
  const { rows } = await pool.query(`${SELECT_PRODUCT} WHERE p.id = $1`, [id]);
  return rows[0];
}

export async function create(data) {
  const { rows } = await pool.query(
    `INSERT INTO products (name, price, image_url, description, stock, category_id, is_featured)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      data.name,
      data.price,
      data.image ?? null,
      data.description ?? null,
      data.stock ?? 0,
      data.categoryId,
      Boolean(data.isFeatured),
    ]
  );
  return findById(rows[0].id);
}

export async function update(id, data) {
  const { rowCount } = await pool.query(
    `UPDATE products
     SET name = $1, price = $2, image_url = $3, description = $4, stock = $5, category_id = $6, is_featured = $7
     WHERE id = $8`,
    [
      data.name,
      data.price,
      data.image ?? null,
      data.description ?? null,
      data.stock,
      data.categoryId,
      Boolean(data.isFeatured),
      id,
    ]
  );
  if (rowCount === 0) return undefined;
  return findById(id);
}

export async function remove(id) {
  const { rowCount } = await pool.query("DELETE FROM products WHERE id = $1", [id]);
  return rowCount > 0;
}
