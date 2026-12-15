import { notifyMany } from './notificationCore.js';

export const notifyTodoDueSoon = async (todo: { id: string; userId: string; text: string; minutesLeft: number; dueAt: string }) =>
  notifyMany([todo.userId], {
    type: 'TODO_DUE_SOON',
    title: 'To-do due soon',
    message: `"${todo.text}" is due at ${todo.dueAt}, in about ${todo.minutesLeft} min.`,
  });

export const notifyTodoOverdue = async (todo: { id: string; userId: string; text: string }) =>
  notifyMany([todo.userId], {
    type: 'TODO_OVERDUE',
    title: 'To-do overdue',
    message: `"${todo.text}" has passed its due time and is not done yet.`,
  });
