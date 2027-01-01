import { Modal } from '@/components';
import { ReportExportPanel } from './ReportExportPanel';
import type { ReportModule, ReportExportParams } from '../../api/reports';

interface ExportDialogProps {
  reportModule: ReportModule;
  title: string;
  description: string;
  onClose: () => void;
  filters?: Pick<ReportExportParams, 'category' | 'status' | 'priority' | 'departmentId' | 'assigneeIds'>;
}

export const ExportDialog = ({ reportModule, title, description, onClose, filters }: ExportDialogProps) => (
  <Modal open onClose={onClose} size="md" title={title}>
    <ReportExportPanel reportModule={reportModule} description={description} filters={filters} />
  </Modal>
);
