import { createContext, useContext } from 'react';

/** Opens the admin navigation drawer, for phone pages that draw their own header in place of the top bar. */
export const AdminMenuContext = createContext<(() => void) | null>(null);

export const useAdminMenu = () => useContext(AdminMenuContext);
