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
    ["Call", "Text", "Email"].includes(button.textContent.trim()),
  );
  const location = form.querySelector('input[name="contact_method"]');
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const label = button.textContent.trim();
      const on = button.getAttribute("aria-pressed") !== "true";
      buttons.forEach((other) => {
        const selected = on && other === button;
        other.setAttribute("aria-pressed", selected ? "true" : "false");
        other.className = selected
          ? "rounded-lg border text-base font-semibold border-gold bg-gold text-on-gold"
          : "rounded-lg border text-base font-semibold border-line bg-paper text-ink hover:border-gold";
      });
      if (location) location.value = on ? label : "";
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
      if (!file.type.startsWith("image/") && file.type !== "") {
        showError(form, "Photos need to be pictures from your camera.");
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
    const button = form.querySelector('button[type="submit"]');
    if (!chosen.length) {
      showError(form, "Add at least one photo of the damage.");
      return;
    }
    if (location && !location.value) {
      showError(form, "Choose Call, Text or Email.");
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = "Sending photos…";
    }
    try {
      form.querySelectorAll("input[data-photo]").forEach((input) => input.remove());
      const bundle = await stitchPhotos(chosen.map((item) => item.file));
      const attachment = document.createElement("input");
      attachment.type = "file";
      attachment.name = "attachment";
      attachment.dataset.photo = "1";
      attachment.style.position = "absolute";
      attachment.style.left = "-9999px";
      form.appendChild(attachment);
      const transfer = new DataTransfer();
      transfer.items.add(bundle);
      attachment.files = transfer.files;
      const subject = form.querySelector('input[name="_subject"]');
      const reply = form.querySelector('input[name="reply"]');
      if (subject) {
        const person = form.querySelector('input[name="name"]')?.value.trim() || "No name";
        const suburb = form.querySelector('input[name="suburb"]')?.value.trim() || "No suburb";
        subject.value = `Form Estimate - ${person} - ${suburb} - ${chosen.length} photos`;
      }
      if (reply) {
        reply.value = `All ${chosen.length} photos are in the one attached picture, labelled Photo 1 onwards.`;
      }
      let captcha = form.querySelector('input[name="_captcha"]');
      if (!captcha) {
        captcha = document.createElement("input");
        captcha.type = "hidden";
        captcha.name = "_captcha";
        form.appendChild(captcha);
      }
      captcha.value = "false";
      form.querySelector('input[name="_next"]')?.remove();
      form.querySelector('input[name="_autoresponse"]')?.remove();
      const frame = form.ownerDocument.querySelector('iframe[name="estimate-frame"]');
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        showSent(form);
        window.scrollTo(0, stay);
      };
      if (frame) frame.addEventListener("load", finish, { once: true });
      window.setTimeout(finish, 12000);
      form.setAttribute("action", "https://formsubmit.co/admin@primofinish.com.au");
      form.setAttribute("target", "estimate-frame");
      form.submit();
      window.scrollTo(0, stay);
    } catch {
      if (button) {
        button.disabled = false;
        button.textContent = "Send for a free estimate";
      }
      showError(form, "The estimate was not sent. Try again, or call 0402 223 391.");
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
    '<div class="rounded-2xl border border-line bg-card p-6 shadow-sm"><p class="font-display text-3xl font-bold text-ink">Estimate request sent</p><p class="mt-3 text-ink-soft">Your details and photos are on their way to Primo Finish. We will text and email the repair estimate as soon as possible.</p></div>';
}

async function stitchPhotos(files) {
  const bitmaps = await Promise.all(files.map((file) => createImageBitmap(file)));
  let edge = 2400;
  let quality = 0.9;
  let blob = await drawSheet(bitmaps, edge, quality);
  const limit = 6 * 1024 * 1024;
  while (blob.size > limit && (quality > 0.8 || edge > 1400)) {
    if (quality > 0.8) quality = Math.round((quality - 0.05) * 100) / 100;
    else edge = Math.round(edge * 0.9);
    blob = await drawSheet(bitmaps, edge, quality);
  }
  bitmaps.forEach((bitmap) => bitmap.close());
  return new File([blob], "damage-photos.jpg", { type: "image/jpeg" });
}

function drawSheet(bitmaps, edge, quality) {
  const cols = bitmaps.length === 1 ? 1 : 2;
  const rows = Math.ceil(bitmaps.length / cols);
  const label = 56;
  const gap = 20;
  const maxSide = 4000;
  const cell = Math.min(
    edge,
    Math.floor((maxSide - gap * (cols + 1)) / cols),
    Math.floor((maxSide - gap * (rows + 1) - label * rows) / rows),
  );
  const boxes = bitmaps.map((bitmap) => {
    const scale = Math.min(1, cell / bitmap.width, cell / bitmap.height);
    return {
      width: Math.max(1, Math.round(bitmap.width * scale)),
      height: Math.max(1, Math.round(bitmap.height * scale)),
    };
  });
  const colWidth = Array.from({ length: cols }, (_, col) =>
    Math.max(...boxes.filter((_, index) => index % cols === col).map((box) => box.width), 1),
  );
  const rowHeight = Array.from({ length: rows }, (_, row) =>
    Math.max(
      ...boxes.filter((_, index) => Math.floor(index / cols) === row).map((box) => box.height),
      1,
    ),
  );
  const canvas = document.createElement("canvas");
  canvas.width = colWidth.reduce((sum, width) => sum + width, 0) + gap * (cols + 1);
  canvas.height = rowHeight.reduce((sum, height) => sum + height + label, 0) + gap * (rows + 1);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("photo");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = "bold 40px sans-serif";
  bitmaps.forEach((bitmap, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = gap + colWidth.slice(0, col).reduce((sum, width) => sum + width + gap, 0);
    const y = gap + rowHeight.slice(0, row).reduce((sum, height) => sum + height + label + gap, 0);
    context.fillStyle = "#141414";
    context.fillText(`Photo ${index + 1}`, x, y + 42);
    context.drawImage(bitmap, x, y + label, boxes[index].width, boxes[index].height);
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("photo"))),
      "image/jpeg",
      quality,
    );
  });
}
