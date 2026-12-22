import { useState } from 'react';
import { CircleOff, CirclePower } from 'lucide-react';
import { EntityCardActions } from '../../../../components';
import { DetailSheet, type DetailFact } from './DetailSheet';
import { DirectoryRow } from './DirectoryRow';

interface Entity {
  id: string;
  name: string;
  isActive: boolean;
}

export interface EntitySummary {
  line: string;
  alert?: boolean;
  aside?: string;
  facts: DetailFact[];
}

interface EntityPhoneRowsProps<T extends Entity> {
  items: readonly T[];
  summarize: (item: T) => EntitySummary;
  busyId?: string;
  onToggleActive: (item: T) => void;
  onEdit: (item: T) => void;
  onDelete?: (item: T) => void;
}

/** Departments and stores on a phone: one row each, with the details and actions behind a tap. */
export const EntityPhoneRows = <T extends Entity>({ items, summarize, busyId, onToggleActive, onEdit, onDelete }: EntityPhoneRowsProps<T>) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.id === openId);
  const close = () => setOpenId(null);
  const closeThen = (run: (item: T) => void, item: T) => () => { close(); run(item); };

  return (
    <>
      <ul className="flex flex-col">
        {items.map((item) => {
          const { line, alert, aside } = summarize(item);
          return (
            <DirectoryRow
              key={item.id}
              title={item.name}
              line={item.isActive ? line : `Inactive · ${line}`}
              alert={alert && item.isActive}
              muted={!item.isActive}
              busy={busyId === item.id}
              aside={aside}
              onOpen={() => setOpenId(item.id)}
            />
          );
        })}
      </ul>
      {open && (
        <DetailSheet
          title={open.name}
          line={open.isActive ? 'Active' : 'Inactive'}
          menu={
            <EntityCardActions
              onEdit={closeThen(onEdit, open)}
              onDelete={onDelete && closeThen(onDelete, open)}
              isDeleting={busyId === open.id}
              editLabel={`Edit ${open.name}`}
              deleteLabel={`Delete ${open.name}`}
              extraItems={[{ label: open.isActive ? 'Deactivate' : 'Activate', icon: open.isActive ? CircleOff : CirclePower, onClick: closeThen(onToggleActive, open) }]}
            />
          }
          facts={summarize(open).facts}
          onEdit={closeThen(onEdit, open)}
          onClose={close}
        />
      )}
    </>
  );
};
