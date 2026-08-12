CREATE TABLE IF NOT EXISTS artemis_appointments (
  appointment_id VARCHAR(64) PRIMARY KEY,
  idempotency_key VARCHAR(100) NOT NULL UNIQUE,
  lead_id VARCHAR(32) NOT NULL,
  customer_name VARCHAR(200) NOT NULL,
  customer_email VARCHAR(320) NULL,
  customer_phone VARCHAR(64) NULL,
  agent_id VARCHAR(64) NOT NULL,
  agent_name VARCHAR(200) NOT NULL,
  campaign_id VARCHAR(32) NOT NULL,
  title VARCHAR(200) NOT NULL,
  appointment_type VARCHAR(80) NOT NULL,
  start_at DATETIME(3) NOT NULL,
  end_at DATETIME(3) NOT NULL,
  timezone VARCHAR(80) NOT NULL,
  status ENUM('scheduled','confirmed','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  meeting_method ENUM('phone','onsite','google_meet','other') NOT NULL,
  location VARCHAR(500) NULL,
  meeting_url VARCHAR(1000) NULL,
  created_by VARCHAR(64) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  confirmation_email_status ENUM('not_requested','pending','delivered','failed') NOT NULL DEFAULT 'not_requested',
  confirmation_sms_status ENUM('not_requested','pending','delivered','failed') NOT NULL DEFAULT 'not_requested',
  KEY artemis_appointments_agent_time_idx (agent_id, start_at),
  KEY artemis_appointments_lead_time_idx (lead_id, start_at),
  KEY artemis_appointments_campaign_time_idx (campaign_id, start_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE artemis_appointments MODIFY agent_id VARCHAR(64) NOT NULL;

CREATE TABLE IF NOT EXISTS artemis_appointment_activities (
  activity_id VARCHAR(64) PRIMARY KEY,
  idempotency_key VARCHAR(140) NOT NULL UNIQUE,
  appointment_id VARCHAR(64) NOT NULL,
  lead_id VARCHAR(32) NOT NULL,
  event_type ENUM('scheduled','rescheduled','cancelled','completed') NOT NULL,
  actor_id VARCHAR(64) NOT NULL,
  occurred_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  metadata JSON NULL,
  KEY artemis_appointment_activity_lead_idx (lead_id, occurred_at),
  CONSTRAINT artemis_appointment_activity_fk FOREIGN KEY (appointment_id) REFERENCES artemis_appointments(appointment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
