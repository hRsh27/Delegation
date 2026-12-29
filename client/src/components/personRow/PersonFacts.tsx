import { BriefcaseBusiness, Shirt, Store, type LucideIcon } from 'lucide-react';

const Fact = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => (
  <span className="inline-flex min-w-0 items-start gap-1">
    <Icon size={14} className="mt-0.5 shrink-0 text-text-light" aria-hidden />
    <span className="min-w-0 break-words">{children}</span>
  </span>
);

interface PersonFactsProps {
  occupation?: string | null;
  store?: string | null;
  dressType?: string | null;
}

/** Who someone is, under their name: occupation, store and uniform, each with its small icon. */
export const PersonFacts = ({ occupation, store, dressType }: PersonFactsProps) =>
  occupation || store || dressType ? (
    <span className="flex flex-wrap gap-x-2.5 t-meta leading-snug text-text-muted">
      {occupation && <Fact icon={BriefcaseBusiness}>{occupation}</Fact>}
      {store && <Fact icon={Store}>{store}</Fact>}
      {dressType && <Fact icon={Shirt}>{dressType}</Fact>}
    </span>
  ) : null;
