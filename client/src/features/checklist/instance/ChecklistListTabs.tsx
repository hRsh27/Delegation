import { useNavigate, useSearchParams } from 'react-router';
import { Globe2, User, Users } from 'lucide-react';
import { SlidingTabs, type SlidingTabOption } from '../../../components';
import { useAuth } from '../../../context/AuthContext';
import type { Role } from '../../../api/auth';
import { CADENCE_PARAM, CADENCE_TABS, isCadenceTab, type CadenceTab } from './useCadenceTab';

// The two tab rows at the top of the checklist lists, modelled on Delegation's "Overall / My own" scope tabs and the
// dashboard's "My own / My team": who the checklists belong to, then how often they repeat, with audits last.

type ScopeTab = 'mine' | 'team';

/** Roles that also see the team list (/checklists/team), as its route guard allows. */
const TEAM_ROLES: readonly Role[] = ['ADMIN', 'PC', 'MANAGER', 'SENIOR', 'APPROVAL_MANAGER'];
const ORG_WIDE_ROLES: readonly Role[] = ['ADMIN', 'PC'];
const SCOPE_PATH: Record<ScopeTab, string> = { mine: '/checklists', team: '/checklists/team' };

export const ChecklistCadenceTabs = ({ value, onChange, className }: { value: CadenceTab; onChange: (next: CadenceTab) => void; className?: string }) => (
  <SlidingTabs label="Which checklists" pressed size="sm" fill="phone" options={CADENCE_TABS} value={value} onChange={onChange} className={className} />
);

/** My own / My team (Overall for Admin and PC). Renders nothing for people who only have their own checklists. */
export const ChecklistScopeTabs = ({ current, className }: { current: ScopeTab; className?: string }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  if (!user || !TEAM_ROLES.includes(user.role)) return null;
  const orgWide = ORG_WIDE_ROLES.includes(user.role);
  const options: readonly SlidingTabOption<ScopeTab>[] = [
    { value: 'mine', label: 'My own', icon: User },
    { value: 'team', label: orgWide ? 'Overall' : 'My team', icon: orgWide ? Globe2 : Users },
  ];
  const go = (next: ScopeTab) => {
    if (next === current) return;
    const cadence = params.get(CADENCE_PARAM);
    navigate(`${SCOPE_PATH[next]}${isCadenceTab(cadence) && cadence !== 'ALL' ? `?${CADENCE_PARAM}=${cadence}` : ''}`, { viewTransition: true });
  };
  return <SlidingTabs label="Whose checklists" pressed size="sm" fill="phone" options={options} value={current} onChange={go} className={className} />;
};
