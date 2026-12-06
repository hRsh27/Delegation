import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationApi } from '../../api/notifications';
import { disablePush, enablePush, isPushOnThisDevice, pushSupported, type EnablePushResult } from '../../lib/push';
import { handleQueryRetry, notifyError } from '../../lib/queryHelpers';

const PUSH_KEY = ['notifications', 'push-status'] as const;
const UNSUPPORTED = "This browser can't show alerts. On iPhone, add KaryaOS to the Home Screen first.";

const RESULT_TOAST: Record<EnablePushResult, { ok: boolean; text: string }> = {
  ok: { ok: true, text: 'Alerts are on for this device' },
  denied: { ok: false, text: 'Alerts are blocked for this site. Allow them in your browser or phone settings, then try again.' },
  'not-configured': { ok: false, text: 'Push is not switched on for this server yet. Ask an admin.' },
  unsupported: { ok: false, text: UNSUPPORTED },
  'no-worker': { ok: false, text: UNSUPPORTED },
};

export const usePushDevice = () => {
  const queryClient = useQueryClient();
  const [onDevice, setOnDevice] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const status = useQuery({ queryKey: PUSH_KEY, queryFn: () => notificationApi.pushStatus().then((r) => r.data), retry: handleQueryRetry });
  const devices = status.data?.devices;

  useEffect(() => {
    void isPushOnThisDevice().then(setOnDevice);
  }, [devices]);

  const toggle = async (on: boolean) => {
    setBusy(true);
    try {
      if (on) {
        const result = RESULT_TOAST[await enablePush(status.data?.publicKey ?? null)];
        if (result.ok) setOnDevice(true);
        (result.ok ? toast.success : toast.error)(result.text);
      } else {
        await disablePush();
        setOnDevice(false);
        toast.success('Alerts are off for this device');
      }
      await queryClient.invalidateQueries({ queryKey: PUSH_KEY });
    } catch (err) {
      notifyError(err, "Couldn't change that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const supported = pushSupported();
  const blocked = supported && Notification.permission === 'denied';
  const configured = status.data?.configured ?? false;

  return {
    status,
    onDevice,
    busy,
    supported,
    configured,
    canOffer: onDevice === false && supported && !blocked && configured,
    toggle,
  };
};
