import type { ReactNode } from 'react';
import { AppPlatformContext, type AppPlatformContextValue } from './appPlatformContextDef';

interface AppPlatformProviderProps {
  value: AppPlatformContextValue;
  children: ReactNode;
}

export function AppPlatformProvider({ value, children }: AppPlatformProviderProps) {
  return <AppPlatformContext.Provider value={value}>{children}</AppPlatformContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components -- co-export hook per PROJECT.md § 3 contract
export { useAppPlatform, type AppPlatformContextValue } from './appPlatformContextDef';
