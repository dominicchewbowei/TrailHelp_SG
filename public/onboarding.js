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

// Static forms must not submit or authenticate anywhere in this review step.
document.querySelectorAll('[data-static-auth-form]').forEach(form => {
  form.addEventListener('submit', event => event.preventDefault());
});
