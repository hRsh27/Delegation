-- In an audit, Yes (or Pass) earns the mark unless the question names another good answer. Audits made or filled
-- before that rule had no good answer saved, so they finished without any marks.
UPDATE `ChecklistDefinitionItem` q
JOIN `ChecklistDefinition` d ON d.`id` = q.`definitionId`
SET q.`acceptableAnswers` = '["YES"]'
WHERE d.`scoringMode` = 'POINTS' AND q.`itemType` IN ('YES_NO', 'PASS_FAIL')
  AND (q.`acceptableAnswers` IS NULL OR JSON_LENGTH(q.`acceptableAnswers`) = 0 OR JSON_TYPE(q.`acceptableAnswers`) = 'NULL');
--> statement-breakpoint
UPDATE `ChecklistInstanceItem` q
JOIN `ChecklistInstance` r ON r.`id` = q.`instanceId`
SET q.`acceptableAnswers` = '["YES"]'
WHERE r.`scoringMode` = 'POINTS' AND q.`itemType` IN ('YES_NO', 'PASS_FAIL')
  AND (q.`acceptableAnswers` IS NULL OR JSON_LENGTH(q.`acceptableAnswers`) = 0 OR JSON_TYPE(q.`acceptableAnswers`) = 'NULL');
