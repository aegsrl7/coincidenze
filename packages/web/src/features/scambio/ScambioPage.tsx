import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { AlertCircle, Download, ExternalLink, FileText, Image as ImageIcon, Loader2, Search, Trash2, Upload } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { api } from '@/lib/api'
import { useFilesStore } from '@/stores/filesStore'
import { useAuthStore, useCan } from '@/stores/authStore'
import { fmtWhen } from '@/features/spunti/tree'
import type { SharedFile } from '@/types'

const MAX_MB = 50
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,application/pdf,image/jpeg,image/png,image/webp,image/gif,image/heic'
const ALLOWED = /\.(pdf|jpe?g|png|webp|gif|heic|heif)$/i

type Kind = 'all' | 'pdf' | 'image'
const KINDS: { key: Kind; label: string }[] = [
  { key: 'all', label: 'Tutti' },
  { key: 'pdf', label: 'PDF' },
  { key: 'image', label: 'Immagini' },
]
const isPdf = (f: SharedFile) => f.mime === 'application/pdf'

function fmtSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

/** Anteprima dell'immagine; PDF e formati che il browser non mostra (HEIC) hanno l'icona */
function Thumb({ file }: { file: SharedFile }) {
  const [failed, setFailed] = useState(false)
  const box = 'h-14 w-14 shrink-0 rounded-lg border border-navy/10 bg-white overflow-hidden flex items-center justify-center'
  if (isPdf(file) || failed) {
    const Icon = isPdf(file) ? FileText : ImageIcon
    return <div className={box}><Icon className="h-6 w-6 text-navy/60" /></div>
  }
  return (
    <div className={box}>
      <img src={api.sharedFileUrl(file.id)} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
    </div>
  )
}

const actionCls = 'inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-navy/5 hover:text-navy'

/** PDF e immagini da scambiare tra organizzazione e agenzia: un solo elenco, per tutti. */
export function ScambioPage() {
  const { files, loading, error, fetchFiles, uploadFile, deleteFile } = useFilesStore()
  const canUpload = useCan('scambio.edit')
  const canDeleteAny = useCan('scambio.delete')
  const me = useAuthStore((s) => s.user)
  const inputRef = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const [uploading, setUploading] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const [toDelete, setToDelete] = useState<SharedFile | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { fetchFiles() }, [fetchFiles])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return files.filter((f) =>
      (kind === 'all' || (kind === 'pdf') === isPdf(f)) &&
      (!q || f.name.toLowerCase().includes(q) || f.note.toLowerCase().includes(q)))
  }, [files, query, kind])

  // Uno alla volta: un file che non passa non ferma gli altri
  const upload = async (list: FileList | File[]) => {
    const errors: string[] = []
    for (const file of Array.from(list)) {
      if (!ALLOWED.test(file.name)) {
        errors.push(`${file.name}: si possono caricare solo PDF e immagini`)
      } else if (file.size > MAX_MB * 1024 * 1024) {
        errors.push(`${file.name}: supera i ${MAX_MB} MB`)
      } else {
        setUploading(file.name)
        try {
          await uploadFile(file, note)
        } catch (e) {
          errors.push(`${file.name}: ${e instanceof Error ? e.message : 'non caricato'}`)
        }
      }
    }
    setUploading(null)
    setProblems(errors)
    if (errors.length === 0) setNote('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files.length && !uploading) void upload(e.dataTransfer.files)
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteFile(toDelete.id)
      setProblems([])
    } catch (e) {
      setProblems([`${toDelete.name}: ${e instanceof Error ? e.message : 'non eliminato'}`])
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl">
      <p className="text-sm text-ink-muted mb-4">
        PDF e immagini da scambiare tra l'organizzazione e l'agenzia. Li vede solo chi ha accesso a questa sezione.
      </p>

      {canUpload && (
        <section className="mb-6 space-y-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Nota per chi riceve il file (facoltativa)" aria-label="Nota per chi riceve il file" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            disabled={!!uploading}
            className={`w-full rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${dragging ? 'border-viola bg-viola/5' : 'border-navy/20 bg-white/60 hover:bg-white'} disabled:opacity-70`}
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2 text-sm text-navy min-w-0">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span className="truncate">Sto caricando {uploading}</span>
              </span>
            ) : (
              <>
                <Upload className="h-5 w-5 mx-auto text-navy/60 mb-1.5" />
                <span className="block text-sm font-medium text-navy">Scegli i file o trascinali qui</span>
                <span className="block text-xs text-ink-muted mt-0.5">PDF e immagini, fino a {MAX_MB} MB l'uno</span>
              </>
            )}
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            data-testid="scambio-input"
            onChange={(e) => e.target.files?.length && void upload(e.target.files)}
          />
          {problems.length > 0 && (
            <ul role="alert" className="space-y-1">
              {problems.map((p) => (
                <li key={p} className="flex items-start gap-1.5 text-sm text-bordeaux break-words">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="min-w-0">{p}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-[12rem]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca per nome o nota" aria-label="Cerca per nome o nota" className="pl-8" />
          </div>
          <div className="flex gap-1" role="group" aria-label="Filtra per tipo">
            {KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                aria-pressed={kind === k.key}
                onClick={() => setKind(k.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${kind === k.key ? 'bg-navy text-white' : 'bg-white/70 text-navy hover:bg-white'}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-bordeaux mb-3">{error}</p>}
      {loading && files.length === 0 ? (
        <Loader2 className="h-5 w-5 animate-spin text-navy/40" />
      ) : files.length === 0 ? (
        !error && <p className="text-sm text-ink-muted">Ancora nessun file.</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-ink-muted">Nessun file corrisponde alla ricerca.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-xl border border-navy/10 bg-white/60 p-2.5">
              <Thumb file={f} />
              <div className="min-w-0 flex-1">
                <a href={api.sharedFileUrl(f.id)} target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-navy hover:underline break-words">{f.name}</a>
                {f.note && <p className="text-xs text-ink-light mt-0.5 break-words">{f.note}</p>}
                <p className="text-[11px] text-ink-muted mt-0.5">{fmtSize(f.size)} · {f.uploaded_by_name ?? 'Utente rimosso'} · {fmtWhen(f.created_at)}</p>
              </div>
              <div className="flex shrink-0">
                <a href={api.sharedFileUrl(f.id)} target="_blank" rel="noopener noreferrer" aria-label={`Apri ${f.name}`} title="Apri" className={`${actionCls} hidden sm:inline-flex`}>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a href={api.sharedFileUrl(f.id, true)} aria-label={`Scarica ${f.name}`} title="Scarica" className={actionCls}>
                  <Download className="h-4 w-4" />
                </a>
                {(f.uploaded_by === me?.id || canDeleteAny) && (
                  <button type="button" onClick={() => setToDelete(f)} aria-label={`Elimina ${f.name}`} title="Elimina" className={`${actionCls} hover:bg-bordeaux/10 hover:text-bordeaux`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminare il file?"
        message={toDelete ? `${toDelete.name} sparisce per tutti e non si può recuperare.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  )
}
