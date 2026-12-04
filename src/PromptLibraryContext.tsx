import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { LibraryImage } from './asset-library';
import type { Locale } from './i18n';
import { useSavedPrompts } from './useSavedPrompts';
import { useEventHandlers } from './useEventHandlers';

type PromptLibraryAssets = {
  uploads: LibraryImage[];
  onUpload: (image: LibraryImage) => void;
  locale: Locale;
};
const PromptLibraryContext = createContext<(PromptLibraryAssets & ReturnType<typeof useSavedPrompts>) | null>(null);

export function PromptLibraryProvider({ children, uploads, onUpload, locale }: PromptLibraryAssets & { children: ReactNode }) {
  const library = useSavedPrompts();
  const actions = useEventHandlers({ onUpload });
  // Camera updates must not broadcast an unchanged library to every node.
  const value = useMemo(() => ({ uploads, locale, ...actions, ...library }), [uploads, locale, actions, library]);
  return <PromptLibraryContext.Provider value={value}>{children}</PromptLibraryContext.Provider>;
}

export function usePromptLibrary() {
  const library = useContext(PromptLibraryContext);
  if (!library) throw new Error('PromptTools requires PromptLibraryProvider');
  return library;
}
