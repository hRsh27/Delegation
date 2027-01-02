import { Plus, Store } from 'lucide-react';
import { Button, Combobox, SmoothShow } from '../../../components';
import { RowGroup } from '../../../components/form';
import { FIELD_RING, ImportIssue } from '../../../components/importDialog';
import { AskRow, StepHead } from './UserImportParts';
import { peopleCount } from './userDisplay';
import { NO_STORE } from './userImportPlan';

export interface StoreText {
  text: string;
  value: string;
  guessed: boolean;
  count: number;
}

interface UserImportStoresProps {
  stores: readonly { id: string; name: string }[];
  /** Names in the file that are not a store here, and the store each one means. */
  texts: readonly StoreText[];
  onText: (text: string, storeId: string) => void;
  /** Opens the new store form with this name in it, for the people of `text`. */
  onCreate: (text: string, name: string) => void;
  /** For people without a store in the file. Null when there are none. */
  blank: { value: string; required: boolean; count: number; onChange: (storeId: string) => void } | null;
  /** The one the button at the bottom has just gone to. */
  asked: string | null;
}

/** Which of our stores each store name of the file means, or a new one made on the spot. */
export const UserImportStores = ({ stores, texts, onText, onCreate, blank, asked }: UserImportStoresProps) => {
  const options = stores.map((s) => ({ value: s.id, label: s.name }));
  return (
    <div className="flex flex-col gap-4">
      <StepHead title="Match stores" hint={texts.length ? 'These names are not in the app. Choose the store each one means, or create it.' : 'Your file does not say where these people work.'} />
      <RowGroup className="pr-4">
        {texts.map(({ text, value, guessed, count }) => (
          <AskRow key={text} ask={text} title={text} detail={peopleCount(count)}>
            <Combobox
              label={`Store for ${text}`}
              icon={Store}
              value={value}
              onChange={(id) => onText(text, id)}
              placeholder="Choose a store"
              options={[{ value: NO_STORE, label: 'No store' }, ...options]}
              onCreateNew={(name) => onCreate(text, name || text)}
              createNewLabel="New store"
              className={!value && asked === text ? FIELD_RING.fix : guessed ? FIELD_RING.check : undefined}
            />
            <SmoothShow show={guessed}><ImportIssue tone="check">We guessed this one. Please check it.</ImportIssue></SmoothShow>
            <SmoothShow show={!value || guessed}>
              <Button type="button" variant="outline" size="sm" onClick={() => onCreate(text, text)} className="h-auto min-h-9 w-full whitespace-normal pointer-coarse:min-h-11">
                <Plus aria-hidden />
                Create {text}
              </Button>
            </SmoothShow>
          </AskRow>
        ))}
        {blank && (
          <AskRow ask="" title={blank.required ? 'Everyone' : 'No store in the file'} detail={peopleCount(blank.count)}>
            <Combobox
              label="Store"
              icon={Store}
              value={blank.value}
              onChange={blank.onChange}
              placeholder="Choose a store"
              options={options}
              emptyOptionLabel={blank.required ? undefined : 'No store'}
              className={blank.required && !blank.value && asked === '' ? FIELD_RING.fix : undefined}
            />
          </AskRow>
        )}
      </RowGroup>
    </div>
  );
};
