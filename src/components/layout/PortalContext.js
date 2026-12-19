import { createContext, useContext } from 'react';

/** Which portal (account, vendor, admin, ...) the current page belongs to. Set by the layout. */
export const PortalContext = createContext(null);

/** @returns {(import('../../app/portals').portals[string] & { key: string }) | null} */
export const usePortal = () => useContext(PortalContext);
