import { cn } from '@/lib/utils';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow, PhoneListSection } from '../../tasks/phone/PhoneListRow';
import { LATE_HEAD, RUN_STATUS } from '../review/runStatus';
import { headWaitText, type HeadWait } from './queueWork';

interface WithHeadsProps {
  heads: readonly HeadWait[];
  nameOf: (teamId: string) => string | undefined;
  onOpen: (teamId: string) => void;
}

/** Finished work that a team head has to approve before it comes here. */
export const WithHeads = ({ heads, nameOf, onOpen }: WithHeadsProps) => (
  heads.length === 0 ? null : (
    <PhoneListSection title="Still with the team head" count={heads.reduce((sum, { count }) => sum + count, 0)}>
      {heads.map((head) => {
        const name = nameOf(head.teamId);
        const late = head.late > 0;
        return (
          <PhoneListRow key={head.teamId} id={head.teamId} title={name ?? head.team} avatar={<PhoneAvatar name={name ?? head.team} status={late ? LATE_HEAD : RUN_STATUS.with_head} />} onOpen={() => onOpen(head.teamId)}>
            <span>{name && `${head.team} · `}<span className={cn(late && 'font-semibold text-alert dark:text-danger')}>{headWaitText(head)}</span></span>
          </PhoneListRow>
        );
      })}
    </PhoneListSection>
  )
);
