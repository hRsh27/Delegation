import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, Modal } from '../../../components';
import { momentText } from '../../../lib/dayText';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useNotificationsQuery } from '../../notifications/hooks';
import { useCanOpen } from '../../owner/useReadOnlyViewer';
import { newWorkSince } from './newWork';
import { WorkSheetRow } from './WorkSheetRow';

const SHOWN = 5;
const DAY_MS = 86_400_000;

const readSeenAt = (key: string): number => {
  const dayAgo = Date.now() - DAY_MS;
  try {
    return Number(window.localStorage.getItem(key)) || dayAgo;
  } catch {
    return dayAgo;
  }
};

const saveSeenNow = (key: string): number => {
  const at = Date.now();
  try {
    window.localStorage.setItem(key, String(at));
  } catch {
    return at;
  }
  return at;
};

interface NewWorkPopupProps {
  userId: string;
  /** Waits while another popup is open. */
  hold: boolean;
}

/** What was given to this person since they last looked. It shows once. */
export const NewWorkPopup = ({ userId, hold }: NewWorkPopupProps) => {
  const navigate = useNavigate();
  const canOpen = useCanOpen();
  const now = useSharedNow();
  const key = `tm-home-seen:${userId}`;
  const [since, setSince] = useState(() => readSeenAt(key));
  const { data } = useNotificationsQuery();
  const items = useMemo(() => newWorkSince(data ?? [], since), [data, since]);

  const markSeen = () => setSince(saveSeenNow(key));
  const open = (to: string) => {
    markSeen();
    void navigate(to, { viewTransition: true });
  };

  return (
    <Modal
      open={!hold && items.length > 0}
      onClose={markSeen}
      title={`${items.length} new for you`}
      description={`Since ${momentText(new Date(since), now)}.`}
      closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
      headerClassName="border-b-0 pb-2"
      bodyClassName="gap-0 py-0 pr-0"
      footerClassName="border-t-0"
      footer={<Button onClick={markSeen} className="font-display max-sm:h-11 max-sm:w-full max-sm:text-base">OK, seen</Button>}
    >
      <ul className="flex flex-col divide-y divide-border/50">
        {items.slice(0, SHOWN).map(({ id, kind, title, detail, to }) => (
          <WorkSheetRow key={id} kind={kind} title={title} onOpen={canOpen(to) ? () => open(to) : undefined}>{detail}</WorkSheetRow>
        ))}
      </ul>
      {items.length > SHOWN && <p className="py-2 t-meta text-text-muted">And {items.length - SHOWN} more in your notifications.</p>}
    </Modal>
  );
};
