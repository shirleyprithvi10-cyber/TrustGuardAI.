// ==========================================================
// URL Checker page: collects the address, calls the API, opens the report
// ==========================================================

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("urlInput");
  const errorBox = document.getElementById("errorBox");
  const checkBtn = document.getElementById("checkBtn");
  const clearBtn = document.getElementById("clearBtn");

  renderModeBanner(document.getElementById("modeBanner"));

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");
  }
  function hideError() {
    errorBox.classList.add("hidden");
  }

  document.querySelectorAll("[data-sample]").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.sample;
      hideError();
      input.focus();
    });
  });

  clearBtn.addEventListener("click", () => {
    input.value = "";
    hideError();
    input.focus();
  });

  async function runCheck() {
    hideError();
    const url = input.value.trim();

    if (!url) {
      showError("Please enter a web address to check.");
      return;
    }

    checkBtn.disabled = true;
    checkBtn.textContent = "Checking...";

    try {
      const result = await checkUrl(url);
      ReportStore.save(result);
      window.location.href = "report.html";
    } catch (err) {
      showError(err.message || "Something went wrong. Please try again.");
      checkBtn.disabled = false;
      checkBtn.textContent = "Check URL";
    }
  }

  checkBtn.addEventListener("click", runCheck);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") runCheck();
  });
});