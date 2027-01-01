import { useState } from 'react';
import { AttachmentGrid } from '../../components/attachmentGrid';
import { RemarkComposer, RemarksSection, type RemarkDraft } from '../../components/remarks';
import { TASK_FILE_RULE, reportDropped } from '../../lib/attachmentRules';
import type { Task } from '../../api/task';
import { useAddTaskRemarkMutation } from './hook';
import { taskFileItem } from './taskAttachmentDisplay';
import { useRemoveTaskFile } from './useRemoveTaskFile';

const ATTACH = { rule: TASK_FILE_RULE };

interface TaskRemarksProps {
  task: Task;
  canRemoveFiles: (authorId: string) => boolean;
  onPreview: (url: string) => void;
  onUnsentChange: (unsent: boolean) => void;
}

/** Remarks on a delegation, each with the photos and files sent along. Once it is approved they are only read. */
export const TaskRemarks = ({ task, canRemoveFiles, onPreview, onUnsentChange }: TaskRemarksProps) => {
  const [progress, setProgress] = useState<number | null>(null);
  const add = useAddTaskRemarkMutation(task.id, setProgress);
  const { removeFile, isRemoving } = useRemoveTaskFile();
  if (task.status === 'draft') return null;

  const send = async ({ text, files }: RemarkDraft) => {
    setProgress(files.length ? 0 : null);
    const remark = await add.mutateAsync({ text, files });
    reportDropped(files.length, remark.attachments.length, TASK_FILE_RULE);
  };

  // A remark that was only a photo goes with the photo.
  const remarks = (task.comments ?? []).filter((c) => c.body || c.attachments?.length);

  return (
    <RemarksSection
      remarks={remarks.map(({ id, body, author, authorId, createdAt, attachments = [] }) => ({
        id,
        name: author?.firstName ?? 'Someone',
        at: createdAt,
        text: body,
        media: attachments.length > 0 && (
          <AttachmentGrid
            items={attachments.map(taskFileItem)}
            onOpen={(item) => onPreview(item.url)}
            onRemove={canRemoveFiles(authorId) ? (item) => void removeFile(item.id) : undefined}
            removing={isRemoving}
          />
        ),
      }))}
      composer={task.status === 'done' ? undefined : (
        <RemarkComposer attach={ATTACH} isSending={add.isPending} onSend={send} progress={progress} onUnsentChange={onUnsentChange} />
      )}
    />
  );
};
