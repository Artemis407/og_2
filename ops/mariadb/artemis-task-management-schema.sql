CREATE TABLE IF NOT EXISTS artemis_tasks (
  task_id VARCHAR(64) NOT NULL,
  idempotency_key VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('unassigned','todo','in_progress','blocked','completed') NOT NULL DEFAULT 'unassigned',
  priority ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
  assigned_user_id VARCHAR(64) NULL,
  assigned_user_group VARCHAR(32) NULL,
  created_by_user_id VARCHAR(64) NOT NULL,
  created_by_user_group VARCHAR(32) NULL,
  due_at DATETIME(3) NULL,
  estimated_duration_minutes INT UNSIGNED NULL,
  scheduled_start_at DATETIME(3) NULL,
  scheduled_end_at DATETIME(3) NULL,
  calendar_event_id VARCHAR(64) NULL,
  project_id VARCHAR(64) NULL,
  contact_id VARCHAR(64) NULL,
  tags_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT ('[]') CHECK (JSON_VALID(tags_json)),
  completed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  PRIMARY KEY (task_id),
  UNIQUE KEY artemis_tasks_idempotency_uniq (idempotency_key),
  UNIQUE KEY artemis_tasks_calendar_event_uniq (calendar_event_id),
  KEY artemis_tasks_assignee_idx (assigned_user_id, status, due_at),
  KEY artemis_tasks_status_idx (status, updated_at),
  KEY artemis_tasks_due_idx (due_at, status),
  KEY artemis_tasks_creator_idx (created_by_user_id, created_at),
  KEY artemis_tasks_group_idx (assigned_user_group, updated_at),
  KEY artemis_tasks_project_idx (project_id),
  KEY artemis_tasks_contact_idx (contact_id),
  FULLTEXT KEY artemis_tasks_search_idx (title, description),
  CONSTRAINT artemis_tasks_calendar_fk FOREIGN KEY (calendar_event_id) REFERENCES artemis_appointments (appointment_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_task_comments (
  comment_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  author_user_id VARCHAR(64) NOT NULL,
  body TEXT NOT NULL,
  mentions_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT ('[]') CHECK (JSON_VALID(mentions_json)),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at DATETIME(3) NULL,
  PRIMARY KEY (comment_id),
  KEY artemis_task_comments_task_idx (task_id, created_at),
  CONSTRAINT artemis_task_comments_fk FOREIGN KEY (task_id) REFERENCES artemis_tasks (task_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_task_attachments (
  attachment_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  uploaded_by_user_id VARCHAR(64) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  storage_key VARCHAR(1024) NOT NULL,
  mime_type VARCHAR(150) NULL,
  file_size BIGINT UNSIGNED NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (attachment_id),
  KEY artemis_task_attachments_task_idx (task_id, created_at),
  CONSTRAINT artemis_task_attachments_fk FOREIGN KEY (task_id) REFERENCES artemis_tasks (task_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_task_activity (
  activity_id VARCHAR(64) NOT NULL,
  idempotency_key VARCHAR(140) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  actor_user_id VARCHAR(64) NOT NULL,
  action_type VARCHAR(40) NOT NULL,
  old_value_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL CHECK (old_value_json IS NULL OR JSON_VALID(old_value_json)),
  new_value_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL CHECK (new_value_json IS NULL OR JSON_VALID(new_value_json)),
  metadata_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL CHECK (metadata_json IS NULL OR JSON_VALID(metadata_json)),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (activity_id),
  UNIQUE KEY artemis_task_activity_idempotency_uniq (idempotency_key),
  KEY artemis_task_activity_task_idx (task_id, created_at),
  CONSTRAINT artemis_task_activity_fk FOREIGN KEY (task_id) REFERENCES artemis_tasks (task_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS artemis_task_notification_events (
  notification_event_id VARCHAR(64) NOT NULL,
  idempotency_key VARCHAR(140) NOT NULL,
  event_type VARCHAR(40) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  recipient_user_id VARCHAR(64) NOT NULL,
  actor_user_id VARCHAR(64) NOT NULL,
  metadata_json LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL CHECK (metadata_json IS NULL OR JSON_VALID(metadata_json)),
  delivery_status ENUM('pending','processed','ignored','failed') NOT NULL DEFAULT 'pending',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (notification_event_id),
  UNIQUE KEY artemis_task_notification_idempotency_uniq (idempotency_key),
  KEY artemis_task_notification_recipient_idx (recipient_user_id, delivery_status, created_at),
  KEY artemis_task_notification_task_idx (task_id, created_at),
  CONSTRAINT artemis_task_notification_fk FOREIGN KEY (task_id) REFERENCES artemis_tasks (task_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE artemis_tasks
  MODIFY assigned_user_id VARCHAR(64) NULL,
  MODIFY created_by_user_id VARCHAR(64) NOT NULL;
ALTER TABLE artemis_task_comments MODIFY author_user_id VARCHAR(64) NOT NULL;
ALTER TABLE artemis_task_attachments MODIFY uploaded_by_user_id VARCHAR(64) NOT NULL;
ALTER TABLE artemis_task_activity MODIFY actor_user_id VARCHAR(64) NOT NULL;
ALTER TABLE artemis_task_notification_events
  MODIFY recipient_user_id VARCHAR(64) NOT NULL,
  MODIFY actor_user_id VARCHAR(64) NOT NULL;

ALTER TABLE artemis_tasks
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100) NOT NULL AFTER task_id,
  ADD UNIQUE KEY IF NOT EXISTS artemis_tasks_idempotency_uniq (idempotency_key),
  ADD FULLTEXT KEY IF NOT EXISTS artemis_tasks_search_idx (title, description);
