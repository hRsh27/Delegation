/**
 * Notices read '"<name>" is open now. It closes at 6 PM.'. Lift the quoted name out as the title and keep the rest
 * as a short status, so a list of them does not read "Checklist is open" three times over.
 */
const QUOTED = /^"([^"]+)"\s*(.*)$/;
export const readNotice = (title: string, message: string): { title: string; detail: string } => {
  const match = QUOTED.exec(message.trim());
  if (!match) return { title, detail: message };
  const rest = match[2].replace(/^(is|was|has been)\s+/i, '').replace(/\.$/, '').trim();
  return { title: match[1], detail: rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title };
};
