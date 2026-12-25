import { createContext, useContext } from 'react'
export const GameInstanceContext = createContext<string | null>(null)
export function useGameInstance(fallback: string) { return useContext(GameInstanceContext) ?? fallback }

