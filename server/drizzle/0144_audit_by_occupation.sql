-- A team check can follow occupations: whoever has one of them is checked, along with the people picked by name.
ALTER TABLE `ChecklistDefinitionItem` ADD `auditOccupations` json;
--> statement-breakpoint
-- The uniform questions already in use follow the occupation they are named after.
UPDATE `ChecklistDefinitionItem`
SET `auditOccupations` = JSON_ARRAY(TRIM(`label`))
WHERE `itemType` = 'AUDIT'
  AND LOWER(TRIM(`label`)) IN ('sadri boys', 'saree girls', 'coat suit boys', 'coat suit girls', 'security', 'housekeeping');
