import { useIsPhone } from '../../../lib/useMediaQuery';
import { DepartmentsPicker } from '../../departments/DepartmentsPicker';
import { PhoneFormRow } from '../../tasks/phone/form/PhoneFormRow';
import { FormBlock, FormRows } from '../../workPage/form/FormFields';

interface TeamsFieldProps {
  label: string;
  selected: string[];
  onChange: (ids: string[]) => void;
}

export const TeamsField = ({ label, selected, onChange }: TeamsFieldProps) => {
  const isPhone = useIsPhone();
  if (!isPhone) return <FormBlock label={label}><DepartmentsPicker title={label} selected={selected} onChange={onChange} /></FormBlock>;
  return (
    <FormRows>
      <DepartmentsPicker
        title={label}
        selected={selected}
        onChange={onChange}
        trigger={(names) => <PhoneFormRow label={label} value={names.length > 0 && <span className="line-clamp-2 min-w-0 leading-snug">{names.join(', ')}</span>} />}
      />
    </FormRows>
  );
};
