import type { AccessRequest } from '../../../api/accessRequests';

export const requesterName = (r: Pick<AccessRequest, 'firstName' | 'lastName'>) => [r.firstName, r.lastName].filter(Boolean).join(' ');

export const pendingHeading = (count: number) => `${count} ${count === 1 ? 'person is' : 'people are'} waiting for an account`;
