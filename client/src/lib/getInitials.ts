/** Joining words in a combined name ("Prince and Sheesh Ram") are not part of anyone's initials. */
const JOINERS = new Set(['and', '&', '+']);

export const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(part => part && !JOINERS.has(part.toLowerCase()))
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
