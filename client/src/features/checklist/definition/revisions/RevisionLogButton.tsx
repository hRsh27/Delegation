import { useState } from 'react';
import { History } from 'lucide-react';
import { Button } from '../../../../components';
import type { ChecklistDefinition } from '../../../../api/checklistDefinitions';
import { plural } from '../../checklistDisplay';
import { RevisionLogDialog } from './RevisionLogDialog';

export const RevisionLogButton = ({ definition }: { definition: Pick<ChecklistDefinition, 'id' | 'name' | 'version'> }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" className="rounded-full" aria-haspopup="dialog" title="See who changed what" onClick={() => setOpen(true)}>
        <History aria-hidden="true" />
        {plural(definition.version - 1, 'revision')}
      </Button>
      {open && <RevisionLogDialog definition={definition} onClose={() => setOpen(false)} />}
    </>
  );
};
