-- A file that explains a person's missing item, such as a doctor's prescription, kept apart from the photo of their uniform.
ALTER TABLE `ChecklistInstanceItemSubmissionImage` ADD `purpose` enum('UNIFORM','PROOF') NOT NULL DEFAULT 'UNIFORM';
