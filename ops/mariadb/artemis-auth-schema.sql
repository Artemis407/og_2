-- Additive Artemis-owned identity store. Safe to re-run; no VICIdial tables are altered.
CREATE TABLE IF NOT EXISTS artemis_users (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  display_name VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_name ENUM('standard_user','super_admin') NOT NULL DEFAULT 'standard_user',
  email_verified_at DATETIME(6) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_user_permissions (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  permission_name VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  allowed TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, permission_name),
  CONSTRAINT artemis_user_permissions_user_fk FOREIGN KEY (user_id)
    REFERENCES artemis_users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_user_profiles (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  timezone VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'UTC',
  locale VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'en-US',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT artemis_user_profiles_user_fk FOREIGN KEY (user_id)
    REFERENCES artemis_users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO artemis_user_profiles (user_id, timezone, locale)
SELECT user_id, 'UTC', 'en-US' FROM artemis_users
ON DUPLICATE KEY UPDATE user_id=VALUES(user_id);

INSERT INTO artemis_user_permissions (user_id, permission_name, allowed)
SELECT user_id, 'cockpit.access', 1 FROM artemis_users
ON DUPLICATE KEY UPDATE allowed=VALUES(allowed);

INSERT INTO artemis_user_permissions (user_id, permission_name, allowed)
SELECT user_id, 'command_center.access', 1 FROM artemis_users
ON DUPLICATE KEY UPDATE allowed=VALUES(allowed);

INSERT INTO artemis_user_permissions (user_id, permission_name, allowed)
SELECT user_id, 'calendar.manage', 1 FROM artemis_users
ON DUPLICATE KEY UPDATE allowed=VALUES(allowed);

INSERT INTO artemis_user_permissions (user_id, permission_name, allowed)
SELECT user_id, 'tasks.manage', 1 FROM artemis_users
ON DUPLICATE KEY UPDATE allowed=VALUES(allowed);

CREATE TABLE IF NOT EXISTS artemis_vicidial_identities (
  identity_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  person_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  vicidial_user VARCHAR(20) NOT NULL UNIQUE,
  active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT artemis_vicidial_identity_person_fk FOREIGN KEY (person_id)
    REFERENCES artemis_users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_phone_assignments (
  assignment_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  identity_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  phone_login VARCHAR(20) NOT NULL,
  extension VARCHAR(20) NOT NULL,
  assigned_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  unassigned_at DATETIME(6) NULL,
  current_assignment TINYINT(1) NULL DEFAULT 1,
  UNIQUE KEY artemis_phone_one_current (identity_id, current_assignment),
  KEY artemis_phone_current_lookup (identity_id, unassigned_at),
  CONSTRAINT artemis_phone_identity_fk FOREIGN KEY (identity_id)
    REFERENCES artemis_vicidial_identities(identity_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
