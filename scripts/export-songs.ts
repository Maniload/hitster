import * as fs from "fs";
import * as path from "path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const db = new DatabaseSync(path.join(__dirname, "../hitster.db"), { readOnly: true });

const songs = db
  .prepare(
    `SELECT spotify_id AS spotifyId, title, artist, COALESCE(year, spotify_year) AS year, verified FROM songs
     WHERE title IS NOT NULL AND COALESCE(year, spotify_year) IS NOT NULL`,
  )
  .all();

fs.writeFileSync(path.join(__dirname, "../src/songs.json"), JSON.stringify(songs, null, 2) + "\n");

console.log(`Exported ${songs.length} songs.`);
