/*
// A1 onboarding navigation.
// A4 registration and A5 login use the API; logout clears in-memory auth.
*/

const onboardingSteps = document.querySelectorAll('[data-onboarding-step]');
const nextButton = document.getElementById('onboarding-next');
const backButton = document.getElementById('onboarding-back');
const a2NextButton = document.getElementById('onboarding-a2-next');
const skipButtons = document.querySelectorAll('[data-onboarding-skip]');
const navigationButtons = document.querySelectorAll('[data-onboarding-go]');
const logoutButton = document.getElementById('a5-logout-button');
const onboardingView = document.getElementById('onboarding-view');
const trailsView = document.getElementById('trails-view');
const trailsLogoutButton = document.getElementById('trails-logout-button');
const trailsMain = document.getElementById('trails-main');
const hikesMain = document.getElementById('hikes-main');
const hikeDetailMain = document.getElementById('hike-detail-main');
const viewDairyFarmHikeButton = document.getElementById('view-dairy-farm-hike-button');
const backToHikesFromHikeButton = document.getElementById('back-to-hikes-from-hike-button');
const viewBadgeFromHikeButton = document.getElementById('view-badge-from-hike-button');
const hikesNavButton = document.getElementById('hikes-nav-button');
const profileNavButton = document.getElementById('profile-nav-button');
const profileMain = document.getElementById('profile-main');
const profileMyHikesButton = document.getElementById('profile-my-hikes-button');
const profileBadgesButton = document.getElementById('profile-badges-button');
const profileLogoutButton = document.getElementById('profile-logout-button');
const aboutMain = document.getElementById('about-main');
const profileAboutButton = document.getElementById('profile-about-button');
const backToProfileFromAboutButton = document.getElementById('back-to-profile-from-about-button');
const backToTrailsButton = document.getElementById('back-to-trails-button');
const badgesMain = document.getElementById('badges-main');
const seeAllBadgesButton = document.getElementById('see-all-badges-button');
const backToHikesButton = document.getElementById('back-to-hikes-button');
const badgeDetailMain = document.getElementById('badge-detail-main');
const viewDairyFarmBadgeButton = document.getElementById('view-dairy-farm-badge-button');
const backToBadgesButton = document.getElementById('back-to-badges-button');
const simulatedBadgeDetailMain = document.getElementById('simulated-badge-detail-main');
const viewSouthernRidgesBadgeButton = document.getElementById('view-southern-ridges-badge-button');
const backToBadgesFromSimulatedButton = document.getElementById('back-to-badges-from-simulated-button');
const resetBadgeButton = document.getElementById('reset-badge-button');
const resetBadgeDialog = document.getElementById('reset-badge-dialog');
const cancelResetBadgeButton = document.getElementById('cancel-reset-badge-button');

// Use the local API during development and the deployed API on GitHub Pages.
const API_BASE =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://trailhelpsg.vercel.app';

// Confirmed token-storage choice: keep the token only in memory, not in storage.
let authToken = null;
let currentUser = null;
let authExpiryTimer = null;

// Share read-only auth state with trails.js on the combined page.
// The token remains in memory and is never written to browser storage.
window.trailHelpAuth = {
  get token() {
    return authToken;
  },
  get user() {
    return currentUser;
  },
};

// Show only the requested onboarding step and hide the other steps.
function showOnboardingStep(stepNumber) {
  onboardingSteps.forEach(step => {
    step.hidden = step.dataset.onboardingStep !== String(stepNumber);
  });
}

// Close the D5 dialog when navigating away from the badge detail view.
function closeResetBadgeDialog() {
  if (resetBadgeDialog?.open) resetBadgeDialog.close();
}

// Switch views without reloading so the in-memory JWT survives navigation.
function showTrailsContent() {
  closeResetBadgeDialog();
  if (!trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = true;
  trailsMain.hidden = false;
  window.dispatchEvent(new Event('trails:show'));
}

function showTrailsView() {
  if (!onboardingView || !trailsView) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  showTrailsContent();
}

function showHikesView() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = false;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = true;
}

function showBadgesView() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = false;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = true;
}

function showBadgeDetail() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = false;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = true;
}

function showSimulatedBadgeDetail() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = true;
  simulatedBadgeDetailMain.hidden = false;
}

function showHikeDetail() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = false;
  profileMain.hidden = true;
  aboutMain.hidden = true;
}

function showProfile() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  aboutMain.hidden = true;
  profileMain.hidden = false;
}

