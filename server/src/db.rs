use rusqlite::Connection;
use std::path::Path;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '', color INTEGER NOT NULL DEFAULT 0, pass TEXT NOT NULL,
  goal_minutes INTEGER NOT NULL DEFAULT 20, goal_books INTEGER NOT NULL DEFAULT 12,
  settings TEXT NOT NULL DEFAULT '{}', visibility TEXT NOT NULL DEFAULT 'friends', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS books(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', pages INTEGER,
  year INTEGER, lang TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', work_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'want', progress REAL NOT NULL DEFAULT 0, progress_at INTEGER NOT NULL DEFAULT 0,
  location TEXT NOT NULL DEFAULT '', rating INTEGER, review TEXT NOT NULL DEFAULT '', review_spoiler INTEGER NOT NULL DEFAULT 0,
  fav INTEGER NOT NULL DEFAULT 0, added INTEGER NOT NULL, started_on TEXT, finished_on TEXT,
  file_name TEXT, file_size INTEGER, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS books_user ON books(user_id);
CREATE INDEX IF NOT EXISTS books_work ON books(work_key);
CREATE TABLE IF NOT EXISTS reading(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES books(id) ON DELETE SET NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS reading_day ON reading(user_id, day);
CREATE TABLE IF NOT EXISTS days(
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, seconds INTEGER NOT NULL,
  goal INTEGER NOT NULL, PRIMARY KEY(user_id, day)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS notes(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE, body TEXT NOT NULL, quote TEXT NOT NULL DEFAULT '',
  cfi TEXT NOT NULL DEFAULT '', progress REAL NOT NULL DEFAULT 0, spoiler INTEGER NOT NULL DEFAULT 0,
  private INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS notes_book ON notes(book_id);
CREATE TABLE IF NOT EXISTS events(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL,
  book_id TEXT REFERENCES books(id) ON DELETE CASCADE, note_id TEXT REFERENCES notes(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS events_user ON events(user_id, created);
CREATE TABLE IF NOT EXISTS likes(
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(event_id, user_id)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS replies(
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS replies_event ON replies(event_id);
CREATE TABLE IF NOT EXISTS friends(
  a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accepted INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, PRIMARY KEY(a, b)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS friends_b ON friends(b);
CREATE TABLE IF NOT EXISTS notifs(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL,
  event_id TEXT REFERENCES events(id) ON DELETE CASCADE, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS notifs_user ON notifs(user_id, created);
CREATE TABLE IF NOT EXISTS words(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, word TEXT NOT NULL,
  lang TEXT NOT NULL, definition TEXT NOT NULL, context TEXT NOT NULL DEFAULT '', book_title TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL, UNIQUE(user_id, word, lang));
CREATE TABLE IF NOT EXISTS dict(
  word TEXT NOT NULL, lang TEXT NOT NULL, body TEXT NOT NULL, fetched INTEGER NOT NULL, PRIMARY KEY(word, lang)) WITHOUT ROWID;
"#;

pub fn open(path: &Path) -> rusqlite::Result<Connection> {
    let c = Connection::open(path)?;
    c.pragma_update(None, "journal_mode", "WAL")?;
    c.pragma_update(None, "synchronous", "NORMAL")?;
    c.pragma_update(None, "foreign_keys", "ON")?;
    c.pragma_update(None, "cache_size", -16000)?;
    c.busy_timeout(std::time::Duration::from_secs(5))?;
    c.set_prepared_statement_cache_capacity(128);
    c.execute_batch(SCHEMA)?;
    // Columnas añadidas después de la primera versión: las bases existentes se actualizan solas.
    let has = c.query_row("SELECT EXISTS(SELECT 1 FROM pragma_table_info('books') WHERE name='shelves')", [], |r| r.get::<_, bool>(0))?;
    if !has { c.execute_batch("ALTER TABLE books ADD COLUMN shelves TEXT NOT NULL DEFAULT '[]'")? }
    let has = c.query_row("SELECT EXISTS(SELECT 1 FROM pragma_table_info('books') WHERE name='cover_size')", [], |r| r.get::<_, bool>(0))?;
    if !has { c.execute_batch("ALTER TABLE books ADD COLUMN cover_size INTEGER NOT NULL DEFAULT 0")? }
    Ok(c)
}
