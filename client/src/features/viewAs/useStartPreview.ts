import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { viewAsStore } from '../../lib/viewAsStore';

export const useStartPreview = () => {
  const { startViewAs } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [busyId, setBusyId] = useState<string | null>(null);

  const start = async (userId: string): Promise<boolean> => {
    setBusyId(userId);
    try {
      await startViewAs(userId);
      viewAsStore.setOpenedOn(`${pathname}${search}`);
      void navigate('/', { replace: true });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't start the preview. Try again.");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return { start, busyId };
};
