const PAGE_LABELS: { pattern: RegExp; label: string; phoneLabel?: string }[] = [
  { pattern: /^\/$/, label: 'Home' },
  { pattern: /^\/tasks\/smart/, label: 'Smart delegations' },
  { pattern: /^\/tasks\/team/, label: 'Team delegations' },
  { pattern: /^\/tasks\/draft/, label: 'Draft delegations' },
  { pattern: /^\/tasks\/archived/, label: 'Archived delegations' },
  { pattern: /^\/tasks/, label: 'Delegations' },
  { pattern: /^\/tickets\/approvals/, label: 'Team approvals' },
  { pattern: /^\/tickets\/turnaround/, label: 'Tickets', phoneLabel: 'Ticket speed' },
  { pattern: /^\/tickets/, label: 'Tickets' },
  { pattern: /^\/todo/, label: 'To-do' },
  { pattern: /^\/work/, label: 'Work list' },
  { pattern: /^\/events/, label: 'Events' },
  { pattern: /^\/checklists\/team/, label: 'Team checklists' },
  { pattern: /^\/checklists\/audit-history/, label: 'Audit history' },
  { pattern: /^\/checklists\/history/, label: 'Checklist history' },
  { pattern: /^\/checklists\/approvals/, label: 'Approvals' },
  { pattern: /^\/checklists\/weekly/, label: 'Checklist report' },
  { pattern: /^\/checklists/, label: 'Checklists' },
  { pattern: /^\/projects/, label: 'Projects' },
  { pattern: /^\/leave/, label: 'Leave and holidays', phoneLabel: 'Leave' },
  { pattern: /^\/notifications/, label: 'Notifications' },
  { pattern: /^\/calendar/, label: 'Calendar' },
  { pattern: /^\/settings/, label: 'Settings' },
  { pattern: /^\/analytics/, label: 'Analytics' },
  { pattern: /^\/verify/, label: 'Verification queue' },
  { pattern: /^\/team\/fill/, label: 'Checklist fill' },
  { pattern: /^\/team\/bi(\/|$)/, label: 'Team BI' },
  { pattern: /^\/team/, label: 'Team overview' },
  { pattern: /^\/admin\/owner/, label: 'Owner view' },
  { pattern: /^\/admin\/?$/, label: 'Overview' },
  { pattern: /^\/admin\/bi(\/|$)/, label: 'BI dashboard' },
  { pattern: /^\/admin\/(scores|data-check)/, label: 'Scores' },
  { pattern: /^\/admin\/reports\/checklists/, label: 'Checklist submissions' },
  { pattern: /^\/admin/, label: 'Admin' },
];

const findPage = (pathname: string) => PAGE_LABELS.find((p) => p.pattern.test(pathname));

export const getPageLabel = (pathname: string): string | undefined => findPage(pathname)?.label;

export const getPhonePageLabel = (pathname: string): string | undefined => findPage(pathname)?.phoneLabel ?? findPage(pathname)?.label;
