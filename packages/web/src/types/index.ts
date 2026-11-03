// Categorie evento
export type EventCategory =
  | 'scrittura'
  | 'teatro'
  | 'fotografia'
  | 'pittura'
  | 'scultura'
  | 'grafica'
  | 'musica'
  | 'video'
  | 'video-ai'
  | 'vino'
  | 'cucina'
  | 'auto-epoca'
  | 'libri'
  | 'espositori'

export type MacroCategory = 'arte' | 'musica' | 'video' | 'vino' | 'cucina' | 'auto-epoca' | 'libri'

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  scrittura: 'Scrittura',
  teatro: 'Teatro',
  fotografia: 'Fotografia',
  pittura: 'Pittura',
  scultura: 'Scultura',
  grafica: 'Grafica',
  musica: 'Musica',
  video: 'Proiezioni Video',
  'video-ai': 'Video AI',
  vino: 'Vino',
  cucina: 'Cucina',
  'auto-epoca': 'Auto d\'Epoca',
  libri: 'Libri',
  espositori: 'Espositori',
}

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  scrittura: '#6B3FA0',
  teatro: '#8B2252',
  fotografia: '#2C3E6B',
  pittura: '#B8860B',
  scultura: '#5F6B4E',
  grafica: '#C4697C',
  musica: '#D4A017',
  video: '#4A7C8F',
  'video-ai': '#00ACC1',
  vino: '#722F37',
  cucina: '#8B4513',
  'auto-epoca': '#4A4A4A',
  libri: '#2C6B4F',
  espositori: '#A0522D',
}

export const MACRO_TO_CATEGORIES: Record<MacroCategory, EventCategory[]> = {
  arte: ['scrittura', 'teatro', 'fotografia', 'pittura', 'scultura', 'grafica'],
  musica: ['musica'],
  video: ['video', 'video-ai'],
  vino: ['vino'],
  cucina: ['cucina'],
  'auto-epoca': ['auto-epoca'],
  libri: ['libri'],
}

// Entità — snake_case per match diretto con API/D1
export interface Event {
  id: string
  edition_id?: string
  title: string
  description: string
  date: string
  start_time: string
  end_time: string
  location: string
  category: EventCategory
  artist_ids: string[]
  exhibitor_id?: string
  notes: string
  created_at: string
  updated_at: string
}

export interface Artist {
  id: string
  edition_id?: string
  name: string
  bio: string
  category: EventCategory
  image_url: string
  website: string
  notes: string
  created_at: string
  updated_at: string
}

export interface Exhibitor {
  id: string
  name: string
  description: string
  category: EventCategory
  contact_info: string
  notes: string
  created_at: string
  updated_at: string
}

export interface MediaItem {
  id: string
  edition_id?: string
  title: string
  type: 'audio' | 'video' | 'image'
  url: string
  thumbnail_url: string
  artist_id?: string
  category: EventCategory
  duration?: number
  notes: string
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  title: string
  description: string
  status: 'todo' | 'in_progress' | 'done'
  priority: 'low' | 'medium' | 'high'
  /** Persona senza accesso (team_members) */
  assignee_id?: string | null
  /** Utente del sito; in alternativa ad assignee_id */
  assignee_user_id?: string | null
  due_date?: string
  category?: EventCategory
  created_at: string
  updated_at: string
}

/** Persona del team. Con user_id ha un accesso al sito e la pagina Organizzazione la mostra come utente. */
export interface TeamMember {
  id: string
  name: string
  role: string
  email: string
  phone: string
  notes: string
  user_id?: string | null
  created_at: string
  updated_at: string
}

/** Utente del sito nella pagina Organizzazione (senza email) */
export interface OrgUser {
  id: string
  name: string
  /** Ruolo d'accesso: Amministratore, Organizzazione, Agenzia... */
  access_role: string
  /** Ruolo nel team, se la persona era già nel team prima di avere un accesso */
  team_role: string | null
  member_id: string | null
}

export interface CanvasNode {
  id: string
  type: 'event' | 'artist' | 'exhibitor' | 'media' | 'group'
  entity_id?: string
  label: string
  position_x: number
  position_y: number
  width?: number
  height?: number
  data: string
  created_at: string
  updated_at: string
}

export interface CanvasEdge {
  id: string
  source: string
  target: string
  label?: string
  created_at: string
}

// Piano Editoriale
export interface EditorialPost {
  id: string
  edition_id?: string
  data: string
  fase: number
  tag: string
  emoji: string
  titolo: string
  descrizione: string
  caption_suggerita: string
  formato: string
  stato: 'da_fare' | 'in_progress' | 'pubblicato'
  canva_design_id: string | null
  artisti_coinvolti: string[]
  note: string
  created_at: string
  updated_at: string
}

export const FASE_LABELS: Record<number, string> = {
  1: 'Teaser',
  2: 'Artisti',
  3: 'Countdown',
}

export const FASE_COLORS: Record<number, string> = {
  1: '#7F77DD',
  2: '#1D9E75',
  3: '#EF9F27',
}

export const STATO_LABELS: Record<string, string> = {
  da_fare: 'Da fare',
  in_progress: 'In progress',
  pubblicato: 'Pubblicato',
}

export const STATO_COLORS: Record<string, string> = {
  da_fare: '#9CA3AF',
  in_progress: '#F59E0B',
  pubblicato: '#10B981',
}

// Edizioni
/** Utente della sessione (area riservata) */
export interface SessionUser {
  id: string
  name: string
  email: string
  role: { id: string; name: string }
}

