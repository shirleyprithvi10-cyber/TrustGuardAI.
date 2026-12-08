// ==========================================================
// Analyse page: collects the text, calls the API, opens the report
// ==========================================================

document.addEventListener("DOMContentLoaded", () => {
  const MAX_CHARS = 5000;

  const SAMPLES = {
    kyc:
      "URGENT: Your SBI account will be blocked today. Update your KYC immediately: " +
      "http://sbi-kyc-update.xyz/login and share the OTP received on your phone to avoid closure.",
    prize:
      "CONGRATULATIONS! You have won Rs 25,00,000 in the Lucky Customer Draw. " +
      "To claim your prize, send your Aadhaar number and bank details today.",
    notice:
      "Reminder: Internal Assessment 2 begins Monday, 15 Dec. The timetable is available on the " +
      "college portal under Exams. - Examination Cell"
  };

  const input = document.getElementById("messageInput");
  const counter = document.getElementById("charCount");
  const errorBox = document.getElementById("errorBox");
  const analyseBtn = document.getElementById("analyseBtn");
  const clearBtn = document.getElementById("clearBtn");

  renderModeBanner(document.getElementById("modeBanner"));

  function updateCount() {
    counter.textContent = `${input.value.length} / ${MAX_CHARS} characters`;
  }
  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");
  }
  function hideError() {
    errorBox.classList.add("hidden");
  }

  document.querySelectorAll("[data-sample]").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = SAMPLES[button.dataset.sample];
      updateCount();
      hideError();
      input.focus();
    });
  });

  clearBtn.addEventListener("click", () => {
    input.value = "";
    updateCount();
    hideError();
    input.focus();
  });

  input.addEventListener("input", updateCount);

  analyseBtn.addEventListener("click", async () => {
    hideError();
    const text = input.value.trim();

    if (text.length < 10) {
      showError("Please paste a message with at least 10 characters.");
      return;
    }

    analyseBtn.disabled = true;
    analyseBtn.textContent = "Analysing...";

    try {
      const result = await analyzeMessage(text);
      ReportStore.save(result);
      window.location.href = "report.html";
    } catch (err) {
      showError(err.message || "Something went wrong. Please try again.");
      analyseBtn.disabled = false;
      analyseBtn.textContent = "Analyse Message";
    }
  });

  updateCount();
});