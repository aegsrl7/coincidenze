import { create } from 'zustand'
import { api } from '@/lib/api'
import type { SharedFile } from '@/types'

interface FilesState {
  files: SharedFile[]
  loading: boolean
  error: string | null
  fetchFiles: () => Promise<void>
  uploadFile: (file: File, note: string) => Promise<SharedFile>
  deleteFile: (id: string) => Promise<void>
}

export const useFilesStore = create<FilesState>((set, get) => ({
  files: [],
  loading: false,
  error: null,

  fetchFiles: async () => {
    set({ loading: true, error: null })
    try {
      set({ files: await api.getSharedFiles(), loading: false })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Errore', loading: false })
    }
  },

  uploadFile: async (file, note) => {
    const created = await api.uploadSharedFile(file, note)
    set({ files: [created, ...get().files] })
    return created
  },

  deleteFile: async (id) => {
    await api.deleteSharedFile(id)
    set({ files: get().files.filter((f) => f.id !== id) })
  },
}))