/** Utente nella pagina Utenti */
export interface AdminUser {
  id: string
  email: string
  name: string
  role: { id: string; name: string }
  active: boolean
  /** invitato = non ha ancora scelto la password */
  status: 'attivo' | 'invitato' | 'disattivato'
  last_login_at: string | null
  created_at: string
}

export interface Role {
  id: string
  name: string
  description: string
  permissions: string[]
  /** Amministratore: tutti i permessi, non modificabile */
  is_system: boolean
  users: number
}

/** Riunione organizzativa (pagina Riunioni, permesso riunioni.view) */
export interface Meeting {
  id: string
  title: string
  /** AAAA-MM-GG */
  meeting_date: string
  participants: string
  /** Punti chiave in markdown */
  summary: string
  /** Materiale preparatorio in markdown (es. il report dell'edizione precedente) */
  prep_notes: string
  /** Trascrizione, un blocco per intervento: **Nome** [hh:mm:ss] testo */
  transcript: string
  created_by: string | null
  created_at: string
  updated_at: string
}

/** Riunione nell'elenco: senza i testi lunghi */
export interface MeetingListItem {
  id: string
  title: string
  meeting_date: string
  participants: string
  summary_preview: string
  has_transcript: boolean
  has_prep_notes: boolean
  created_at: string
  updated_at: string
}

export type MeetingInput = Pick<Meeting, 'title' | 'meeting_date' | 'participants' | 'summary' | 'prep_notes' | 'transcript'>

/** Spunti: pagina nell'elenco dell'edizione (senza il JSON del testo) */
export interface PageListItem {
  id: string
  parent_id: string | null
  title: string
  tags: string[]
  sort_order: number
  /** Inizio del testo semplice, per ricerca e anteprima */
  text: string
  created_by_name: string | null
  updated_by_name: string | null
  comment_count: number
  created_at: string
  updated_at: string
}

/** Spunti: pagina completa. content_json è il documento dell'editor ('' se vuota). */
export interface Page {
  id: string
  edition_id: string | null
  edition_slug: string | null
  parent_id: string | null
  title: string
  content_json: string
  content_text: string
  tags: string[]
  sort_order: number
  /** Sale a ogni salvataggio: si rimanda al server per non sovrascrivere modifiche altrui */
  version: number
  created_by: string | null
  updated_by: string | null
  created_by_name: string | null
  updated_by_name: string | null
  created_at: string
  updated_at: string
}

export type PageInput = Pick<Page, 'title' | 'content_json' | 'content_text' | 'tags' | 'version'>

/** Commento in fondo alla pagina, oppure discussione su un pezzo di testo (anchor_*) con le sue risposte */
export interface SharedFile {
  id: string
  name: string
  note: string
  mime: string
  size: number
  uploaded_by: string | null
  uploaded_by_name: string | null
  created_at: string
}

export interface PageComment {
  id: string
  page_id: string
  /** Risposta a questa discussione */
  parent_id: string | null
  user_id: string | null
  user_name: string | null
  body: string
  created_at: string
  /** Pezzo di testo commentato, con il contesto per ritrovarlo */
  anchor_quote: string | null
  anchor_prefix: string | null
  anchor_suffix: string | null
  resolved_at: string | null
  resolved_by_name: string | null
}

export interface CommentAnchorInput {
  anchor_quote: string
  anchor_prefix: string
  anchor_suffix: string
}

/** Catalogo dei permessi servito dall'API (fonte unica in packages/api/src/lib/permissions.ts) */
export interface PermissionCatalog {
  areas: { key: string; label: string; actions: string[] }[]
  actions: Record<string, string>
  hints: Record<string, string>
}

export interface Edition {
  id: string
  slug: string
  year: number
  name: string
  event_date: string
  is_current: 0 | 1
  accrediti_open: 0 | 1
  spuntino_open: 0 | 1
  spuntino_capacity: number
  hero_image_url: string
  hero_subtitle: string
  hero_location: string
  intro: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface GalleryImage {
  id: string
  edition_id?: string
  image_url: string
  caption: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ContentSection {
  id: string
  edition_id?: string
  section: string
  content: string
  updated_at: string
}

// Accrediti
export interface Accreditation {
  id: string
  edition_id?: string
  ticket_code: string
  name: string
  surname: string
  email: string
  phone: string
  cap: string
  birth_date: string
  consent_privacy: 0 | 1
  consent_newsletter: 0 | 1
  consent_photo: 0 | 1
  notes: string
  email_sent_at: string | null
  checked_in_at: string | null
  created_at: string
  updated_at: string
}

export interface AccreditationInput {
  name: string
  surname: string
  email: string
  phone?: string
  cap?: string
  birth_date?: string
  consent_privacy: boolean
  consent_newsletter: boolean
  consent_photo: boolean
  notes?: string
  // honeypot — se compilato il form viene rifiutato
  hp_field?: string
}

export interface SpuntinoBooking {
  id: string
  edition_id?: string
  name: string
  surname: string
  email: string
  phone: string
  seats: number
  notes: string
  consent_privacy: 0 | 1
  email_sent_at: string | null
  created_at: string
  updated_at: string
}

// Menu
export interface MenuItem {
  id: string
  edition_id?: string
  category: string
  name: string
  description: string
  price: string
  notes: string
  sort_order: number
  created_at: string
  updated_at: string
}

// Categoria dinamica (DB-backed)
export interface Category {
  id: string
  type: 'artist' | 'menu'
  slug: string
  label: string
  color: string
  sort_order: number
  created_at: string
  updated_at: string
}

