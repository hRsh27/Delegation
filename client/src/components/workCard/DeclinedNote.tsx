interface DeclinedNoteProps {
  reason: string;
  by?: string;
  oneLine?: boolean;
}

export const DeclinedNote = ({ reason, by, oneLine = false }: DeclinedNoteProps) => (
  <div className="rounded-lg bg-danger/10 px-2.5 py-1.5 t-meta text-danger">
    <p className={oneLine ? 'line-clamp-1 break-all' : 'line-clamp-2 break-words'}>
      <span className="font-semibold">Declined{by ? ` by ${by}` : ''}:</span> {reason}
    </p>
  </div>
);
