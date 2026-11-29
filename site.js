
const menuButton = document.querySelector("header button[aria-label]");
const mobileNav = document.getElementById("mobile-nav");
if (menuButton && mobileNav) {
  menuButton.addEventListener("click", () => {
    const open = mobileNav.hasAttribute("hidden");
    if (open) mobileNav.removeAttribute("hidden");
    else mobileNav.setAttribute("hidden", "");
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.setAttribute("hidden", "");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open menu");
    });
  });
}

document.querySelectorAll("#faq button").forEach((button) => {
  button.addEventListener("click", () => {
    const answer = button.nextElementSibling;
    const wasOpen = button.getAttribute("aria-expanded") === "true";
    document.querySelectorAll("#faq button").forEach((other) => {
      other.setAttribute("aria-expanded", "false");
      other.querySelector("svg")?.classList.remove("rotate-180");
      const para = other.nextElementSibling;
      if (para && para.tagName === "P") para.classList.add("hidden");
    });
    if (!wasOpen && answer && answer.tagName === "P") {
      button.setAttribute("aria-expanded", "true");
      button.querySelector("svg")?.classList.add("rotate-180");
      answer.classList.remove("hidden");
    }
  });
});

const form = document.getElementById("quote");
form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = [...form.querySelectorAll("input, textarea")].map((el) => el.value.trim());
  const [name, phone, suburb, vehicle, damage] = fields;
  if (!name || !phone || !damage) return;
  const body = [
    "Name: " + name,
    "Phone: " + phone,
    "Suburb: " + (suburb || "—"),
    "Vehicle: " + (vehicle || "—"),
    "",
    damage,
    "",
    "Photos: I'll send them by text to 0402 223 391.",
  ].join("\n");
  window.location.href =
    "mailto:admin@primofinish.com.au?subject=" +
    encodeURIComponent("Photo quote — Primo Finish") +
    "&body=" +
    encodeURIComponent(body);
});
