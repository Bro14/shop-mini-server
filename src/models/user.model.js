import { pool } from "../config/db.js";

const PUBLIC_FIELDS = 'id, full_name AS "fullName", email, role, created_at AS "createdAt"';

export async function findByEmail(email) {
  // Lấy cả password_hash để so sánh khi đăng nhập
  const { rows } = await pool.query(
    `SELECT ${PUBLIC_FIELDS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email]
  );
  return rows[0];
}

export async function findById(id) {
  const { rows } = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = $1`, [id]);
  return rows[0];
}

export async function create({ fullName, email, passwordHash, role = "customer" }) {
  const { rows } = await pool.query(
    "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id",
    [fullName, email, passwordHash, role]
  );
  return findById(rows[0].id);
}

export async function findAll() {
  const { rows } = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users ORDER BY id ASC`);
  return rows;
}

export async function updateRole(id, role) {
  const { rowCount } = await pool.query("UPDATE users SET role = $1 WHERE id = $2", [role, id]);
  if (rowCount === 0) return undefined;
  return findById(id);
}

export async function remove(id) {
  const { rowCount } = await pool.query("DELETE FROM users WHERE id = $1", [id]);
  return rowCount > 0;
}
