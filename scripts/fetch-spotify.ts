import * as path from "path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "url";
import spotifyUrlInfo from "spotify-url-info";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const country = process.argv[2]!;

// @ts-expect-error The library exports its function only as a type
const { getData } = spotifyUrlInfo(fetch);
const db = new DatabaseSync(path.join(__dirname, "../hitster.db"));

const songs = db
  .prepare(
    `SELECT id, source_id FROM songs JOIN sources ON song_id = id
     WHERE platform = 'spotify' AND title IS NULL AND id IN (
       SELECT song_id FROM cards JOIN editions ON sku = edition_sku WHERE country = ?
     )`,
  )
  .all(country) as Array<{ id: number; source_id: string }>;

const updateSong = db.prepare(
  "UPDATE songs SET title = ?, artist = ?, spotify_year = ? WHERE id = ?",
);

for (const { id, source_id } of songs) {
  try {
    const track = await getData(`https://open.spotify.com/track/${source_id}`);
    const artist = track.artists.map((artist: { name: string }) => artist.name).join(", ");
    const year = new Date(track.releaseDate.isoString).getUTCFullYear();

    updateSong.run(track.name, artist, year, id);
    console.log(`${artist} - ${track.name} (${year})`);
  } catch (error) {
    console.error(`${source_id} failed:`, error);
  }

  await setTimeout(500);
}
