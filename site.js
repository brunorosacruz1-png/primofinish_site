document.querySelectorAll(".cursor-ew-resize").forEach((frame) => {
  const before = frame.querySelectorAll("img")[1];
  const line = frame.querySelector(".w-0\\.5");
  const handle = frame.querySelector(".size-9");
  const move = (clientX) => {
    const rect = frame.getBoundingClientRect();
    const position = Math.min(96, Math.max(4, ((clientX - rect.left) / rect.width) * 100));
    if (before) before.style.clipPath = `inset(0 ${100 - position}% 0 0)`;
    if (line) line.style.left = `${position}%`;
    if (handle) handle.style.left = `${position}%`;
  };
  frame.addEventListener("pointermove", (event) => move(event.clientX));
  frame.addEventListener("pointerenter", (event) => move(event.clientX));
});

document.querySelectorAll("form[action*='formsubmit.co']").forEach((form) => {
  const buttons = [...form.querySelectorAll("button")].filter((button) =>
    ["Home", "Workplace"].includes(button.textContent.trim()),
  );
  const location = form.querySelector('input[name="car_location"]');
  const selected = new Set();
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const label = button.textContent.trim();
      if (selected.has(label)) selected.delete(label);
      else selected.add(label);
      const on = selected.has(label);
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.className = on
        ? "rounded-lg border text-base font-semibold border-gold bg-gold text-on-gold"
        : "rounded-lg border text-base font-semibold border-line bg-paper text-ink hover:border-gold";
      if (location) {
        location.value = ["Home", "Workplace"].filter((item) => selected.has(item)).join(", ");
      }
    });
  });

  const fileInput = form.querySelector('input[type="file"]');
  const chosen = [];
  const list = document.createElement("ul");
  list.className = "mt-2 grid grid-cols-4 gap-2";
  fileInput?.closest("label")?.insertAdjacentElement("afterend", list);

  fileInput?.addEventListener("change", () => {
    for (const file of fileInput.files || []) {
      if (chosen.length >= 4) break;
      if (!file.type.startsWith("image/")) {
        showError(form, "Photos need to be JPG, PNG or WEBP.");
        continue;
      }
      chosen.push({ file, url: URL.createObjectURL(file) });
    }
    fileInput.value = "";
    drawPhotos();
  });

  function drawPhotos() {
    list.innerHTML = "";
    chosen.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "relative";
      const img = document.createElement("img");
      img.src = item.url;
      img.alt = `Damage photo ${index + 1}`;
      img.className = "aspect-square w-full rounded-lg object-cover";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "absolute top-1 right-1 rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-paper";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        URL.revokeObjectURL(item.url);
        chosen.splice(index, 1);
        drawPhotos();
      });
      li.append(img, remove);
      list.appendChild(li);
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const stay = window.scrollY;
    if (!chosen.length) {
      showError(form, "Add at least one photo of the damage.");
      return;
    }
    if (location && !location.value) {
      showError(form, "Choose Home, Workplace, or both.");
      return;
    }
    try {
      form.querySelectorAll("input[data-photo]").forEach((input) => input.remove());
      const ready = [];
      for (let index = 0; index < chosen.length; index += 1) {
        ready.push(await shrinkPhoto(chosen[index].file, index));
      }
      ready.forEach((file) => {
        const transfer = new DataTransfer();
        transfer.items.add(file);
        const attachment = document.createElement("input");
        attachment.type = "file";
        attachment.name = "attachment";
        attachment.hidden = true;
        attachment.dataset.photo = "1";
        attachment.files = transfer.files;
        form.appendChild(attachment);
      });
      const subject = form.querySelector('input[name="_subject"]');
      const reply = form.querySelector('input[name="reply"]');
      if (subject) subject.value = `Free estimate — ${ready.length} photos`;
      if (reply) {
        reply.value = `${ready.length} separate photo${ready.length === 1 ? "" : "s"} attached: ${ready.map((file) => file.name).join(", ")}.`;
      }
      const frame = form.ownerDocument.querySelector('iframe[name="estimate-frame"]');
      if (frame) {
        frame.addEventListener(
          "load",
          () => {
            showSent(form);
            window.scrollTo(0, stay);
          },
          { once: true },
        );
      }
      form.submit();
      window.scrollTo(0, stay);
    } catch {
      showError(form, "That photo could not be read. Choose a JPG or PNG of the panel.");
    }
  });
});

const menuButton = document.querySelector('button[aria-label="Open menu"]');
const desktopNav = document.querySelector("header nav");
if (menuButton && desktopNav) {
  const panel = document.createElement("nav");
  panel.className = "hidden border-t border-line bg-white px-4 py-3 lg:hidden";
  desktopNav.querySelectorAll("a").forEach((link) => {
    const item = document.createElement("a");
    item.href = link.getAttribute("href");
    item.className = "block py-3 text-base font-medium";
    item.textContent = link.textContent;
    panel.appendChild(item);
  });
  menuButton.closest("div")?.parentElement?.appendChild(panel);
  menuButton.addEventListener("click", () => {
    panel.classList.toggle("hidden");
    menuButton.setAttribute("aria-expanded", panel.classList.contains("hidden") ? "false" : "true");
  });
}

document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
  let data;
  try {
    data = JSON.parse(script.textContent || "");
  } catch {
    return;
  }
  if (data["@type"] !== "FAQPage") return;
  const buttons = [...document.querySelectorAll("main button[aria-expanded]")];
  data.mainEntity.forEach((item, index) => {
    const button = buttons[index];
    if (!button) return;
    let answer = button.nextElementSibling;
    if (!answer || answer.tagName !== "P") {
      answer = document.createElement("p");
      answer.className = "pb-4 text-sm text-ink-soft";
      answer.hidden = button.getAttribute("aria-expanded") !== "true";
      answer.textContent = item.acceptedAnswer.text;
      button.after(answer);
    }
    button.addEventListener("click", () => {
      const open = answer.hidden;
      buttons.forEach((other, otherIndex) => {
        const text = other.nextElementSibling;
        if (text && text.tagName === "P") text.hidden = otherIndex !== index || !open;
        other.setAttribute("aria-expanded", other === button && open ? "true" : "false");
      });
      answer.hidden = !open;
    });
  });
});

function showError(form, message) {
  let note = form.querySelector("[data-form-note]");
  if (!note) {
    note = document.createElement("p");
    note.dataset.formNote = "1";
    note.className = "mt-3 text-sm font-medium text-gold-deep";
    form.querySelector('button[type="submit"]')?.before(note);
  }
  note.textContent = message;
}

function showSent(form) {
  form.outerHTML =
    '<div class="rounded-2xl border border-line bg-card p-6 shadow-sm"><p class="font-display text-3xl font-bold text-ink">Estimate request sent</p><p class="mt-3 text-ink-soft">Your details and photos are on their way to Primo Finish. We will text and email the repair estimate. Nothing is charged on this page.</p></div>';
}

async function shrinkPhoto(file, index) {
  const bitmap = await createImageBitmap(file);
  const max = 2000;
  const scale = Math.min(1, max / bitmap.width, max / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("photo"))), "image/jpeg", 0.9);
  });
  return new File([blob], `damage-${index + 1}.jpg`, { type: "image/jpeg" });
}
