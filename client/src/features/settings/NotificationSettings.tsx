import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SoundSettings } from './SoundSettings';
import { FormField, FormGroup, ToggleField } from '../../components/form';
import { TimePicker } from '../../components/timePicker';
import { InlineError } from '../../components/inlineError';
import { Skeleton } from '../../components/skeleton';
import { notificationApi, type NotificationPrefs } from '../../api/notifications';
import { usePushDevice } from '../notifications/usePushDevice';
import { deviceWord } from '../../lib/deviceWord';
import { handleQueryRetry, notifyError } from '../../lib/queryHelpers';

const PREFS_KEY = ['notifications', 'preferences'] as const;

export const NotificationSettings = () => {
  const queryClient = useQueryClient();
  const { status, onDevice, supported, configured: serverReady, canChange, toggle } = usePushDevice();
  const prefs = useQuery({ queryKey: PREFS_KEY, queryFn: () => notificationApi.getPreferences().then((r) => r.data), retry: handleQueryRetry });

  const save = useMutation({
    mutationFn: (next: NotificationPrefs) => notificationApi.savePreferences(next).then((r) => r.data),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: PREFS_KEY });
      const previous = queryClient.getQueryData<NotificationPrefs>(PREFS_KEY);
      queryClient.setQueryData(PREFS_KEY, next);
      return { previous };
    },
    onError: (err, _next, context) => {
      if (context?.previous) queryClient.setQueryData(PREFS_KEY, context.previous);
      notifyError(err, "Couldn't save that. Try again.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: PREFS_KEY }),
  });

  const p = prefs.data;
  const update = (patch: Partial<NotificationPrefs>) => { if (p) save.mutate({ ...p, ...patch }); };
  const quietOn = !!p?.quietStart && !!p?.quietEnd;
  const device = deviceWord();

  const pushNote = !supported
    ? "This browser can't show alerts. On an iPhone, add KaryaOS to the Home Screen first, then open it from there."
    : !serverReady && !status.isPending ? 'Alerts are not switched on for this server yet. An admin needs to finish the setup.' : undefined;
  /** Without both times there are no quiet hours, so clearing one turns them off. */
  const setQuiet = (patch: Partial<NotificationPrefs>) => update(Object.values(patch).every(Boolean) ? patch : { quietStart: null, quietEnd: null });

  return (
    <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-6">
      <div className="flex min-w-0 flex-col gap-5">
        {status.isError ? <InlineError message="Couldn't check the alerts on this device." onRetry={() => void status.refetch()} /> : (
          <FormGroup title={`This ${device}`} note={pushNote}>
            <ToggleField id="push-switch" label={`Alerts on this ${device}`} description="Also when the app is closed" checked={onDevice ?? false} disabled={!canChange} onChange={(on) => void toggle(on)} />
          </FormGroup>
        )}
        <SoundSettings />
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        {prefs.isPending && <Skeleton className="h-36 w-full rounded-2xl" />}
        {prefs.isError && !p && <InlineError message="Couldn't load your preferences." onRetry={() => void prefs.refetch()} />}
        {p && (
          <>
            <FormGroup title="Quiet hours" note="No messages on the lock screen in this time. You still see everything in the app.">
              <ToggleField id="quiet-switch" label="Mute at night" description="Late work still gets through" checked={quietOn} onChange={(on) => update(on ? { quietStart: '21:00', quietEnd: '08:00' } : { quietStart: null, quietEnd: null })} />
              {quietOn && <FormField label="From"><TimePicker label="From" value={p.quietStart ?? ''} onChange={(v) => setQuiet({ quietStart: v })} /></FormField>}
              {quietOn && <FormField label="Until"><TimePicker label="Until" value={p.quietEnd ?? ''} onChange={(v) => setQuiet({ quietEnd: v })} /></FormField>}
            </FormGroup>
            <FormGroup title="Morning">
              <ToggleField id="digest-switch" label="Morning summary" description="One message at 9 am, only when updates are waiting" checked={p.morningDigest} disabled={!serverReady} onChange={(on) => update({ morningDigest: on })} />
            </FormGroup>
          </>
        )}
      </div>
    </div>
  );
};
