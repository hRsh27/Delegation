import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationApi } from '../../api/notifications';
import { disablePush, enablePush, isPushOnThisDevice, pushSupported, type EnablePushResult } from '../../lib/push';
import { appPushPlatform, appPushState, disableAppPush, enableAppPush } from '../../lib/nativePush';
import { handleQueryRetry, notifyError } from '../../lib/queryHelpers';

const PUSH_KEY = ['notifications', 'push-status'] as const;
const UNSUPPORTED = "This browser can't show alerts. On iPhone, add KaryaOS to the Home Screen first.";

const RESULT_TOAST: Record<EnablePushResult, { ok: boolean; text: string }> = {
  ok: { ok: true, text: 'Alerts are on for this device' },
  denied: { ok: false, text: 'Alerts are blocked for this site. Allow them in your browser or phone settings, then try again.' },
  'not-configured': { ok: false, text: 'Push is not switched on for this server yet. Ask an admin.' },
  unsupported: { ok: false, text: UNSUPPORTED },
  'no-worker': { ok: false, text: UNSUPPORTED },
  'subscribe-failed': { ok: false, text: "Couldn't turn on alerts on this browser. Reload the page and try again." },
  'bad-key': { ok: false, text: "Push isn't set up correctly on this server. Ask an admin to check the notification keys." },
};

const APP_DENIED = 'Alerts are blocked for KaryaOS. Allow notifications for the app in your phone settings, then try again.';

type DeviceState = { on: boolean; blocked: boolean };

export const usePushDevice = () => {
  const queryClient = useQueryClient();
  const [device, setDevice] = useState<DeviceState | null>(null);
  const [busy, setBusy] = useState(false);
  const status = useQuery({ queryKey: PUSH_KEY, queryFn: () => notificationApi.pushStatus().then((r) => r.data), retry: handleQueryRetry });
  const devices = status.data?.devices;
  // The store app rings through the phone's own push (with the alarm tone); browsers and older app builds use web push.
  const appPlatform = appPushPlatform();

  useEffect(() => {
    let live = true;
    const read: Promise<DeviceState> = appPlatform
      ? appPushState().then((s) => ({ on: s === 'on', blocked: s === 'blocked' }))
      : isPushOnThisDevice().then((on) => ({ on, blocked: pushSupported() && Notification.permission === 'denied' }));
    void read.catch(() => ({ on: false, blocked: false })).then((next) => { if (live) setDevice(next); });
    return () => { live = false; };
  }, [devices, appPlatform]);

  const turnOn = async (): Promise<{ ok: boolean; text: string }> => {
    if (!appPlatform) return RESULT_TOAST[await enablePush(status.data?.publicKey ?? null)];
    if (!status.data?.appPlatforms?.includes(appPlatform)) return RESULT_TOAST['not-configured'];
    return (await enableAppPush(appPlatform)) === 'ok' ? RESULT_TOAST.ok : { ok: false, text: APP_DENIED };
  };

  const toggle = async (on: boolean) => {
    setBusy(true);
    try {
      if (on) {
        const result = await turnOn();
        if (result.ok) setDevice({ on: true, blocked: false });
        (result.ok ? toast.success : toast.error)(result.text);
      } else {
        await (appPlatform ? disableAppPush() : disablePush());
        setDevice((d) => ({ on: false, blocked: d?.blocked ?? false }));
        toast.success('Alerts are off for this device');
      }
      await queryClient.invalidateQueries({ queryKey: PUSH_KEY });
    } catch (err) {
      notifyError(err, "Couldn't change that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const supported = !!appPlatform || pushSupported();
  const configured = appPlatform ? !!status.data?.appPlatforms?.includes(appPlatform) : status.data?.configured ?? false;
  const onDevice = device ? device.on : null;

  return {
    status,
    onDevice,
    busy,
    supported,
    configured,
    /** The switch can be turned: this device can show alerts and the server can send them. */
    canChange: supported && configured && !busy,
    canOffer: onDevice === false && supported && !device?.blocked && configured,
    toggle,
  };
};
