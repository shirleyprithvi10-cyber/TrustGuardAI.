// ==========================================================
// Before You Click - checklist progress
// ==========================================================

document.addEventListener("DOMContentLoaded", () => {
  const items = document.querySelectorAll(".check-item");
  const text = document.getElementById("progressText");
  const fill = document.getElementById("progressFill");

  function update() {
    let done = 0;
    items.forEach((item) => {
      const checked = item.querySelector("input").checked;
      item.classList.toggle("done", checked);
      if (checked) done++;
    });

    const total = items.length;
    text.textContent = `${done} of ${total} completed`;
    fill.style.width = `${(done / total) * 100}%`;
  }

  items.forEach((item) => item.querySelector("input").addEventListener("change", update));
  update();
});