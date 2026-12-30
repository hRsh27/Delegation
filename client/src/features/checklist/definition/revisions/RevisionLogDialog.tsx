import { Modal } from '../../../../components';
import type { ChecklistDefinition } from '../../../../api/checklistDefinitions';
import { RevisionLog } from './RevisionLog';

interface RevisionLogDialogProps {
  definition: Pick<ChecklistDefinition, 'id' | 'name' | 'version'>;
  onClose: () => void;
}

export const RevisionLogDialog = ({ definition, onClose }: RevisionLogDialogProps) => (
  <Modal open hideHeader size="lg" title={`Activity for ${definition.name}`} onClose={onClose} bodyClassName="px-4 sm:px-5">
    <RevisionLog definitionId={definition.id} revisionCount={definition.version - 1} />
  </Modal>
);
