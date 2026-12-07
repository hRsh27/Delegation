import type { TagUsage } from '../../../api/tags';

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const isUnused = (tag: TagUsage) => tag.tickets + tag.tasks === 0;

export const usageText = (tag: TagUsage) =>
  [
    tag.tickets > 0 && plural(tag.tickets, 'ticket', 'tickets'),
    tag.tasks > 0 && plural(tag.tasks, 'delegation', 'delegations'),
  ].filter(Boolean).join(', ') || 'Not used';
