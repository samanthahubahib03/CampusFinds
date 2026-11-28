import { createContext, useContext } from 'react';

export const CATEGORIES = ['ID/Wallet', 'Gadgets', 'Tumbler/Personal', 'Others'];

export const ItemsContext = createContext(null);

export const useItems = () => useContext(ItemsContext);
