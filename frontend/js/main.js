// ==========================================================
// TrustGuard AI - Shared script (navbar, footer, animations)
// ==========================================================

const NAV_ITEMS = [
  { href: "index.html", label: "Home" },
  { href: "analyze.html", label: "Analyse Message" },
  { href: "url-checker.html", label: "URL Checker" },
  { href: "before-you-click.html", label: "Before You Click" },
  { href: "quiz.html", label: "Scam Quiz" },
  { href: "about.html", label: "About" },
];

const SHIELD_SVG = `
<svg viewBox="0 0 24 24" fill="none" stroke="#FAAA48" stroke-width="2"
     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z"/>
  <path d="M8.5 12l2.5 2.5L16 9.5"/>
</svg>`;

function buildNavbar() {
  const currentPage = location.pathname.split("/").pop() || "index.html";

  const links = NAV_ITEMS.map((item) => {
    const active = item.href === currentPage ? "active" : "";
    return `<li><a href="${item.href}" class="${active}">${item.label}</a></li>`;
  }).join("");

  const header = document.getElementById("site-header");
  if (!header) return;

  header.innerHTML = `
    <nav class="navbar">
      <div class="container nav-inner">
        <a href="index.html" class="logo">${SHIELD_SVG}<div>TrustGuard <span>AI</span></div></a>
        <button class="nav-toggle" id="navToggle" aria-label="Open menu">&#9776;</button>
        <ul class="nav-links" id="navLinks">${links}</ul>
      </div>
    </nav>`;

  document.getElementById("navToggle").addEventListener("click", () => {
    document.getElementById("navLinks").classList.toggle("open");
  });
}

function buildFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;

  footer.innerHTML = `
    <div class="footer">
      <div class="container">
        <p><strong>TrustGuard AI</strong> &mdash; Detect Threats. Verify Trust. Stay Protected.</p>
        <p>TrustGuard AI gives guidance, not guarantees. A result is never proof that a message is safe.</p>
        <p>&copy; ${new Date().getFullYear()} TrustGuard AI &middot; College Project Prototype</p>
      </div>
    </div>`;
}

function setupRevealOnScroll() {
  const items = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  items.forEach((el) => observer.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  buildNavbar();
  buildFooter();
  setupRevealOnScroll();
});