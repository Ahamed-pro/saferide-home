
USE saferide_home;


ALTER TABLE users
  ADD COLUMN IF NOT EXISTS reset_code VARCHAR(10) NULL,
  ADD COLUMN IF NOT EXISTS reset_code_expires DATETIME NULL;


ALTER TABLE users
  ADD COLUMN IF NOT EXISTS live_lat DECIMAL(10,7) NULL,
  ADD COLUMN IF NOT EXISTS live_lng DECIMAL(10,7) NULL,
  ADD COLUMN IF NOT EXISTS live_location_updated_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS location_sharing_enabled BOOLEAN NOT NULL DEFAULT FALSE;


ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS customer_lat DECIMAL(10,7) NULL,
  ADD COLUMN IF NOT EXISTS customer_lng DECIMAL(10,7) NULL,
  ADD COLUMN IF NOT EXISTS customer_location_captured_at DATETIME NULL;

ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS trip_started_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS trip_completed_at DATETIME NULL;

CREATE TABLE IF NOT EXISTS contact_messages (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NULL,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  subject     VARCHAR(150),
  message     TEXT NOT NULL,
  status      ENUM('new','read','resolved') NOT NULL DEFAULT 'new',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
