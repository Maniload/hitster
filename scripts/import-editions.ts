import * as fs from "fs";
import * as path from "path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface Gameset {
  sku: string;
  gameset_data: {
    gameset_name: string;
    gameset_language: string;
    cards: Array<{ CardNumber: string; Spotify: string }>;
  };
}

const { gamesets }: { gamesets: Array<Gameset> } = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../src/gameset_database.json"), "utf-8"),
);

const db = new DatabaseSync(path.join(__dirname, "../hitster.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS songs (
    id INTEGER PRIMARY KEY,
    card_spotify_id TEXT UNIQUE,
    title TEXT,
    artist TEXT,
    spotify_year INTEGER,
    year INTEGER,
    verified INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sources (
    song_id INTEGER NOT NULL REFERENCES songs (id),
    platform TEXT NOT NULL,
    source_id TEXT NOT NULL,
    PRIMARY KEY (song_id, platform)
  );

  CREATE TABLE IF NOT EXISTS editions (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    edition_sku TEXT NOT NULL REFERENCES editions (sku),
    card_number TEXT NOT NULL,
    song_id INTEGER NOT NULL REFERENCES songs (id),
    PRIMARY KEY (edition_sku, card_number)
  );
`);

const insertSong = db.prepare("INSERT OR IGNORE INTO songs (card_spotify_id) VALUES (?)");
const insertSource = db.prepare("INSERT INTO sources VALUES (?, 'spotify', ?)");
const insertEdition = db.prepare("INSERT OR IGNORE INTO editions VALUES (?, ?, ?)");
const insertCard = db.prepare(
  "INSERT OR IGNORE INTO cards SELECT ?, ?, id FROM songs WHERE card_spotify_id = ?",
);

db.exec("BEGIN");
db.exec("DELETE FROM cards");
db.exec("DELETE FROM editions");

for (const { sku, gameset_data } of gamesets) {
  insertEdition.run(sku, gameset_data.gameset_name.trim(), gameset_data.gameset_language.trim());

  for (const card of gameset_data.cards) {
    const { changes, lastInsertRowid } = insertSong.run(card.Spotify);

    // Known songs without a source are not available, so only new songs get one
    if (changes === 1) {
      insertSource.run(lastInsertRowid, card.Spotify);
    }

    insertCard.run(sku, card.CardNumber, card.Spotify);
  }
}

db.exec("COMMIT");

console.log(`Imported ${gamesets.length} editions.`);
