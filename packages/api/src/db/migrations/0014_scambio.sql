-- COINCIDENZE — Migration 0014
-- Scambio file: PDF e immagini tra l'organizzazione e l'agenzia, un solo elenco. I file stanno in R2
-- sotto il prefisso scambio/ e si leggono solo da /api/files con il permesso scambio.view.
-- Applicare in produzione PRIMA del deploy del codice che la usa.

CREATE TABLE IF NOT EXISTS shared_files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_shared_files_created ON shared_files(created_at);

UPDATE roles SET permissions = json_insert(json_insert(json_insert(permissions, '$[#]', 'scambio.view'), '$[#]', 'scambio.edit'), '$[#]', 'scambio.delete'),
  updated_at = datetime('now')
  WHERE id = 'role-organizzazione' AND NOT EXISTS (SELECT 1 FROM json_each(roles.permissions) WHERE value = 'scambio.view');

UPDATE roles SET permissions = json_insert(json_insert(permissions, '$[#]', 'scambio.view'), '$[#]', 'scambio.edit'),
  updated_at = datetime('now')
  WHERE id = 'role-agenzia' AND NOT EXISTS (SELECT 1 FROM json_each(roles.permissions) WHERE value = 'scambio.view');
