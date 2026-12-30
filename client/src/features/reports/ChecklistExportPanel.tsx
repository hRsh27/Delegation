import { useState } from 'react';
import { Store, UserRound } from 'lucide-react';
import { SelectDropdown } from '../../components';
import { personOptions } from '../../components/userMultiSelect/people';
import { useReportExportMutation } from './useReportExport';
import { useExportRange } from './useExportRange';
import { ExportField, ExportLayout, ExportSummary, FormatField, PeriodField } from './ExportFields';
import { useStoresQuery, useAssignableUsersQuery } from '../checklist/hook';
import type { ReportFormat } from '../../api/reports';
import type { ReportPreset } from './dateRangePresets';

const PRESETS: readonly ReportPreset[] = ['daily', 'weekly', 'monthly', 'lastMonth', 'quarterly', 'yearly'];

const NO_STORE_FILTER = 'all-stores';
const NO_PERSON_FILTER = 'all-people';

export const ChecklistExportPanel = ({ description }: { description: string }) => {
  const range = useExportRange('monthly');
  const [format, setFormat] = useState<ReportFormat>('csv');
  const [storeId, setStoreId] = useState(NO_STORE_FILTER);
  const [assigneeId, setAssigneeId] = useState(NO_PERSON_FILTER);
  const { data: stores = [] } = useStoresQuery();
  const { data: people = [] } = useAssignableUsersQuery(undefined, storeId === NO_STORE_FILTER ? undefined : storeId);
  const exportMutation = useReportExportMutation('checklists');
  const picked = people.find((p) => p.id === assigneeId);
  const personLabel = picked ? `${picked.firstName} ${picked.lastName ?? ''}`.trim() : 'All people';

  const handleDownload = () => {
    if (!range.ready) return;
    exportMutation.mutate({
      ...range.resolve(),
      format,
      ...(storeId !== NO_STORE_FILTER ? { storeId } : {}),
      ...(assigneeId !== NO_PERSON_FILTER ? { assigneeIds: [assigneeId] } : {}),
    });
  };

  return (
    <ExportLayout
      description={description}
      summary={
        <ExportSummary
          period={range.label}
          format={format}
          scope={[
            { key: 'store', icon: Store, label: stores.find((st) => st.id === storeId)?.name ?? 'All stores' },
            { key: 'person', icon: UserRound, label: personLabel },
          ]}
          ready={range.ready}
          isPending={exportMutation.isPending}
          onDownload={handleDownload}
        />
      }
    >
      <PeriodField presets={PRESETS} mode={range.mode} onMode={range.setMode} customRange={range.customRange} onCustomRange={range.setCustomRange} />

      <ExportField label="Scope">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectDropdown
            value={storeId}
            onChange={setStoreId}
            options={[{ value: NO_STORE_FILTER, label: 'All stores' }, ...stores.map((s) => ({ value: s.id, label: s.name }))]}
            aria-label="Scope export to a store"
          />
          <SelectDropdown
            value={assigneeId}
            onChange={setAssigneeId}
            options={[
              { value: NO_PERSON_FILTER, label: 'All people' },
              ...personOptions(people),
            ]}
            aria-label="Scope export to a person"
          />
        </div>
      </ExportField>

      <FormatField value={format} onChange={setFormat} />
    </ExportLayout>
  );
};
