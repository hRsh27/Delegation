// "Not now" on the alerts prompt or the home card hides both for a couple of days, then they ask again.
const DISMISS_KEY = 'tm-alerts-prompt-dismissed-at';
const DISMISS_DAYS = 2;

export const alertsPromptDismissed = () => {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60_000;
  } catch {
    return false;
  }
};

export const dismissAlertsPrompt = () => {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    void 0;
  }
};
