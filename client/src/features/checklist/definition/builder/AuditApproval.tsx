import { Camera, ClipboardCheck, Undo2 } from 'lucide-react';
import { BuilderSection } from './BuilderSection';
import { STEPS } from './builderModel';
import { SummaryLine } from './SummaryList';

/** Stands in for the approval step of an audit, which finishes on its marks unless something is missing. */
export const AuditApproval = () => (
  <BuilderSection title="Approval only if something is missing" icon={ClipboardCheck} tone={STEPS[3].tone}>
    <ul className="flex flex-col gap-3">
      <SummaryLine icon={ClipboardCheck}>An audit finishes when it is sent in, and its marks are final. If a team check finds something missing on anyone, it goes to the department head for approval first, or to PC if there is no head.</SummaryLine>
      <SummaryLine icon={Camera}>Photos can be added after the answer, but it can’t be sent in until every required photo is there.</SummaryLine>
      <SummaryLine icon={Undo2}>Whoever sent it in can change answers for 30 minutes.</SummaryLine>
    </ul>
  </BuilderSection>
);
