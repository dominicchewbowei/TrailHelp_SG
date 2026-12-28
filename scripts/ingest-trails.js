// Ingestion pipeline for TrailHelp SG (action plan 3.2, option A).
// Sources: CNR hiking trails (group by TRAIL_NAME, skip blank names) and
// Park Connector Loop (group by PARK). Each trail becomes one GeoJSON
// LineString or MultiLineString with computed length, trailhead and
// provisional fields. Outputs: data/review.csv and data/trails.seed.json.

const fs = require('fs');
const path = require('path');
const turf = require('@turf/turf');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'data', 'raw');

// Provisional rules (documented here so you can adjust and re-run):
// - difficulty: length < 3 km = easy, < 8 km = moderate, else hard
// - est_duration_min: walking at 4 km/h  =>  minutes = length_m * 0.015
// - segments are MERGED first (endpoints within 2 m are joined), then:
//   loop = one continuous merged line whose start and end are within 50 m
//   AND whose length is more than twice that distance (rules out straight
//   segments that merely start and end close together)
// - trails under 100 m are flagged FRAGMENT in review.csv (not dropped)
// - blank trail names are EXCLUDED from the seed and logged in review.csv

const SOURCES = [
  {
    file: 'CentralNatureReserveHikingTrail.geojson',
    source: 'cnr',
    nameKey: 'TRAIL_NAME',
    park: 'Central Nature Reserve',
    sourceUrl: 'https://data.gov.sg/datasets/d_84e6db6c43ffb8b17803334ec2b5c95d/view',
  },
  {
    file: 'ParkConnectorLoop.geojson',
    source: 'pcn',
    nameKey: 'PARK',
    park: null, // use the PARK value itself as the park/connector name
    sourceUrl: 'https://data.gov.sg/datasets/d_a69ef89737379f231d2ae93fd1c5707f/view',
  },
];

