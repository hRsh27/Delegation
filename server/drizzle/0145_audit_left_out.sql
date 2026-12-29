-- People a team check leaves out even though they have one of its occupations.
ALTER TABLE `ChecklistDefinitionItem` ADD `auditLeftOut` json;
