import * as path from "path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";
import spotifyUrlInfo from "spotify-url-info";
import YTMusic from "ytmusic-api";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// @ts-expect-error The library exports its function only as a type
const { getData } = spotifyUrlInfo(fetch);
const ytmusic = new YTMusic();
const db = new DatabaseSync(path.join(__dirname, "../hitster.db"));

type Song = { id: number; title: string; artist: string; source_id: string };

const songs = db
  .prepare(
    `SELECT id, title, artist, source_id FROM songs JOIN sources ON song_id = id
     WHERE platform = 'spotify' AND verified = 1 AND id NOT IN (
       SELECT song_id FROM sources WHERE platform = 'youtube'
     )`,
  )
  .all() as Array<Song>;

const insertSource = db.prepare("INSERT INTO sources VALUES (?, 'youtube', ?)");

function simplify(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replaceAll("&", "and")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

async function fetchSource({ id, title, artist, source_id }: Song) {
  try {
    const mainArtist = artist.replace(/ \(feat\..*/, "");
    const track = await getData(`https://open.spotify.com/track/${source_id}`);
    const results = await ytmusic.searchSongs(`${mainArtist} ${title}`);

    const expectedArtist = simplify(mainArtist);
    const expectedTitle = simplify(title.replace(/ [(-].*/, ""));

    const match = results.find((result) => {
      const resultArtist = simplify(result.artist.name);

      return (
        (resultArtist.includes(expectedArtist) || expectedArtist.includes(resultArtist)) &&
        simplify(result.name).includes(expectedTitle) &&
        // Live versions and remixes usually have a different length
        Math.abs((result.duration ?? 0) - track.duration / 1000) <= 3
      );
    });

    if (match === undefined) {
      console.warn(`No match: ${id} ${artist} - ${title}`);
      return;
    }

    insertSource.run(id, match.videoId);
    console.log(`${artist} - ${title}: ${match.artist.name} - ${match.name} (${match.videoId})`);
  } catch (error) {
    console.error(`${artist} - ${title} failed:`, error);
  }
}

await ytmusic.initialize();

for (let i = 0; i < songs.length; i += 5) {
  await Promise.all(songs.slice(i, i + 5).map(fetchSource));
}
