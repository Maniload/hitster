import * as fs from "fs";
import * as path from "path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const db = new DatabaseSync(path.join(__dirname, "../hitster.db"), { readOnly: true });

const songs = db
  .prepare(
    `SELECT id, card_spotify_id AS cardSpotifyId, title, artist, COALESCE(year, spotify_year) AS year, verified,
       json_group_object(platform, source_id) AS sources
     FROM songs JOIN sources ON song_id = id
     WHERE title IS NOT NULL AND COALESCE(year, spotify_year) IS NOT NULL
     GROUP BY id`,
  )
  .all()
  .map((song) => ({ ...song, sources: JSON.parse(song.sources as string) }));

fs.writeFileSync(path.join(__dirname, "../src/songs.json"), JSON.stringify(songs, null, 2) + "\n");

console.log(`Exported ${songs.length} songs.`);
