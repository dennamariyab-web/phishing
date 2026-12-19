/* =========================================================
   PhishGuard — Beginner-Friendly Simulation Script
   ---------------------------------------------------------
   SECURITY RULES FOLLOWED IN THIS FILE:
   1. Never save passwords (no localStorage, sessionStorage,
      cookies, or variables holding password values).
   2. Never log credentials (no console.log of user input).
   3. Never transmit passwords (only the dummy email is sent
      to the local Flask endpoint /api/submissions).
   4. Never display the submitted password back on the page.
   5. Use textContent (not innerHTML) when updating text to
      help prevent Cross-Site Scripting (XSS).
   ========================================================= */

// Wait until the HTML document has loaded before grabbing elements
document.addEventListener("DOMContentLoaded", () => {
  // 1. Grab references to the HTML elements we need
  const loginForm = document.getElementById("login-form");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const togglePasswordBtn = document.getElementById("toggle-password-btn");
  const formError = document.getElementById("form-error");

  const loginCard = document.getElementById("login-card");
  const educationPanel = document.getElementById("education-panel");
  const eduTitle = document.getElementById("edu-title");
  const tryAgainBtn = document.getElementById("try-again-btn");

  const hintToggleBtn = document.getElementById("hint-toggle-btn");
  const urlHint = document.getElementById("url-hint");

  const flagCheckboxes = document.querySelectorAll(".flag-check");
  const checklistFeedback = document.getElementById("checklist-feedback");
  const saveStatus = document.getElementById("save-status");

  // Helper function: show an inline validation error message safely
  function showError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  // Helper function: clear and hide the error message
  function clearError() {
    formError.textContent = "";
    formError.hidden = true;
  }

  // Helper function: wipe both input fields immediately
  function clearCredentialFields() {
    emailInput.value = "";
    passwordInput.value = "";
    passwordInput.type = "password";
    togglePasswordBtn.textContent = "Show";
    togglePasswordBtn.setAttribute("aria-pressed", "false");
    togglePasswordBtn.setAttribute("aria-label", "Show dummy password");
  }

  // Helper function: update the interactive red-flag checklist counter
  function updateChecklistMessage() {
    const totalFlags = flagCheckboxes.length;
    let checkedCount = 0;

    flagCheckboxes.forEach((box) => {
      if (box.checked) {
        checkedCount += 1;
      }
    });

    if (checkedCount === 0) {
      checklistFeedback.textContent =
        `0 of ${totalFlags} red flags checked — tick the clues you spotted above!`;
    } else if (checkedCount < totalFlags) {
      checklistFeedback.textContent =
        `Nice catch! You spotted ${checkedCount} of ${totalFlags} red flags.`;
    } else {
      checklistFeedback.textContent =
        `Great work! You spotted all ${totalFlags} phishing red flags.`;
    }
  }

  // 2. Toggle hint explaining the suspicious simulated URL
  hintToggleBtn.addEventListener("click", () => {
    const isExpanded = hintToggleBtn.getAttribute("aria-expanded") === "true";
    hintToggleBtn.setAttribute("aria-expanded", String(!isExpanded));
    urlHint.hidden = isExpanded;
  });

  // 3. Toggle password visibility (UI convenience only)
  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
    togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
    togglePasswordBtn.setAttribute(
      "aria-label",
      isHidden ? "Hide dummy password" : "Show dummy password"
    );
  });

  // Helper function: record ONLY non-sensitive metadata (dummy email) to local Flask + SQLite
  async function recordSimulationAttempt(dummyEmail) {
    if (!saveStatus) {
      return;
    }

    saveStatus.textContent = " Recording non-sensitive training log...";

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // SECURITY: Strictly send ONLY the dummy email — never a password field
        body: JSON.stringify({ email: dummyEmail }),
      });

      if (!response.ok) {
        let reason = "Local results log could not save this entry.";
        try {
          const errData = await response.json();
          if (errData && typeof errData.error === "string") {
            reason = errData.error;
          }
        } catch (_parseErr) {
          // Keep default message when response isn't JSON
        }
        saveStatus.textContent = ` ${reason}`;
        return;
      }

      const data = await response.json();
      saveStatus.textContent =
        ` Recorded for the administrator as Participant ${data.participant_id} (no password stored).`;
    } catch (_error) {
      // Gracefully keep the simulation working even if opened offline without Flask
      saveStatus.textContent =
        " Start the local Flask server (app.py) to record attempts for the administrator.";
    }
  }

  // 4. Handle Demo Login form submission
  loginForm.addEventListener("submit", (event) => {
    // Stop the browser from reloading the page or sending form data directly
    event.preventDefault();
    clearError();

    // Check email format
    const dummyEmail = emailInput.value.trim();
    if (dummyEmail === "" || !emailInput.checkValidity()) {
      showError("Please enter a valid-looking fictional email address (for example, demo@campus-portal.example).");
      emailInput.focus();
      return;
    }

    // Check only whether the password field is empty — do NOT store its value in any variable
    if (passwordInput.value.trim().length === 0) {
      showError("Please enter a fake/dummy password (for example, demo123) to run the simulation.");
      passwordInput.focus();
      return;
    }

    // SECURITY STEP: Immediately erase both fields before doing anything else.
    // The password is never saved, logged, transmitted, or displayed.
    clearCredentialFields();

    // Hide any open URL hint and switch from the login card to the educational panel
    urlHint.hidden = true;
    hintToggleBtn.setAttribute("aria-expanded", "false");
    loginCard.hidden = true;
    educationPanel.hidden = false;

    // Move keyboard focus to the feedback heading for better accessibility
    eduTitle.focus();

    // Send ONLY the dummy email to the local Flask + SQLite backend
    recordSimulationAttempt(dummyEmail);
  });

  // 5. Update checklist feedback whenever a learner ticks/unticks a red flag
  flagCheckboxes.forEach((box) => {
    box.addEventListener("change", updateChecklistMessage);
  });

  // 6. Reset the simulation when the user clicks "Back to Simulation"
  tryAgainBtn.addEventListener("click", () => {
    clearError();
    clearCredentialFields();
    if (saveStatus) {
      saveStatus.textContent = "";
    }

    // Reset all checklist boxes
    flagCheckboxes.forEach((box) => {
      box.checked = false;
    });
    updateChecklistMessage();

    // Switch back to the Campus Portal login card
    educationPanel.hidden = true;
    loginCard.hidden = false;
    emailInput.focus();
  });
});
