// Minimal trails UI for local dev and GitHub Pages (action plan deliverable 4).
// Styled with Tailwind utility classes (see tailwind.config.js for brand colors).
// API base auto-switches: localhost during local dev, Vercel in production.
const API_BASE =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://trailhelpsg.vercel.app';

const listEl = document.getElementById('trail-list');
const statusEl = document.getElementById('status');
const detailEl = document.getElementById('trail-detail');
const listSection = document.getElementById('trail-list-section');

// Load and render the trail list from the API.
async function loadTrails() {
  try {
    const res = await fetch(`${API_BASE}/api/trails`);
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const trails = await res.json();
    statusEl.textContent = `${trails.length} trails found`;
    // Build DOM nodes with textContent (never innerHTML) to avoid XSS
    // with data coming from the API.
    for (const trail of trails) {
      const li = document.createElement('li');
      li.className =
        'bg-white border border-gray-200 border-l-4 border-l-accent rounded-md p-4 cursor-pointer hover:bg-gray-50';

      const name = document.createElement('h3');
      name.className = 'text-forest font-semibold text-lg mb-1';
      name.textContent = trail.name;
      li.appendChild(name);

      const meta = document.createElement('p');
      meta.className = 'text-gray-500 text-sm';
      meta.textContent = `${trail.park} · ${(trail.length_m / 1000).toFixed(1)} km · ${trail.difficulty} · ${trail.trail_type}`;
      li.appendChild(meta);

      li.addEventListener('click', () => showDetail(trail.slug));
      listEl.appendChild(li);
    }
  } catch (err) {
    statusEl.textContent = `Could not load trails: ${err.message}`;
  }
}

// Show trail detail (including geometry info) in the detail panel.
async function showDetail(slug) {
  const res = await fetch(`${API_BASE}/api/trails/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    statusEl.textContent = `Could not load trail: ${res.status}`;
    return;
  }
  const trail = await res.json();
  document.getElementById('detail-name').textContent = trail.name;
  const info = document.getElementById('detail-info');
  info.replaceChildren();
  const rows = [
    ['Park', trail.park],
    ['Difficulty', trail.difficulty],
    ['Length', `${(trail.length_m / 1000).toFixed(2)} km`],
    ['Est. duration', `${trail.est_duration_min} min`],
    ['Type', trail.trail_type],
    ['Status', trail.status],
    ['Geometry', `${trail.geometry.type} (${trail.geometry.coordinates.length} line(s))`],
  ];
  for (const [label, value] of rows) {
    const dt = document.createElement('dt');
    dt.className = 'font-medium text-gray-700';
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.className = 'text-gray-600';
    dd.textContent = value;
    info.append(dt, dd);
  }
  listSection.hidden = true;
  detailEl.hidden = false;
}

document.getElementById('back-button').addEventListener('click', () => {
  detailEl.hidden = true;
  listSection.hidden = false;
});

loadTrails();
