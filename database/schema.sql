ENCES categories(id)
);

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,           -- chỉ lưu mật khẩu đã băm (buổi 8)
  role          ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NULL,
  customer_name VARCHAR(100) NOT NULL,
  phone         VARCHAR(20) NOT NULL,
  address       VARCHAR(255) NOT NULL,
  total         INT UNSIGNED NOT NULL,
  status        ENUM('pending', 'confirmed', 'shipping', 'done', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT UNSIGNED NOT NULL,
  unit_price INT UNSIGNED NOT NULL,              -- giá tại thời điểm mua
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);