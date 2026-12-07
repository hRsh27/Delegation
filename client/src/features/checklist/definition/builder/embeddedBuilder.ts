import { createContext, useContext } from 'react';

export const EmbeddedBuilderContext = createContext(false);

export const useEmbeddedBuilder = () => useContext(EmbeddedBuilderContext);
