import type { Role } from '../../../api/auth';

export interface AnswerRights {
  readonly anyRun: boolean;
  readonly liveWhileReviewing: boolean;
  readonly whenApproved: boolean;
  readonly unanswer: boolean;
  readonly photoTools: boolean;
}

const NONE: AnswerRights = {
  anyRun: false,
  liveWhileReviewing: false,
  whenApproved: false,
  unanswer: false,
  photoTools: false,
};

const BY_ROLE: Readonly<Partial<Record<Role, AnswerRights>>> = {
  ADMIN: { anyRun: true, liveWhileReviewing: true, whenApproved: true, unanswer: true, photoTools: true },
  PC: { anyRun: true, liveWhileReviewing: true, whenApproved: false, unanswer: false, photoTools: true },
};

export const answerRightsOf = (role: Role | string | null | undefined): AnswerRights =>
  BY_ROLE[role as Role] ?? NONE;
