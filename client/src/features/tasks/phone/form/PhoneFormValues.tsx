import { LabelDisc } from '../../../../components/tagChip';
import type { Tag } from '../../../../api/tags';
import { PhoneAvatar } from '../PhoneAvatar';

const MAX_FACES = 3;

/** The faces, then "Karan +2". */
export const PeopleValue = ({ names }: { names: string[] }) => {
  const [first] = names;
  if (!first) return null;
  return (
    <>
      <span className="flex shrink-0 -space-x-1.5">
        {names.slice(0, MAX_FACES).map((name, i) => <PhoneAvatar key={i} name={name} size="sm" />)}
      </span>
      <span className="min-w-0 truncate">{names.length > 1 ? `${first.split(' ')[0]} +${names.length - 1}` : first}</span>
    </>
  );
};

/** The first name in a list, then how many more there are. */
const More = ({ count }: { count: number }) => (count > 0 ? <span className="shrink-0 tabular-nums text-text-muted">+{count}</span> : null);

export const TeamsValue = ({ names }: { names: string[] }) => (
  names.length ? <><span className="line-clamp-2 min-w-0 leading-snug">{names[0]}</span><More count={names.length - 1} /></> : null
);

export const LabelsValue = ({ tags }: { tags: Tag[] }) => {
  const [first] = tags;
  return first ? <><LabelDisc tag={first} /><span className="min-w-0 truncate">{first.name}</span><More count={tags.length - 1} /></> : null;
};
