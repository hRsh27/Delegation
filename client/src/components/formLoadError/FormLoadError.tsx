import { Modal } from '../modal';
import { Button } from '../button';

interface FormLoadErrorProps {
  onClose: () => void;
}

export const FormLoadError = ({ onClose }: FormLoadErrorProps) => (
  <Modal
    open
    onClose={onClose}
    title={<span className="text-xl font-bold text-text tracking-tight">Couldn't load this form</span>}
    description={<span className="text-sm font-medium text-text-muted">Check your connection and try again.</span>}
    footer={
      <Button variant="primary" 
          onClick={onClose}
        >
          Close
        </Button>
    }
  >
    <div className="p-4 mt-2 rounded-2xl bg-surface-hover border border-border shadow-inner shadow-border/50 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <p className="text-sm leading-relaxed text-text-secondary font-medium">
        Close this and open the form again.
      </p>
    </div>
  </Modal>
);