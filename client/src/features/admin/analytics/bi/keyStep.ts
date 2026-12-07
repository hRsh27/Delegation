export type KeySteps = Partial<Record<string, number>>;

export const nextFocusIndex = (key: string, at: number, count: number, steps: KeySteps): number | undefined => {
  const last = count - 1;
  const jumps: KeySteps = { Home: 0, End: last };
  const jump = jumps[key];
  if (jump !== undefined) return jump;
  const step = steps[key];
  return step === undefined ? undefined : Math.min(last, Math.max(0, at + step));
};
