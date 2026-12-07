import { useState } from 'react';
import { List, ShieldQuestion } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { CustomRoleList } from './CustomRoleList';
import { AccessSimulatorPanel } from '../accessSimulator/AccessSimulatorPanel';

type SubTab = 'manage' | 'guide';

export const RolesPage = () => {
  const [tab, setTab] = useState<SubTab>('manage');

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as SubTab)} className="gap-4">
      <TabsList className="h-auto w-full rounded-full p-1 sm:w-fit">
        <TabsTrigger value="manage" className="min-h-10 flex-1 gap-1.5 rounded-full px-3.5 sm:min-h-8 sm:flex-none">
          <List size={14} aria-hidden />
          <span className="max-sm:hidden">Manage roles</span>
          <span className="sm:hidden">Roles</span>
        </TabsTrigger>
        <TabsTrigger value="guide" className="min-h-10 flex-1 gap-1.5 rounded-full px-3.5 sm:min-h-8 sm:flex-none">
          <ShieldQuestion size={14} aria-hidden />
          <span className="max-sm:hidden">Access guide</span>
          <span className="sm:hidden">Guide</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="manage">
        <CustomRoleList />
      </TabsContent>
      <TabsContent value="guide">
        <AccessSimulatorPanel />
      </TabsContent>
    </Tabs>
  );
};
