import { create } from 'zustand'

export type Page = 'explore' | 'builder' | 'library'
export type Difficulty = 'beginner' | 'advanced'

type AtlasState = {
  page: Page
  applicationId: string
  difficulty: Difficulty
  darkMode: boolean
  setPage: (page: Page) => void
  setApplicationId: (id: string) => void
  setDifficulty: (difficulty: Difficulty) => void
  toggleTheme: () => void
}

export const useAtlasStore = create<AtlasState>((set) => ({
  page: 'explore',
  applicationId: 'commerce',
  difficulty: 'beginner',
  darkMode: true,
  setPage: (page) => set({ page }),
  setApplicationId: (applicationId) => set({ applicationId }),
  setDifficulty: (difficulty) => set({ difficulty }),
  toggleTheme: () => set((state) => ({ darkMode: !state.darkMode })),
}))
