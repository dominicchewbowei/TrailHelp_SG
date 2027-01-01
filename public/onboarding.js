/*
// Static A1 onboarding review.
// The controls in onboarding.html were intentionally disabled because A2–A5
// screens and their navigation had not been implemented yet.
// Future steps can add navigation here without changing the visual layout.
*/

const onboardingSteps = document.querySelectorAll('[data-onboarding-step]');
const nextButton = document.getElementById('onboarding-next');
const backButton = document.getElementById('onboarding-back');
const a2NextButton = document.getElementById('onboarding-a2-next');
const skipButtons = document.querySelectorAll('[data-onboarding-skip]');
const navigationButtons = document.querySelectorAll('[data-onboarding-go]');

// Show only the requested onboarding step and hide the other steps.
function showOnboardingStep(stepNumber) {
  onboardingSteps.forEach(step => {
    step.hidden = step.dataset.onboardingStep !== String(stepNumber);
  });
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

// Validate on submit attempts too, but never authenticate or submit the form.
document.querySelectorAll('[data-static-auth-form]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();

    if (form.querySelector('#a4-username')) {
      validateA4Username();
      validateA4Password();
    } else {
      validateA5Username();
      validateA5Password();
    }
  });
});
