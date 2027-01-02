import { ShieldAlert } from 'lucide-react';
import { FormInfo } from '../workPage/form/FormFields';
import { plural } from './leaveDisplay';

/** Very critical checklists, such as opening the shutter, that nobody else would do while this person is away. */
export const UncoveredNotice = ({ names, mine }: { names: readonly string[]; mine: boolean }) =>
  names.length > 0 && (
    <FormInfo icon={ShieldAlert}>
      <b>{plural(names.length, 'very critical checklist')} with nobody else on {names.length === 1 ? 'it' : 'them'}:</b> {names.join(', ')}. {mine ? 'Tell your team head who will do' : 'Pick someone to do'} {names.length === 1 ? 'it' : 'them'}.
    </FormInfo>
  );
