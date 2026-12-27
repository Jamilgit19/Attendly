import { createContext, useContext } from 'react';
import { light } from './tokens';
export const Palette = createContext(light);
export const useTheme = () => useContext(Palette);
export * from './tokens';
