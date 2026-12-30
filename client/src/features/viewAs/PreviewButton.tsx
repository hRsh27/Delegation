import { lazy, Suspense, useState } from 'react';
import { Eye } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ViewAsPicker = lazy(() => import('./ViewAsPicker').then((m) => ({ default: m.ViewAsPicker })));

/** The eye in the top bar that opens the app as someone else. Only Admin and PC have it, and not while they are previewing. */
export const PreviewButton = ({ className }: { className: string }) => {
  const { canPreview, isPreviewing } = useAuth();
  const [picking, setPicking] = useState(false);
  if (!canPreview || isPreviewing) return null;

  return (
    <>
      <button type="button" onClick={() => setPicking(true)} className={className} title="Preview the app as someone else" aria-label="Preview as a person">
        <Eye size={16} aria-hidden />
      </button>
      {picking && (
        <Suspense fallback={null}>
          <ViewAsPicker onClose={() => setPicking(false)} />
        </Suspense>
      )}
    </>
  );
};
