/** Who does the work next, as the raiser reads it: a named person (who may still have to claim it) or the team. */
export const nextStepLine = (assigneeName: string | null, assigneeMustClaim: boolean): string => {
  if (!assigneeName) return 'Anyone in the team can claim it now.';
  return assigneeMustClaim ? `It is given to ${assigneeName}. The clock starts when they claim it.` : `${assigneeName} is working on it.`;
};

/** What the heads read when an approved ticket is still not claimed. */
export const unclaimedHeadNotice = (title: string, waited: string, givenToSomeone: boolean, assigneeName: string | null): { title: string; message: string } =>
  givenToSomeone
    ? {
      title: `${assigneeName ?? 'They'} has not claimed it yet`,
      message: `"${title}" was given to ${assigneeName ?? 'them'} ${waited} ago and is still not claimed. Remind them, or give it to someone else.`,
    }
    : {
      title: 'Nobody has claimed this ticket',
      message: `"${title}" has been open to your team for ${waited}. Give it to someone so the work can start.`,
    };
