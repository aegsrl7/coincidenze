import { Hono } from 'hono'
import type { Env } from '../index'
import { deny } from '../middleware/auth'
import { can } from '../lib/session'

/**
 * Scambio file tra organizzazione e agenzia. Lettura con scambio.view, caricamento con scambio.edit
 * (middleware in index.ts). Ognuno elimina i propri file, quelli degli altri con scambio.delete.
 * A differenza di /api/media-file i file sono privati: si servono solo da qui, dopo il controllo.
 */
export const filesRoutes = new Hono<Env>()

export const SHARED_PREFIX = 'scambio/'
export const MAX_FILE_BYTES = 50 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
}

// Il tipo viene dai primi byte del file, mai da quello che dichiara il browser
function sniffMime(b: Uint8Array): string | null {
  if (b.length < 12) return null
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  if (ascii(0, 5) === '%PDF-') return 'application/pdf'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (ascii(0, 3) === 'GIF') return 'image/gif'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (ascii(4, 8) === 'ftyp' && ['heic', 'heix', 'hevc', 'mif1', 'msf1'].includes(ascii(8, 12))) return 'image/heic'
  return null
}

function cleanName(input: string | undefined, ext: string): string {
  // Solo il nome, senza percorsi né caratteri di controllo
  const base = (input ?? '').split(/[/\\]/).pop()!.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 200)
  return base || `file.${ext}`
}

const SELECT_FILE = `
  SELECT f.id, f.name, f.note, f.mime, f.size, f.uploaded_by, f.created_at, u.name AS uploaded_by_name
  FROM shared_files f
  LEFT JOIN users u ON u.id = f.uploaded_by`

// GET / — tutti i file, i più recenti prima
filesRoutes.get('/', async (c) => {
  const { results } = await c.env.DB
    .prepare(`${SELECT_FILE} ORDER BY f.created_at DESC, f.name`)
    .all()
  return c.json(results ?? [])
})

// POST /?name=&note= — il corpo è il file, senza multipart: così resta in memoria una volta sola
filesRoutes.post('/', async (c) => {
  const tooBig = () => c.json({ error: `File troppo grande (max ${MAX_FILE_BYTES / 1024 / 1024} MB)` }, 413)
  if (Number(c.req.header('content-length') ?? 0) > MAX_FILE_BYTES) return tooBig()
  const buffer = await c.req.arrayBuffer()
  if (buffer.byteLength === 0) return c.json({ error: 'File vuoto' }, 400)
  if (buffer.byteLength > MAX_FILE_BYTES) return tooBig()

  const mime = sniffMime(new Uint8Array(buffer.slice(0, 16)))
  if (!mime) return c.json({ error: 'Tipo di file non consentito. Accettati: PDF, JPG, PNG, WEBP, GIF, HEIC.' }, 415)

  const id = crypto.randomUUID()
  const key = `${SHARED_PREFIX}${id}.${EXTENSIONS[mime]}`
  await c.env.MEDIA_BUCKET.put(key, buffer, { httpMetadata: { contentType: mime } })
  try {
    await c.env.DB
      .prepare('INSERT INTO shared_files (id, name, note, mime, size, r2_key, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, cleanName(c.req.query('name'), EXTENSIONS[mime]), (c.req.query('note') ?? '').trim().slice(0, 500),
        mime, buffer.byteLength, key, c.get('user')!.id)
      .run()
  } catch (e) {
    await c.env.MEDIA_BUCKET.delete(key) // niente file orfani in R2
    throw e
  }
  return c.json(await c.env.DB.prepare(`${SELECT_FILE} WHERE f.id = ?`).bind(id).first(), 201)
})

// GET /:id/content[?download=1] — il file, con il permesso controllato dal middleware
filesRoutes.get('/:id/content', async (c) => {
  const row = await c.env.DB
    .prepare('SELECT name, mime, r2_key FROM shared_files WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{ name: string; mime: string; r2_key: string }>()
  const object = row && (await c.env.MEDIA_BUCKET.get(row.r2_key))
  if (!row || !object) return c.json({ error: 'File non trovato' }, 404)

  const ascii = row.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  const disposition = c.req.query('download') ? 'attachment' : 'inline'
  return new Response(object.body, {
    headers: {
      'Content-Type': row.mime,
      'Content-Disposition': `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  })
})

// DELETE /:id — i propri file, o tutti con scambio.delete
filesRoutes.delete('/:id', async (c) => {
  const row = await c.env.DB
    .prepare('SELECT uploaded_by, r2_key FROM shared_files WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{ uploaded_by: string | null; r2_key: string }>()
  if (!row) return c.json({ error: 'File non trovato' }, 404)
  if (row.uploaded_by !== c.get('user')!.id && !can(c, 'scambio.delete')) return deny(c)
  await c.env.DB.prepare('DELETE FROM shared_files WHERE id = ?').bind(c.req.param('id')).run()
  await c.env.MEDIA_BUCKET.delete(row.r2_key)
  return c.json({ ok: true })
})
