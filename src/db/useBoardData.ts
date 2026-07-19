import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import type { Category, Symbol } from './types';
import { listCategories, listSymbols } from './repository';

interface BoardData {
  categories: Category[];
  symbols: Symbol[];
  loading: boolean;
  reload: () => Promise<void>;
}

export function useBoardData(): BoardData {
  const db = useSQLiteContext();
  const [categories, setCategories] = useState<Category[]>([]);
  const [symbols, setSymbols] = useState<Symbol[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const [nextCategories, nextSymbols] = await Promise.all([listCategories(db), listSymbols(db)]);
    setCategories(nextCategories);
    setSymbols(nextSymbols);
    setLoading(false);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { categories, symbols, loading, reload };
}
