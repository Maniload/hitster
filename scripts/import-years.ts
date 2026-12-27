import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dumpPath = process.argv[2]!;

interface Song {
  spotify_id: string;
  title: string;
  artist: string;
  spotify_year: number;
}

const versionPattern =
  /remaster|radio (edit|version|mix)|single (edit|version)|album version|original (mix|version)|studio recording|^(mono|stereo|edit)$|^(feat|ft|with|from)\b/i;

function cleanTitle(title: string) {
  return title
    .replace(/\s*[([]([^)\]]*)[)\]]/g, (match, content) =>
      versionPattern.test(content) ? "" : match,
    )
    .split(" - ")
    .filter((part, index) => index === 0 || !versionPattern.test(part))
    .join(" - ");
}

function normalize(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/^the /, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

// "Earth, Wind & Fire" -> "Earth", "Earth, Wind", "Earth, Wind & Fire", "Wind", "Fire"
function getArtistNames(artist: string) {
  const parts = artist.split(/(, | & )/);
  return parts
    .flatMap((part, index) => [parts.slice(0, index + 1).join(""), part])
    .filter((_, index) => index % 4 < 2)
    .map(normalize);
}

// Skip years with only a few releases compared to the following years, they are usually wrong
function getFirstYear(years: Array<number>) {
  const counts = new Map<number, number>();

  for (const year of years) {
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }

  return [...counts.keys()]
    .sort((a, b) => a - b)
    .find((year) => {
      const followingCounts = [...counts]
        .filter(([otherYear]) => otherYear >= year && otherYear <= year + 10)
        .map(([, count]) => count);

      return counts.get(year)! >= Math.max(...followingCounts) * 0.05;
    });
}

async function readTable(table: string, onRow: (columns: Array<string>) => void) {
  const lines = readline.createInterface({
    input: fs.createReadStream(path.join(dumpPath, table), { highWaterMark: 1024 * 1024 }),
  });

  lines.on("line", (line) => onRow(line.split("\t")));
  await new Promise((resolve) => lines.on("close", resolve));
  console.log(`Read ${table}`);
}

const db = new DatabaseSync(path.join(__dirname, "../hitster.db"));

const songs = db
  .prepare(
    "SELECT spotify_id, title, artist, spotify_year FROM songs WHERE title IS NOT NULL AND year IS NULL",
  )
  .all() as unknown as Array<Song>;

const songsByTitle = new Map<string, Set<Song>>();

for (const song of songs) {
  addSongs(songsByTitle, normalize(cleanTitle(song.title)), [song]);
  addSongs(songsByTitle, normalize(song.title.split(" - ")[0]!), [song]);
}

const recordings: Array<{ id: string; artistCredit: string; songs: Set<Song> }> = [];
const artistNames = new Map<string, Set<string>>();
const creditsByArtist = new Map<string, Array<string>>();

await readTable("recording", ([id, , name, artistCredit]) => {
  const matches = songsByTitle.get(normalize(cleanTitle(name!)));

  if (matches !== undefined) {
    recordings.push({ id: id!, artistCredit: artistCredit!, songs: matches });
    artistNames.set(artistCredit!, new Set());
  }
});

await readTable("artist_credit_name", ([artistCredit, position, artist, name]) => {
  if (position === "0" && artistNames.has(artistCredit!)) {
    artistNames.get(artistCredit!)!.add(normalize(name!));
    creditsByArtist.set(artist!, [...(creditsByArtist.get(artist!) ?? []), artistCredit!]);
  }
});

function addArtistName(artist: string, name: string) {
  for (const artistCredit of creditsByArtist.get(artist) ?? []) {
    artistNames.get(artistCredit)!.add(normalize(name));
  }
}

// Spotify uses latin names for most japanese artists, "Yonezu, Kenshi" -> "Kenshi Yonezu"
await readTable("artist", ([id, , , sortName]) =>
  addArtistName(id!, sortName!.split(", ").reverse().join(" ")),
);
await readTable("artist_alias", ([, artist, name]) => addArtistName(artist!, name!));

const songsByRecording = new Map<string, Array<Song>>();

for (const recording of recordings) {
  const names = artistNames.get(recording.artistCredit)!;
  const matches = [...recording.songs].filter((song) =>
    getArtistNames(song.artist).some((name) => names.has(name)),
  );

  if (matches.length > 0) {
    songsByRecording.set(recording.id, matches);
  }
}

const songsByMedium = new Map<string, Set<Song>>();
const songsByRelease = new Map<string, Set<Song>>();
const releasesBySong = new Map<Song, Map<string, number>>();

function addSongs(map: Map<string, Set<Song>>, key: string, songs: Iterable<Song>) {
  map.set(key, new Set([...(map.get(key) ?? []), ...songs]));
}

await readTable("track", ([, , recording, medium]) => {
  const matches = songsByRecording.get(recording!);

  if (matches !== undefined) {
    addSongs(songsByMedium, medium!, matches);
  }
});

await readTable("medium", ([id, release]) => {
  const matches = songsByMedium.get(id!);

  if (matches !== undefined) {
    addSongs(songsByRelease, release!, matches);
  }
});

// Only keep official releases (1) and releases without a status
await readTable("release", ([id, , , , , status]) => {
  if (status !== "1" && status !== "\\N") {
    songsByRelease.delete(id!);
  }
});

function addYear(release: string, year: string) {
  if (year === "\\N") {
    return;
  }

  for (const song of songsByRelease.get(release) ?? []) {
    const releases = releasesBySong.get(song) ?? new Map<string, number>();
    releases.set(release, Math.min(releases.get(release) ?? Infinity, Number(year)));
    releasesBySong.set(song, releases);
  }
}

await readTable("release_country", ([release, , year]) => addYear(release!, year!));
await readTable("release_unknown_country", ([release, year]) => addYear(release!, year!));

const updateSong = db.prepare("UPDATE songs SET year = ? WHERE spotify_id = ?");

db.exec("BEGIN");

for (const song of songs) {
  const years = [...(releasesBySong.get(song)?.values() ?? [])];
  const firstYear = getFirstYear(years);
  const year = firstYear === undefined ? null : Math.min(firstYear, song.spotify_year);

  updateSong.run(year, song.spotify_id);

  if (year !== song.spotify_year) {
    console.log(`${song.artist} - ${song.title}: ${song.spotify_year} -> ${year}`);
  }
}

db.exec("COMMIT");
