// Minimal trails UI for local dev and GitHub Pages (action plan deliverable 4).
// Styled with Tailwind utility classes (see tailwind.config.js for brand colors).
// API base auto-switches: localhost during local dev, Vercel in production.
const TRAILS_API_BASE =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://trailhelpsg.vercel.app';

const listEl = document.getElementById('trail-list');
const statusEl = document.getElementById('status');
const detailEl = document.getElementById('trail-detail');
const listSection = document.getElementById('trail-list-section');
const difficultyFilterEl = document.getElementById('difficulty-filter');
const trailTypeFilterEl = document.getElementById('trail-type-filter');

// Keep the complete API response so filters can be applied without more requests.
let allTrails = [];
let trailsLoaded = false;

const mapEl = document.getElementById('trail-map');

// Initialize the map only when both the container and local Leaflet script exist.
// This keeps the trail list usable if the map assets fail to load.
const trailMap =
  mapEl && typeof L !== 'undefined'
    ? L.map(mapEl).setView([1.3521, 103.8198], 11)
    : null;

if (trailMap) {
  // OpenStreetMap supplies the tiles and requires attribution.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(trailMap);
}

// The combined page hides the trails view initially; recalculate the map size when it opens.
window.addEventListener('trails:show', () => {
  if (trailMap) {
    requestAnimationFrame(() => trailMap.invalidateSize());
  }
});

// Keep the selected route so choosing another trail replaces the previous route.
let selectedRouteLayer = null;

// Remember the selected trail so filters can hide its route when it no longer matches.
let selectedTrailSlug = null;

// Keep trailhead markers in a layer so filters can replace them cleanly.
const trailheadMarkerLayer = trailMap
  ? L.layerGroup().addTo(trailMap)
  : null;

// Return to the same Singapore overview used when the map is initialized.
function resetMapToOverview() {
  if (!trailMap) return;

  // Only the map view is reset; route visibility is handled separately.
  trailMap.setView([1.3521, 103.8198], 11);
}

// Populate a filter dropdown with unique values from the API response.
// The HTML already contains the "All" option with an empty value.
function populateFilterOptions(filterEl, values) {
  const uniqueValues = [...new Set(values.filter(Boolean))].sort();

  for (const value of uniqueValues) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    filterEl.append(option);
  }
}

// Render markers for the trails currently shown in the list.
function renderTrailheadMarkers(trails) {
  if (!trailheadMarkerLayer) return;

  // Remove old markers first so filtering never duplicates them.
  trailheadMarkerLayer.clearLayers();

  for (const trail of trails) {
    // Only add markers when both coordinates are valid numbers.
    if (
      !Number.isFinite(trail.trailhead_lat) ||
      !Number.isFinite(trail.trailhead_lng)
    ) {
      continue;
    }
    L.marker([trail.trailhead_lat, trail.trailhead_lng]).addTo(
      trailheadMarkerLayer
    );
  }
}

// Render the trails that match the current filters.
function renderTrails(trails) {
  // Clear previous results so changing filters does not duplicate items.
  listEl.replaceChildren();

  // Keep map markers aligned with the filtered list, including empty results.
  renderTrailheadMarkers(trails);

  if (trails.length === 0) {
    statusEl.textContent = 'No trails match the selected filters.';
    return;
  }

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
}

