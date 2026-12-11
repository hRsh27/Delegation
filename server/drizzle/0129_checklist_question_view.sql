-- Admin/PC switch per person: My Checklists lists questions by cadence instead of checklist names.
ALTER TABLE `User` ADD `checklistQuestionView` boolean DEFAULT false NOT NULL;