function linesOf(geometry) {
  if (!geometry) return [];
  let lines = [];
  if (geometry.type === 'LineString') lines = [geometry.coordinates];
  if (geometry.type === 'MultiLineString') lines = geometry.coordinates;
  // a valid line needs at least 2 positions
  return lines.filter(line => line.length >= 2);
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function difficultyFor(lengthM) {
  if (lengthM < 3000) return 'easy';
  if (lengthM < 8000) return 'moderate';
  return 'hard';
}

function distM(a, b) {
  return turf.distance(turf.point(a), turf.point(b), { units: 'meters' });
}

// Greedily join line endpoints that are within tolerance so each trail becomes
// continuous lines instead of unordered segments. All coordinates are kept.
function mergeLines(lines, toleranceM = 2) {
  const remaining = lines.map(line => line.slice());
  const merged = [];
  while (remaining.length) {
    let current = remaining.shift();
    let joined = true;
    while (joined) {
      joined = false;
      for (let i = 0; i < remaining.length; i++) {
        const line = remaining[i];
        const curStart = current[0];
        const curEnd = current[current.length - 1];
        const lineStart = line[0];
        const lineEnd = line[line.length - 1];
        const d1 = distM(curEnd, lineStart); // append as-is
        const d2 = distM(curEnd, lineEnd); // append reversed
        const d3 = distM(curStart, lineStart); // prepend reversed
        const d4 = distM(curStart, lineEnd); // prepend as-is
        const min = Math.min(d1, d2, d3, d4);
        if (min <= toleranceM) {
          if (min === d1) current = current.concat(line);
          else if (min === d2) current = current.concat(line.slice().reverse());
          else if (min === d3) current = line.slice().reverse().concat(current);
          else current = line.concat(current);
          remaining.splice(i, 1);
          joined = true;
          break;
        }
      }
    }
    merged.push(current);
  }
  return merged;
}

const reviewRows = [];
const seedTrails = [];
const today = new Date().toISOString().slice(0, 10);

for (const src of SOURCES) {
  const geojson = JSON.parse(fs.readFileSync(path.join(RAW, src.file), 'utf8'));
  const groups = new Map(); // trail name -> entries
  let blankSegments = 0;
  let blankLengthM = 0;

  for (const feature of geojson.features) {
    const rawName = feature.properties && feature.properties[src.nameKey];
    const name = (rawName || '').toString().trim();
    const lines = linesOf(feature.geometry);
    if (!name) {
      // blank names cannot be grouped into a named trail -> exclude + log
      blankSegments += 1;
      for (const line of lines) {
        blankLengthM += turf.length(turf.lineString(line), { units: 'meters' });
      }
      continue;
    }
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push({ feature, lines });
  }

  for (const [name, entries] of groups) {
    const lines = entries.flatMap(entry => entry.lines);
    const mergedLines = mergeLines(lines);
    const isSingle = mergedLines.length === 1;
    // length is the same whether we measure merged or raw lines
    const lengthM = Math.round(
      turf.length(turf.multiLineString(mergedLines), { units: 'meters' })
    );
    // cross-check against the dataset's own SHAPE.LEN (appears to be metres)
    const shapeLen = entries.reduce(
      (sum, entry) => sum + (Number(entry.feature.properties['SHAPE.LEN']) || 0),
      0
    );
    const startPoint = mergedLines[0][0];
    const lastMerged = mergedLines[mergedLines.length - 1];
    const endPoint = lastMerged[lastMerged.length - 1];
    const startEndDist = distM(startPoint, endPoint);
    // loop requires a continuous line that returns near its start AND is
    // longer than twice that distance (rules out straight short segments)
    const isLoop = isSingle && startEndDist < 50 && lengthM > 2 * startEndDist;
    const trailType = isLoop ? 'loop' : 'point_to_point';
    const notes = [];
    if (!isSingle) notes.push(`DISCONNECTED: ${mergedLines.length} separate lines - review`);
    if (lengthM < 100) notes.push('FRAGMENT: under 100 m - review');
    const notesText = notes.join('; ');
    const slug = `${src.source}-${slugify(name)}`;
    const geometry = isSingle
      ? turf.lineString(mergedLines[0]).geometry
      : turf.multiLineString(mergedLines).geometry;
    const trail = {
      slug,
      name,
      park: src.park || name,
      difficulty: difficultyFor(lengthM),
      length_m: lengthM,
      est_duration_min: Math.round(lengthM * 0.015),
      trail_type: trailType,
      status: 'open', // closures curated separately (plan 3.3)
      trailhead_lat: startPoint[1],
      trailhead_lng: startPoint[0],
      geometry, // GeoJSON LineString or MultiLineString for the DB (JSONB)
      source: src.source,
      source_url: src.sourceUrl,
      last_verified: today,
    };
    seedTrails.push(trail);
    reviewRows.push({
      included: 'yes',
      source: src.source,
      name,
      slug,
      segments: entries.length,
      merged_lines: mergedLines.length,
      length_turf_m: lengthM,
      length_shape_m: Math.round(shapeLen),
      length_diff_m: Math.round(lengthM - shapeLen),
      trail_type: trailType,
      start_end_dist_m: Math.round(startEndDist),
      trailhead_lat: startPoint[1].toFixed(6),
      trailhead_lng: startPoint[0].toFixed(6),
      end_lat: endPoint[1].toFixed(6),
      end_lng: endPoint[0].toFixed(6),
      difficulty: trail.difficulty,
      est_duration_min: trail.est_duration_min,
      notes: notesText,
    });
  }

  if (blankSegments > 0) {
    reviewRows.push({
      included: 'no',
      source: src.source,
      name: '(blank names)',
      slug: '',
      segments: blankSegments,
      merged_lines: '',
      length_turf_m: Math.round(blankLengthM),
      length_shape_m: '',
      length_diff_m: '',
      trail_type: '',
      start_end_dist_m: '',
      trailhead_lat: '',
      trailhead_lng: '',
      end_lat: '',
      end_lng: '',
      difficulty: '',
      est_duration_min: '',
      notes: 'EXCLUDED: blank trail name - needs manual curation',
    });
  }

  console.log(`${src.source}: ${groups.size} named trails, ${blankSegments} blank segments excluded`);
}

// review.csv - one row per trail plus excluded groups, for manual review
const headers = [
  'included', 'source', 'name', 'slug', 'segments', 'merged_lines',
  'length_turf_m', 'length_shape_m', 'length_diff_m',
  'trail_type', 'start_end_dist_m',
  'trailhead_lat', 'trailhead_lng', 'end_lat', 'end_lng',
  'difficulty', 'est_duration_min', 'notes',
];
const csvEscape = value => {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = [
  headers.join(','),
  ...reviewRows.map(row => headers.map(h => csvEscape(row[h])).join(',')),
].join('\n');
fs.writeFileSync(path.join(ROOT, 'data', 'review.csv'), csv);

// trails.seed.json - ready to load into the DB later (plan 4.1 trails table)
fs.writeFileSync(
  path.join(ROOT, 'data', 'trails.seed.json'),
  JSON.stringify(seedTrails, null, 2)
);

console.log(`Total seed trails: ${seedTrails.length}`);
console.log('Wrote data/review.csv and data/trails.seed.json');
