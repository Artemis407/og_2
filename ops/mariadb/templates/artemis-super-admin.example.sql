-- Parameterized administrative provisioning template.
--
-- Copy this file outside the repository, replace every placeholder, review the
-- target identity, and execute it only through an approved deployment process.
-- Never commit the rendered file or real identity values.

START TRANSACTION;

SET @target_email = '<ARTEMIS_USER_EMAIL>';
SET @target_vicidial_user = '<VICIDIAL_USERNAME>';
SET @target_phone_login = '<PHONE_LOGIN>';
SET @target_extension = '<PHONE_EXTENSION>';

SET @target_user_id = (
  SELECT user_id
  FROM artemis_users
  WHERE LOWER(email) = LOWER(@target_email)
  ORDER BY created_at ASC
  LIMIT 1
);

UPDATE artemis_users
SET role_name = 'SUPER_ADMIN', active = 1
WHERE user_id = @target_user_id;

INSERT INTO artemis_vicidial_identities
  (identity_id, person_id, vicidial_user, active)
SELECT UUID(), @target_user_id, @target_vicidial_user, 1
WHERE @target_user_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM artemis_vicidial_identities
    WHERE person_id = @target_user_id OR vicidial_user = @target_vicidial_user
  );

SET @dialer_identity_id = (
  SELECT identity_id
  FROM artemis_vicidial_identities
  WHERE person_id = @target_user_id
    AND vicidial_user = @target_vicidial_user
    AND active = 1
  LIMIT 1
);

INSERT INTO artemis_phone_assignments
  (assignment_id, identity_id, phone_login, extension, assigned_at, unassigned_at, current_assignment)
SELECT UUID(), @dialer_identity_id, @target_phone_login, @target_extension, NOW(6), NULL, 1
WHERE @dialer_identity_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM artemis_phone_assignments
    WHERE identity_id = @dialer_identity_id
      AND unassigned_at IS NULL
      AND current_assignment = 1
  );

COMMIT;
