import { createContext, useContext } from 'react';

export const WearablesContext = createContext(null);

export function useWearables() {
  return useContext(WearablesContext);
}
