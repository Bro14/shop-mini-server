import { pool } from "../config/db.js";

const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.name,
    p.price,
    p.image_url AS image,
    p.description,
    p.stock,
    p.category_id,
    c.name AS category,
    p.created_at
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

// GET /api/products?keyword=thun&category=Thời trang
export async function getAll(req, res, next) {
  try {
    const { keyword = "", category } = req.query;
    const conditions = [];
    const values = [];

    if (keyword.trim()) {
      values.push(`%${keyword.trim()}%`);
      conditions.push(`p.name ILIKE $${values.length}`);
    }
    if (category) {
      values.push(category);
      conditions.push(`c.name = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query(`${PRODUCT_SELECT} ${whereClause} ORDER BY p.id ASC`, values);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// GET /api/products/:id
export async function getById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID sản phẩm không hợp lệ" });
    }

    const { rows } = await pool.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// POST /api/products
export async function create(req, res, next) {
  try {
    const { name, price, category, category_id, image, image_url, description = null, stock = 0 } = req.body;

    if (!name || typeof price !== "number" || price < 0 || (!category && !category_id)) {
      return res.status(400).json({ message: "Thiếu name, category hoặc price không hợp lệ" });
    }

    let resolvedCategoryId = category_id;
    let resolvedCategoryName = category;

    if (!resolvedCategoryId) {
      const catRes = await pool.query("SELECT id, name FROM categories WHERE name = $1", [category]);
      if (catRes.rows.length === 0) {
        return res.status(400).json({ message: `Danh mục '${category}' không tồn tại` });
      }
      resolvedCategoryId = catRes.rows[0].id;
      resolvedCategoryName = catRes.rows[0].name;
    } else {
      const catRes = await pool.query("SELECT id, name FROM categories WHERE id = $1", [resolvedCategoryId]);
      if (catRes.rows.length === 0) {
        return res.status(400).json({ message: `Danh mục id=${resolvedCategoryId} không tồn tại` });
      }
      resolvedCategoryName = catRes.rows[0].name;
    }

    const finalImage = image_url ?? image ?? null;
    const { rows } = await pool.query(
      `INSERT INTO products (name, price, image_url, description, stock, category_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, price, image_url AS image, description, stock, category_id, created_at`,
      [name, price, finalImage, description, stock, resolvedCategoryId]
    );

    res.status(201).json({ ...rows[0], category: resolvedCategoryName });
  } catch (err) {
    next(err);
  }
}

// PUT /api/products/:id
export async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID sản phẩm không hợp lệ" });
    }

    const { name, price, category, category_id, image, image_url, description, stock } = req.body;

    if (price !== undefined && (typeof price !== "number" || price < 0)) {
      return res.status(400).json({ message: "price không hợp lệ" });
    }
    if (stock !== undefined && (typeof stock !== "number" || stock < 0)) {
      return res.status(400).json({ message: "stock không hợp lệ" });
    }

    let resolvedCategoryId = category_id ?? null;
    if (category && !resolvedCategoryId) {
      const catRes = await pool.query("SELECT id FROM categories WHERE name = $1", [category]);
      if (catRes.rows.length === 0) {
        return res.status(400).json({ message: `Danh mục '${category}' không tồn tại` });
      }
      resolvedCategoryId = catRes.rows[0].id;
    }

    const finalImage = image_url ?? image ?? null;
    const { rows } = await pool.query(
      `UPDATE products
       SET
         name = COALESCE($1, name),
         price = COALESCE($2, price),
         image_url = COALESCE($3, image_url),
         description = COALESCE($4, description),
         stock = COALESCE($5, stock),
         category_id = COALESCE($6, category_id)
       WHERE id = $7
       RETURNING id`,
      [name ?? null, price ?? null, finalImage, description ?? null, stock ?? null, resolvedCategoryId, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }

    const updated = await pool.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
    res.json(updated.rows[0]);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/products/:id
export async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID sản phẩm không hợp lệ" });
    }

    const { rowCount } = await pool.query("DELETE FROM products WHERE id = $1", [id]);
    if (rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
