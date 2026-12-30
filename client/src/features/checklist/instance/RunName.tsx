import { shortName } from '../shortName';

/** A checklist's name on a tile: the short one on a phone, the full one from sm up. */
export const RunName = ({ name, storeName }: { name: string; storeName?: string }) => {
  const short = shortName(name, storeName);
  if (short === name) return name;
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="max-sm:hidden">{name}</span>
    </>
  );
};