// Apply both filters together; an empty value means "All".
function applyFilters() {
  const difficulty = difficultyFilterEl.value;
  const trailType = trailTypeFilterEl.value;

  const filteredTrails = allTrails.filter(trail => {
    const matchesDifficulty = !difficulty || trail.difficulty === difficulty;
    const matchesType = !trailType || trail.trail_type === trailType;
    return matchesDifficulty && matchesType;
  });

  // Previous filter handling, kept for reference:
  /*
  // Remove the selected route when its trail is excluded by the current filters.
  if (
    selectedTrailSlug &&
    !filteredTrails.some(trail => trail.slug === selectedTrailSlug)
  ) {
    if (trailMap && selectedRouteLayer) {
      trailMap.removeLayer(selectedRouteLayer);
      selectedRouteLayer = null;
    }
    selectedTrailSlug = null;
  }

  renderTrails(filteredTrails);

  // Reset the map overview whenever either filter changes.
  resetMapToOverview();
  */

  // Show or hide the selected route according to the current filtered list.
  if (trailMap && selectedTrailSlug && selectedRouteLayer) {
    const routeIsIncluded = filteredTrails.some(
      trail => trail.slug === selectedTrailSlug
    );

    if (routeIsIncluded) {
      // Re-add the route if an earlier filter hid it.
      if (!trailMap.hasLayer(selectedRouteLayer)) {
        selectedRouteLayer.addTo(trailMap);
      }
      trailMap.fitBounds(selectedRouteLayer.getBounds());
    } else {
      // Hide the route but retain it for a later filter change.
      if (trailMap.hasLayer(selectedRouteLayer)) {
        trailMap.removeLayer(selectedRouteLayer);
      }
      resetMapToOverview();
    }
  } else {
    // With no selected route, filters return the map to its overview.
    resetMapToOverview();
  }

  renderTrails(filteredTrails);
}

// Read the shared in-memory token without copying it into browser storage.
function getAuthHeaders() {
  const token = window.trailHelpAuth?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Let the onboarding script clear an expired session when the API returns 401.
function handleAuthResponse(res) {
  if (res.status === 401) {
    window.dispatchEvent(new Event('auth:expired'));
    return true;
  }
  return false;
}

// Load and render the trail list only after an authenticated user opens the view.
async function loadTrails() {
  if (trailsLoaded || !window.trailHelpAuth?.token) return;

  try {
    const res = await fetch(`${TRAILS_API_BASE}/api/trails`, {
      headers: getAuthHeaders(),
    });
    if (handleAuthResponse(res)) return;
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    allTrails = await res.json();
    trailsLoaded = true;

    // Previous marker-loading approach, kept for reference. Markers now render
    // with the filtered list in renderTrailheadMarkers().
    /*
    // Add trailhead markers using coordinates returned by the list API.
    // Skip rows with missing or non-numeric coordinates so one bad row does not stop the list.
    if (trailMap) {
      for (const trail of allTrails) {
        if (
          !Number.isFinite(trail.trailhead_lat) ||
          !Number.isFinite(trail.trailhead_lng)
        ) {
          continue;
        }
        L.marker([trail.trailhead_lat, trail.trailhead_lng]).addTo(trailMap);
      }
    }
    */

    // Add the available filter values without hardcoding trail data.
    populateFilterOptions(
      difficultyFilterEl,
      allTrails.map(trail => trail.difficulty)
    );
    populateFilterOptions(
      trailTypeFilterEl,
      allTrails.map(trail => trail.trail_type)
    );

    renderTrails(allTrails);
  } catch (err) {
    statusEl.textContent = `Could not load trails: ${err.message}`;
  }
}

// Show trail detail (including geometry info) in the detail panel.
async function showDetail(slug) {
  const res = await fetch(`${TRAILS_API_BASE}/api/trails/${encodeURIComponent(slug)}`, {
    headers: getAuthHeaders(),
  });
  if (handleAuthResponse(res)) return;
  if (!res.ok) {
    statusEl.textContent = `Could not load trail: ${res.status}`;
    return;
  }
  const trail = await res.json();

  // Remember the selected trail so later filter changes can hide its route.
  selectedTrailSlug = trail.slug;

  // Draw the selected trail's GeoJSON and zoom the map to its bounds.
  // Remove the previous route first so selections do not stack on the map.
  if (trailMap) {
    if (selectedRouteLayer) {
      trailMap.removeLayer(selectedRouteLayer);
      selectedRouteLayer = null;
    }

    if (trail.geometry) {
      selectedRouteLayer = L.geoJSON(trail.geometry).addTo(trailMap);
      trailMap.fitBounds(selectedRouteLayer.getBounds());
    }
  }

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

  // Back to list leaves the map view and selected route unchanged.
  /*
  // Previous behavior, kept for reference:
  // Return to the original map overview when leaving the detail view.
  resetMapToOverview();
  */
});

// Re-render the list whenever either filter changes.
difficultyFilterEl.addEventListener('change', applyFilters);
trailTypeFilterEl.addEventListener('change', applyFilters);

// The combined page dispatches this event after a successful login.
window.addEventListener('trails:show', loadTrails);
