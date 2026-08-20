
CREATE DATABASE IF NOT EXISTS saferide_home CHARACTER SET utf8mb4;
USE saferide_home;

CREATE TABLE users (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  role                ENUM('customer','driver','admin') NOT NULL DEFAULT 'customer',
  full_name           VARCHAR(120) NOT NULL,
  email               VARCHAR(150) NOT NULL UNIQUE,
  phone               VARCHAR(20)  NOT NULL UNIQUE,
  password_hash       VARCHAR(255) NOT NULL,


  profile_photo_url   VARCHAR(255) NOT NULL,

  emergency_contact_name  VARCHAR(120),
  emergency_contact_phone VARCHAR(20),

  license_number      VARCHAR(50),
  license_photo_url   VARCHAR(255),
  vehicle_make_model  VARCHAR(100),
  vehicle_plate_no    VARCHAR(20),
  vehicle_photo_url   VARCHAR(255),
  is_verified          BOOLEAN NOT NULL DEFAULT FALSE,      -
  verification_status  ENUM('pending','approved','rejected') DEFAULT 'pending',
  rejection_reason     VARCHAR(255),

  is_active           BOOLEAN NOT NULL DEFAULT TRUE,  
  rating_avg           DECIMAL(2,1) DEFAULT 5.0,

 
  reset_code            VARCHAR(10) NULL,
  reset_code_expires    DATETIME NULL,


  live_lat                    DECIMAL(10,7) NULL,
  live_lng                    DECIMAL(10,7) NULL,
  live_location_updated_at    DATETIME NULL,
  location_sharing_enabled    BOOLEAN NOT NULL DEFAULT FALSE,

  created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


CREATE TABLE pricing_config (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  base_fare      DECIMAL(10,2) NOT NULL DEFAULT 300.00,
  per_km_rate    DECIMAL(10,2) NOT NULL DEFAULT 80.00,
  min_fare       DECIMAL(10,2) NOT NULL DEFAULT 400.00,
  max_fare       DECIMAL(10,2) NOT NULL DEFAULT 15000.00,
  night_surcharge_pct DECIMAL(5,2) NOT NULL DEFAULT 15.00, -- % extra 10pm-5am
  updated_by     INT,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);


CREATE TABLE rides (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  customer_id         INT NOT NULL,
  driver_id           INT NULL,

  pickup_address      VARCHAR(255) NOT NULL,
  pickup_lat          DECIMAL(10,7) NOT NULL,
  pickup_lng          DECIMAL(10,7) NOT NULL,

  drop_address        VARCHAR(255) NOT NULL,
  drop_lat            DECIMAL(10,7) NOT NULL,
  drop_lng            DECIMAL(10,7) NOT NULL,

  distance_km         DECIMAL(6,2) NOT NULL,


  customer_lat                    DECIMAL(10,7) NOT NULL,
  customer_lng                    DECIMAL(10,7) NOT NULL,
  customer_location_captured_at   DATETIME NOT NULL,


  scheduled_time       DATETIME NOT NULL,
  booked_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,


  trip_started_at        DATETIME NULL,
  trip_completed_at      DATETIME NULL,

  base_fare_snapshot     DECIMAL(10,2) NOT NULL,
  per_km_rate_snapshot   DECIMAL(10,2) NOT NULL,
  estimated_fare          DECIMAL(10,2) NOT NULL,
  final_fare               DECIMAL(10,2),

  status  ENUM(
    'scheduled',    
    'assigned',     
    'en_route',     
    'completed',
    'cancelled_by_customer',
    'cancelled_by_driver',
    'no_show'
  ) NOT NULL DEFAULT 'scheduled',

  notes                VARCHAR(255),
  is_sos_triggered      BOOLEAN NOT NULL DEFAULT FALSE,

  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (driver_id) REFERENCES users(id)
);


CREATE TABLE sos_alerts (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  ride_id       INT NOT NULL,
  triggered_by  INT NOT NULL,
  lat           DECIMAL(10,7),
  lng           DECIMAL(10,7),
  message       VARCHAR(255),
  status        ENUM('active','resolved') DEFAULT 'active',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at   TIMESTAMP NULL,
  FOREIGN KEY (ride_id) REFERENCES rides(id),
  FOREIGN KEY (triggered_by) REFERENCES users(id)
);


CREATE TABLE ratings (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  ride_id     INT NOT NULL UNIQUE,
  rated_by    INT NOT NULL,
  rated_user  INT NOT NULL,
  score       TINYINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment     VARCHAR(255),
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ride_id) REFERENCES rides(id),
  FOREIGN KEY (rated_by) REFERENCES users(id),
  FOREIGN KEY (rated_user) REFERENCES users(id)
);

INSERT INTO pricing_config (base_fare, per_km_rate, min_fare, max_fare, night_surcharge_pct)
VALUES (300.00, 80.00, 400.00, 15000.00, 15.00);


CREATE TABLE contact_messages (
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
