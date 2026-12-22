import { createContext, useContext } from 'react';

/** Where the open tab puts its "+" button on a phone: the page header owns the spot, the tab's list owns the form. */
export const AddSlotContext = createContext<HTMLElement | null>(null);

export const useAddSlot = () => useContext(AddSlotContext);
