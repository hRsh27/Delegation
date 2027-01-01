import { useNavigate } from 'react-router';
import { SidePanel } from '../../sidePanel';
import { Button } from '../../button';
import { useNow } from '../../../lib/useNow';
import { QuickTodos } from './QuickTodos';
import { QuickTasks } from './QuickTasks';
import { QuickTickets } from './QuickTickets';
import { QuickChecklists } from './QuickChecklists';

export type QuickModule = '/tickets' | '/tasks' | '/todo' | '/checklists';

interface ModuleLook {
  title: string;
  openLabel: string;
  create: { to: string; label: string } | null;
}

const MODULES: Record<QuickModule, ModuleLook> = {
  '/tickets': { title: 'Tickets', openLabel: 'Open all tickets', create: { to: '/tickets?create=1', label: 'New ticket' } },
  '/tasks': { title: 'Delegations', openLabel: 'Open all delegations', create: { to: '/tasks?create=1', label: 'New delegation' } },
  '/todo': { title: 'To-do', openLabel: 'Open all to-dos', create: null },
  '/checklists': { title: 'Checklists', openLabel: 'Open all checklists', create: null },
};

interface QuickSheetProps {
  open: boolean;
  module: QuickModule;
  summary: string;
  onClose: () => void;
}

const QuickSheet = ({ open, module, summary, onClose }: QuickSheetProps) => {
  const now = useNow();
  const navigate = useNavigate();
  const go = (to: string) => {
    onClose();
    void navigate(to, { viewTransition: true });
  };
  const look = MODULES[module];
  const panel = { now, onClose };

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={look.title}
      description={summary || 'Nothing pending'}
      footer={(
        <>
          {look.create && <Button variant="outline" onClick={() => go(look.create!.to)}>{look.create.label}</Button>}
          <Button onClick={() => go(module)}>{look.openLabel}</Button>
        </>
      )}
    >
      {module === '/todo' && <QuickTodos {...panel} />}
      {module === '/tasks' && <QuickTasks {...panel} />}
      {module === '/tickets' && <QuickTickets {...panel} />}
      {module === '/checklists' && <QuickChecklists {...panel} />}
    </SidePanel>
  );
};

export default QuickSheet;
