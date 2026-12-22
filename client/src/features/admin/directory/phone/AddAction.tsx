import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { Dropdown, Fab, type FabAction } from '../../../../components';
import { useIsPhone } from '../../../../lib/useMediaQuery';
import { useAddSlot } from './addSlot';
import { PHONE_ICON_BUTTON } from '../../../../components/iconButton';

interface AddActionProps {
  label: string;
  actions: FabAction[];
}

/** The way to add on touch screens: "+" in the page header on a phone, the floating button on a small tablet. */
export const AddAction = ({ label, actions }: AddActionProps) => {
  const phone = useIsPhone();
  const slot = useAddSlot();
  if (actions.length === 0) return null;
  if (!phone) return <Fab sheetTitle={label} aria-label={label} actions={actions} />;
  if (!slot) return null;

  const single = actions.length === 1 ? actions[0] : null;
  const button = (
    <button type="button" aria-label={label} onClick={single?.onClick} className={PHONE_ICON_BUTTON}>
      <Plus size={20} aria-hidden="true" />
    </button>
  );
  return createPortal(
    single ? button : <Dropdown title={label} trigger={button} items={actions.map(({ label: text, icon, onClick }) => ({ label: text, icon, onClick }))} />,
    slot,
  );
};
