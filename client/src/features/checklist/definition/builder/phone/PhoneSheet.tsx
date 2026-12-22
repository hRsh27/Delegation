import type { ReactNode } from 'react';
import { Button, Modal } from '../../../../../components';

interface PhoneSheetProps {
  title: string;
  onClose: () => void;
  /** Sits left of Done, for the less common actions. */
  aside?: ReactNode;
  children: ReactNode;
}

/** Changes apply as they are made, so the only button is Done. */
export const PhoneSheet = ({ title, onClose, aside, children }: PhoneSheetProps) => (
  <Modal
    open
    hideHeader
    title={title}
    onClose={onClose}
    footer={<>{aside}<Button onClick={onClose}>Done</Button></>}
    bodyClassName="[&_section]:border-0 [&_section]:p-0"
  >
    {children}
  </Modal>
);
