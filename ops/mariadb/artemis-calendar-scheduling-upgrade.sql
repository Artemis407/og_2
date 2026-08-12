ALTER TABLE artemis_appointments
  MODIFY lead_id VARCHAR(32) NULL,
  MODIFY customer_name VARCHAR(200) NULL,
  MODIFY agent_name VARCHAR(200) NOT NULL,
  MODIFY campaign_id VARCHAR(32) NULL,
  ADD COLUMN IF NOT EXISTS description TEXT NULL AFTER title,
  ADD COLUMN IF NOT EXISTS event_type ENUM('appointment','time_block','task','out_of_office') NOT NULL DEFAULT 'appointment' AFTER appointment_type,
  ADD COLUMN IF NOT EXISTS availability_status ENUM('available','busy','tentative','out_of_office') NOT NULL DEFAULT 'busy' AFTER status,
  ADD COLUMN IF NOT EXISTS task_id VARCHAR(64) NULL AFTER availability_status,
  ADD COLUMN IF NOT EXISTS project_id VARCHAR(64) NULL AFTER task_id,
  ADD COLUMN IF NOT EXISTS contact_id VARCHAR(64) NULL AFTER project_id,
  ADD COLUMN IF NOT EXISTS all_day TINYINT(1) NOT NULL DEFAULT 0 AFTER contact_id,
  ADD KEY IF NOT EXISTS artemis_appointments_availability_idx (agent_id, start_at, end_at, status, availability_status),
  ADD KEY IF NOT EXISTS artemis_appointments_task_idx (task_id);
