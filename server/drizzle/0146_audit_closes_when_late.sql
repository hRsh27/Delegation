-- An audit that stays open now closes 3 days after its week, or 5 days after its month. Until now it never did.
UPDATE `ChecklistInstance` SET `lateDays` = CASE `recurrence` WHEN 'WEEKLY' THEN 3 ELSE 5 END
WHERE `staysOpen` = 1 AND `scoringMode` = 'POINTS' AND `lateDays` = 0 AND `recurrence` IN ('WEEKLY', 'MONTHLY');
