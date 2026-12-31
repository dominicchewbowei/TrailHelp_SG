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

// Show only the requested onboarding step and hide the other steps.
function showOnboardingStep(stepNumber) {
  onboardingSteps.forEach(step => {
    step.hidden = step.dataset.onboardingStep !== String(stepNumber);
  });
}

// A1 Next opens A2; A2 Back returns to A1.
// A2 Next and all Skip controls open A3.
// A4/A5 account controls remain disabled until those screens are implemented.
nextButton?.addEventListener('click', () => showOnboardingStep(2));
backButton?.addEventListener('click', () => showOnboardingStep(1));
a2NextButton?.addEventListener('click', () => showOnboardingStep(3));
skipButtons.forEach(button => {
  button.addEventListener('click', () => showOnboardingStep(3));
});
