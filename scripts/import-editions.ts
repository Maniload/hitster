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
    spotify_id TEXT PRIMARY KEY,
    title TEXT,
    artist TEXT,
    spotify_year INTEGER,
    year INTEGER,
    verified INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS editions (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    edition_sku TEXT NOT NULL REFERENCES editions (sku),
    card_number TEXT NOT NULL,
    spotify_id TEXT NOT NULL REFERENCES songs (spotify_id),
    PRIMARY KEY (edition_sku, card_number)
  );
`);

const insertSong = db.prepare("INSERT OR IGNORE INTO songs (spotify_id) VALUES (?)");
const insertEdition = db.prepare("INSERT OR IGNORE INTO editions VALUES (?, ?, ?)");
const insertCard = db.prepare("INSERT OR IGNORE INTO cards VALUES (?, ?, ?)");

db.exec("BEGIN");
db.exec("DELETE FROM cards");
db.exec("DELETE FROM editions");

for (const { sku, gameset_data } of gamesets) {
  insertEdition.run(sku, gameset_data.gameset_name.trim(), gameset_data.gameset_language.trim());

  for (const card of gameset_data.cards) {
    insertSong.run(card.Spotify);
    insertCard.run(sku, card.CardNumber, card.Spotify);
  }
}

db.exec("COMMIT");

console.log(`Imported ${gamesets.length} editions.`);