function showAbout() {
  closeResetBadgeDialog();
  if (!onboardingView || !trailsView || !trailsMain || !hikesMain || !badgesMain || !badgeDetailMain || !simulatedBadgeDetailMain || !hikeDetailMain || !profileMain || !aboutMain) return;
  onboardingView.hidden = true;
  trailsView.hidden = false;
  trailsMain.hidden = true;
  hikesMain.hidden = true;
  badgesMain.hidden = true;
  badgeDetailMain.hidden = true;
  simulatedBadgeDetailMain.hidden = true;
  hikeDetailMain.hidden = true;
  profileMain.hidden = true;
  aboutMain.hidden = false;
}

function showOnboardingView(stepNumber = 5) {
  closeResetBadgeDialog();
  if (profileMain) profileMain.hidden = true;
  if (aboutMain) aboutMain.hidden = true;
  if (!onboardingView || !trailsView) return;
  trailsView.hidden = true;
  onboardingView.hidden = false;
  showOnboardingStep(stepNumber);
}

// Toggle account controls on the combined page; the standalone page has no Profile button.
function setLogoutButtonsVisible(visible) {
  if (logoutButton) logoutButton.hidden = !visible;
  if (trailsLogoutButton) trailsLogoutButton.hidden = !visible;
  if (profileNavButton) profileNavButton.hidden = !visible;
}

// A1 Next opens A2; A2 Back returns to A1.
// A2 Next and all Skip controls open A3.
nextButton?.addEventListener('click', () => showOnboardingStep(2));
backButton?.addEventListener('click', () => showOnboardingStep(1));
a2NextButton?.addEventListener('click', () => showOnboardingStep(3));
skipButtons.forEach(button => {
  button.addEventListener('click', () => showOnboardingStep(3));
});

// A3 and A1 account links open A4/A5; back links return to A3.
navigationButtons.forEach(button => {
  button.addEventListener('click', () => showOnboardingStep(button.dataset.onboardingGo));
});

// Switch between the app views without reloading.
hikesNavButton?.addEventListener('click', showHikesView);
profileNavButton?.addEventListener('click', showProfile);
profileMyHikesButton?.addEventListener('click', showHikesView);
profileBadgesButton?.addEventListener('click', showBadgesView);
profileAboutButton?.addEventListener('click', showAbout);
backToProfileFromAboutButton?.addEventListener('click', showProfile);
profileLogoutButton?.addEventListener('click', logoutUser);
backToTrailsButton?.addEventListener('click', showTrailsContent);
seeAllBadgesButton?.addEventListener('click', showBadgesView);
backToHikesButton?.addEventListener('click', showHikesView);
viewDairyFarmHikeButton?.addEventListener('click', showHikeDetail);
backToHikesFromHikeButton?.addEventListener('click', showHikesView);
viewBadgeFromHikeButton?.addEventListener('click', showBadgeDetail);
viewDairyFarmBadgeButton?.addEventListener('click', showBadgeDetail);
backToBadgesButton?.addEventListener('click', showBadgesView);
viewSouthernRidgesBadgeButton?.addEventListener('click', showSimulatedBadgeDetail);
backToBadgesFromSimulatedButton?.addEventListener('click', showBadgesView);

// D5 preview: open and close the confirmation dialog without changing saved data.
resetBadgeButton?.addEventListener('click', () => {
  if (resetBadgeDialog && !resetBadgeDialog.open) {
    resetBadgeDialog.showModal();
  }
});
cancelResetBadgeButton?.addEventListener('click', () => {
  if (resetBadgeDialog?.open) resetBadgeDialog.close();
});

// Set an accessible inline error without inserting user-controlled HTML.
function setFieldError(input, errorElement, message) {
  errorElement.textContent = message;
  errorElement.hidden = !message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

// Validate on blur, and revalidate after an invalid field is corrected.
function setupField(inputId, errorId, validateValue) {
  const input = document.getElementById(inputId);
  const errorElement = document.getElementById(errorId);
  const validate = () => {
    const message = validateValue(input.value);
    setFieldError(input, errorElement, message);
    return !message;
  };

  input.addEventListener('blur', validate);
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') {
      validate();
    }
  });

  return validate;
}

const validateA4Username = setupField('a4-username', 'a4-username-error', value => {
  if (!value) return 'Username is required.';
  if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) {
    return 'Username must be 3 to 20 letters, numbers, or underscores.';
  }
  return '';
});

const validateA4Password = setupField('a4-password', 'a4-password-error', value => {
  if (!value) return 'Password is required.';
  if (value.length < 10) return 'Password must be at least 10 characters.';
  return '';
});

