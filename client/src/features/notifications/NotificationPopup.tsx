import { X } from 'lucide-react';
import { Button } from '../../components';
import { NotificationTile } from './NotificationTile';

interface NotificationPopupProps {
  /** The kind of the newest one, for the tile. */
  type: string;
  title: string;
  message?: string;
  /** Left out when there is nothing to open. */
  open?: { label: string; onClick: () => void };
  onLater: () => void;
  /** Also shows a cross, for a mouse. */
  withClose: boolean;
}

/** A notification that arrives while the app is open, as the inside of a toast, which brings the floating card. */
export const NotificationPopup = ({ type, title, message, open, onLater, withClose }: NotificationPopupProps) => (
  <section className="flex w-full flex-col gap-3 font-normal text-text">
    <div className="flex items-start gap-3">
      <NotificationTile type={type} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="line-clamp-2 t-card font-display font-semibold break-words">{title}</h2>
        {message && <p className="line-clamp-2 text-sm leading-snug break-words text-text-secondary">{message}</p>}
      </div>
      <span className="t-meta text-text-muted">Now</span>
      {withClose && (
        <button type="button" onClick={onLater} aria-label="Close" className="-mt-1.5 -mr-1.5 -ml-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
    <div className="flex gap-2 *:flex-1">
      <Button size="sm" variant="outline" onClick={onLater} className="pointer-coarse:h-11">Later</Button>
      {open && <Button size="sm" onClick={open.onClick} className="pointer-coarse:h-11">{open.label}</Button>}
    </div>
  </section>
);
