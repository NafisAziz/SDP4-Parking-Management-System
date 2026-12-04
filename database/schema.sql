-- SDP4 Parking Management System
-- MySQL schema used by storage.js. Tables are created automatically on first app start,
-- but this file is provided for inspection/manual setup.

CREATE TABLE IF NOT EXISTS sdp4_storage_meta (
  collection_name VARCHAR(40) PRIMARY KEY,
  initialized_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_users (
  email VARCHAR(254) PRIMARY KEY,
  role VARCHAR(16) NOT NULL DEFAULT 'USER',
  display_name VARCHAR(80) NOT NULL DEFAULT '',
  password_salt CHAR(32) NULL,
  password_hash CHAR(128) NULL,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sdp4_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_profiles (
  email VARCHAR(254) PRIMARY KEY,
  role VARCHAR(16) NOT NULL DEFAULT 'USER',
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sdp4_profiles_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_facility_config (
  config_key VARCHAR(32) PRIMARY KEY,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_sensors (
  sensor_id VARCHAR(24) PRIMARY KEY,
  status VARCHAR(32) NOT NULL DEFAULT 'FUNCTIONING',
  admin_closed BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sdp4_sensors_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_tickets (
  ticket_id VARCHAR(20) PRIMARY KEY,
  owner_email VARCHAR(254) NULL,
  status VARCHAR(24) NOT NULL,
  assigned_slot VARCHAR(24) NULL,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sdp4_tickets_owner (owner_email),
  INDEX idx_sdp4_tickets_status (status),
  INDEX idx_sdp4_tickets_slot (assigned_slot)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_activity_logs (
  log_id BIGINT UNSIGNED PRIMARY KEY,
  channel VARCHAR(32) NOT NULL,
  event_time DATETIME(3) NOT NULL,
  message TEXT NOT NULL,
  payload JSON NOT NULL,
  INDEX idx_sdp4_logs_time (event_time),
  INDEX idx_sdp4_logs_channel (channel)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sdp4_system_settings (
  setting_key VARCHAR(32) PRIMARY KEY,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
