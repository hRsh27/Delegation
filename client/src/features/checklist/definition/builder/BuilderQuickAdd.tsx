import { lazy, Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Building2, Store as StoreIcon, UserPlus, type LucideIcon } from 'lucide-react';
import { Button } from '../../../../components';
import { useAuth } from '../../../../context/AuthContext';
import type { Store } from '../../../../api/stores';
import type { Department } from '../../../../api/departments';
import type { AdminUser } from '../../../../api/admin';

const loadStoreForm = () => import('../../../admin/store/StoreForm');
const loadDepartmentForm = () => import('../../../admin/department/DepartmentForm');
const loadUserForm = () => import('../../../admin/users/UserForm');

const StoreForm = lazy(() => loadStoreForm().then((m) => ({ default: m.StoreForm })));
const DepartmentForm = lazy(() => loadDepartmentForm().then((m) => ({ default: m.DepartmentForm })));
const UserForm = lazy(() => loadUserForm().then((m) => ({ default: m.UserForm })));

export type QuickAddKind = 'store' | 'department' | 'person';

const KIND_META: Record<QuickAddKind, { label: string; icon: LucideIcon; roles: readonly string[]; load: () => Promise<unknown> }> = {
  store: { label: 'New store', icon: StoreIcon, roles: ['ADMIN', 'PC'], load: loadStoreForm },
  department: { label: 'New department', icon: Building2, roles: ['ADMIN', 'PC'], load: loadDepartmentForm },
  person: { label: 'New person', icon: UserPlus, roles: ['ADMIN'], load: loadUserForm },
};

interface BuilderQuickAddProps {
  kinds: QuickAddKind[];
  storeIds?: string[];
  onStoreCreated?: (store: Store) => void;
  onPersonCreated?: (person: AdminUser) => void;
}

export const BuilderQuickAdd = ({ kinds, storeIds = [], onStoreCreated, onPersonCreated }: BuilderQuickAddProps) => {
  const { user } = useAuth();
  const [open, setOpen] = useState<QuickAddKind | null>(null);
  const allowed = kinds.filter((kind) => !!user && KIND_META[kind].roles.includes(user.role));
  // Fetched before the tap, so the form rises at once instead of after a pause.
  useEffect(() => {
    kinds.forEach((kind) => {
      if (user && KIND_META[kind].roles.includes(user.role)) KIND_META[kind].load().catch(() => undefined);
    });
  }, [kinds, user]);
  if (!allowed.length) return null;

  const close = () => setOpen(null);
  const handleStore = (store: Store) => onStoreCreated?.(store);
  const handleDepartment = (department: Department) => {
    toast.info(`${department.name} is ready. Add people to it with New person.`);
  };
  const handlePerson = (person: AdminUser) => {
    if (person.storeId && storeIds.includes(person.storeId)) {
      onPersonCreated?.(person);
      return;
    }
    toast.info(`${person.firstName} was added, but works at another store. Add that store on the Schedule step to assign them.`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="hidden t-meta text-text-muted @lg/step:inline">Not in the list?</span>
      {allowed.map((kind) => {
        const { label, icon: Icon } = KIND_META[kind];
        return (
          <Button key={kind} type="button" variant="outline" size="sm" onClick={() => setOpen(kind)} className="pointer-coarse:min-h-11">
            <Icon size={16} aria-hidden />
            {label}
          </Button>
        );
      })}
      <Suspense fallback={null}>
        {open === 'store' && <StoreForm onClose={close} onCreated={handleStore} />}
        {open === 'department' && <DepartmentForm onClose={close} onCreated={handleDepartment} />}
        {open === 'person' && <UserForm onClose={close} onCreated={handlePerson} />}
      </Suspense>
    </div>
  );
};
