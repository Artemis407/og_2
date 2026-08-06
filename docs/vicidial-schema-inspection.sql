-- =====================================================================
-- Artemis ⇄ VICIdial : READ-ONLY schema inspection (revision 4009 / 1744)
-- Run as a read-only MariaDB user. No password values are selected.
-- Suggested: mysql -u artemis_readonly -p asterisk < this-file > artemis-schema.txt
-- =====================================================================
SET SESSION TRANSACTION READ ONLY;
SET @db := DATABASE();

-- 1. vicidial_users : authentication + permission columns
SELECT 'vicidial_users' AS section, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_users'
ORDER BY ORDINAL_POSITION;

-- 2. system_settings : anything affecting login validation
SELECT 'system_settings' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'system_settings'
ORDER BY ORDINAL_POSITION;

SELECT 'system_settings_values' AS section, svn_revision, db_schema_version,
       use_non_latin, allow_emails, active_voicemail_server
FROM system_settings LIMIT 1;

-- 3. phones : user/server association and registration
SELECT 'phones' AS section, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'phones'
ORDER BY ORDINAL_POSITION;

-- 4. vicidial_campaigns : campaign fields relevant to agent session start
SELECT 'vicidial_campaigns' AS section, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_campaigns'
ORDER BY ORDINAL_POSITION;

-- 5. user groups : allowed campaigns + group permissions
SELECT 'vicidial_user_groups' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_user_groups'
ORDER BY ORDINAL_POSITION;

-- 6. live agent / session state
SELECT 'vicidial_live_agents' AS section, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_live_agents'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_agent_log' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_agent_log'
ORDER BY ORDINAL_POSITION;

-- 7. per-agent campaign + inbound group permissions
SELECT 'vicidial_campaign_agents' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_campaign_agents'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_inbound_groups' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_inbound_groups'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_inbound_group_agents' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_inbound_group_agents'
ORDER BY ORDINAL_POSITION;

-- 8. statuses / pause codes / lists / callbacks / scripts
SELECT 'vicidial_statuses' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_statuses'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_campaign_statuses' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_campaign_statuses'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_pause_codes' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_pause_codes'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_lists' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_lists'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_callbacks' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_callbacks'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_scripts' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_scripts'
ORDER BY ORDINAL_POSITION;

-- 9. servers + conferences (session binding)
SELECT 'servers' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'servers'
ORDER BY ORDINAL_POSITION;

SELECT 'vicidial_conferences' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'vicidial_conferences'
ORDER BY ORDINAL_POSITION;

SELECT 'conferences' AS section, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'conferences'
ORDER BY ORDINAL_POSITION;

-- 10. Non-sensitive convention checks (NO passwords selected)
SELECT 'counts' AS section,
  (SELECT COUNT(*) FROM vicidial_users)      AS users,
  (SELECT COUNT(*) FROM phones)              AS phones,
  (SELECT COUNT(*) FROM vicidial_campaigns)  AS campaigns,
  (SELECT COUNT(*) FROM vicidial_user_groups) AS user_groups,
  (SELECT COUNT(*) FROM servers)             AS servers;

SELECT 'user_groups_sample' AS section, user_group, group_name, allowed_campaigns
FROM vicidial_user_groups LIMIT 10;

SELECT 'campaigns_sample' AS section, campaign_id, campaign_name, active, dial_method,
       campaign_allow_inbound, auto_dial_level
FROM vicidial_campaigns LIMIT 20;

SELECT 'phones_sample' AS section, extension, dialplan_number, voicemail_id, phone_type,
       protocol, server_ip, active, login
FROM phones LIMIT 20;

SELECT 'users_sample' AS section, user_id, user, full_name, user_level, user_group, active
FROM vicidial_users LIMIT 20;

SELECT 'live_agents_sample' AS section, user, server_ip, campaign_id, conf_exten, extension,
       status, last_update_time
FROM vicidial_live_agents LIMIT 20;