const validateA5Username = setupField('a5-username', 'a5-username-error', value => {
  return value ? '' : 'Username is required.';
});

const validateA5Password = setupField('a5-password', 'a5-password-error', value => {
  return value ? '' : 'Password is required.';
});

// Logout and expired-session handling both clear only in-memory auth state.
function clearAuth(message) {
  if (authExpiryTimer) {
    clearTimeout(authExpiryTimer);
    authExpiryTimer = null;
  }

  authToken = null;
  currentUser = null;
  setLogoutButtonsVisible(false);

  const status = document.getElementById('a5-login-status');
  const password = document.getElementById('a5-password');
  password.value = '';
  status.textContent = message;
  showOnboardingView(5);
}

function scheduleAuthExpiry(token) {
  if (authExpiryTimer) {
    clearTimeout(authExpiryTimer);
    authExpiryTimer = null;
  }

  try {
    const encodedPayload = token.split('.')[1];
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));

    if (typeof payload.exp !== 'number') return true;

    // JWT exp is in seconds; Date.now() and setTimeout use milliseconds.
    const delay = payload.exp * 1000 - Date.now();
    if (delay <= 0) {
      clearAuth('Session expired. Please log in again.');
      return false;
    }

    // This timer only improves the UI; the API still verifies every token.
    authExpiryTimer = setTimeout(() => {
      authExpiryTimer = null;
      clearAuth('Session expired. Please log in again.');
    }, delay);
    return true;
  } catch (err) {
    // If decoding fails, let the API verify the token on the next request.
    return true;
  }
}

function logoutUser() {
  clearAuth('Logged out.');
}

logoutButton?.addEventListener('click', logoutUser);
trailsLogoutButton?.addEventListener('click', logoutUser);

// Protected API requests use this event when the server rejects an expired token.
window.addEventListener('auth:expired', () => {
  clearAuth('Session expired. Please log in again.');
});

async function registerUser() {
  const form = document.getElementById('a4-register-form');
  const button = document.getElementById('a4-register-button');
  const status = document.getElementById('a4-register-status');
  const username = document.getElementById('a4-username');
  const password = document.getElementById('a4-password');

  // Prevent duplicate requests while a registration request is in progress.
  if (button.disabled) return;

  const usernameValid = validateA4Username();
  const passwordValid = validateA4Password();
  if (!usernameValid || !passwordValid) {
    status.textContent = 'Please correct the highlighted fields.';
    return;
  }

  button.disabled = true;
  status.textContent = 'Creating account...';

  try {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.value, password: password.value }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.user) {
      status.textContent = data.error || 'Could not create the account. Please try again.';
      return;
    }

    // Registration does not return a token, so return to login instead of auto-login.
    const registeredUsername = username.value;
    form.reset();
    showOnboardingStep(5);
    document.getElementById('a5-username').value = registeredUsername;
    document.getElementById('a5-login-status').textContent =
      'Account created. Log in to continue.';
  } catch (err) {
    status.textContent = 'Could not connect to the API. Please try again.';
  } finally {
    button.disabled = false;
  }
}

async function loginUser() {
  const button = document.getElementById('a5-login-button');
  const status = document.getElementById('a5-login-status');
  const username = document.getElementById('a5-username');
  const password = document.getElementById('a5-password');

  // Prevent duplicate requests while a login request is already in progress.
  if (button.disabled) return;

  const usernameValid = validateA5Username();
  const passwordValid = validateA5Password();
  if (!usernameValid || !passwordValid) {
    status.textContent = 'Please correct the highlighted fields.';
    return;
  }

  button.disabled = true;
  status.textContent = 'Logging in...';

  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.value, password: password.value }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.token || !data.user) {
      status.textContent = data.error || 'Could not log in. Please try again.';
      return;
    }

    // Store only in memory; never use localStorage or sessionStorage.
    authToken = data.token;
    currentUser = data.user;
    if (!scheduleAuthExpiry(authToken)) return;
    setLogoutButtonsVisible(true);
    status.textContent = `Logged in as ${currentUser.username}.`;
    showTrailsView();
  } catch (err) {
    status.textContent = 'Could not connect to the API. Please try again.';
  } finally {
    button.disabled = false;
  }
}

// Handle API-backed A4 registration and A5 login without browser submission.
document.querySelectorAll('[data-auth-form]').forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();

    if (form.dataset.authForm === 'register') {
      await registerUser();
      return;
    }

    if (form.dataset.authForm === 'login') {
      await loginUser();
      return;
    }
  });
});
