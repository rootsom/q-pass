const QUOTES = [
  ["CYBER AWARENESS", "Your password is a key. Never leave it under the digital doormat."],
  ["CYBER AWARENESS", "Think before you click. One careless moment can open many doors."],
  ["CYBER AWARENESS", "A strong password is your first line of digital defence."],
  ["CYBER AWARENESS", "Convenience is temporary. A compromised account can be costly."],
  ["CYBER AWARENESS", "Trust is earned. Verify before you share."],
  ["CYBER AWARENESS", "Your digital footprint remembers what you forget."],
  ["CYBER AWARENESS", "The weakest link in security is often an unchecked assumption."],
  ["CYBER AWARENESS", "Lock your screen. Protect your world."],
  ["CYBER AWARENESS", "Security is not a product. It is a habit."],
  ["CYBER AWARENESS", "A little caution today prevents a lot of trouble tomorrow."],
  ["QUANTUM THINKING", "In a world of possibilities, uncertainty is a powerful thing."],
  ["QUANTUM THINKING", "The future belongs to those who prepare for the unknown."],
  ["QUANTUM THINKING", "Think beyond the bits. Question the boundaries."],
  ["QUANTUM THINKING", "Tomorrow's security begins with today's curiosity."],
  ["QUANTUM THINKING", "Every great breakthrough begins with a different perspective."],
  ["QUANTUM THINKING", "The universe is complex. Your security should be thoughtful."],
  ["QUANTUM THINKING", "Explore the unknown. Protect what matters."],
  ["QUANTUM THINKING", "A new era of computing demands a new era of thinking."],
  ["DIGITAL WISDOM", "Knowledge is power. Knowing what to protect is wisdom."],
  ["DIGITAL WISDOM", "Stay curious. Stay alert. Stay secure."],
  ["DIGITAL WISDOM", "Behind every strong system is a stronger idea."],
  ["DIGITAL WISDOM", "Technology moves fast. Awareness keeps you ahead."],
  ["DIGITAL WISDOM", "Build with curiosity. Protect with intention."],
  ["DIGITAL WISDOM", "The best defence begins with a question."],
  ["DIGITAL WISDOM", "Your data tells a story. Make sure you control it."],
  ["DIGITAL WISDOM", "Innovation has no limits. Responsibility should have none either."],
  ["DIGITAL WISDOM", "Stay one step ahead of what you cannot see."],
  ["DIGITAL WISDOM", "The digital world rewards the prepared mind."]
];

function randomIndex(max) {
  if (!Number.isSafeInteger(max) || max < 1) {
    throw new RangeError("Invalid quote collection.");
  }
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure randomness is unavailable in this browser.");
  }

  const range = 0x100000000;
  const limit = Math.floor(range / max) * max;
  const sample = new Uint32Array(1);
  do {
    globalThis.crypto.getRandomValues(sample);
  } while (sample[0] >= limit);

  return sample[0] % max;
}

export function initCyberCards(getPassword) {
  const $ = (id) => document.getElementById(id);

  const categorySelect = $("card-category");
  const maskInput = $("card-mask");
  const previewPassword = $("card-password");
  const previewQuote = $("card-quote");
  const previewQuoteLabel = $("card-quote-label");
  const copyButton = $("card-copy");
  const shuffleButton = $("card-shuffle");
  const downloadButton = $("card-download");
  const status = $("card-status");

  if (
    !categorySelect || !maskInput || !previewPassword ||
    !previewQuote || !previewQuoteLabel || !copyButton ||
    !shuffleButton || !downloadButton || !status
  ) {
    return { refresh() {} };
  }

  let currentQuote = QUOTES[randomIndex(QUOTES.length)];

  function displayedPassword(password) {
    return maskInput.checked ? "•".repeat(Math.min(Array.from(password).length, 48)) : password;
  }

  function selectQuote() {
    const category = categorySelect.value;
    const pool = category === "all"
      ? QUOTES
      : QUOTES.filter(([label]) => {
          if (category === "cyber") return label === "CYBER AWARENESS";
          if (category === "quantum") return label === "QUANTUM THINKING";
          if (category === "wisdom") return label === "DIGITAL WISDOM";
          return true;
        });

    currentQuote = pool[randomIndex(pool.length)];
    render();
  }

  function render() {
    const password = getPassword() || "";
    previewPassword.textContent = password
      ? displayedPassword(password)
      : "Generate a password first";

    previewQuoteLabel.textContent = currentQuote[0];
    previewQuote.textContent = `“${currentQuote[1]}”`;

    copyButton.disabled = !password;
    downloadButton.disabled = !password;

    status.textContent = password
      ? "Your card is ready. Copy or export when you choose."
      : "Generate a password to enable card actions.";
  }

  function fitPassword(ctx, password, maxWidth, maxFontSize) {
    let size = maxFontSize;
    ctx.font = `600 ${size}px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif`;
    while (ctx.measureText(password).width > maxWidth && size > 24) {
      size -= 2;
      ctx.font = `600 ${size}px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif`;
    }
    return size;
  }

  function drawCard(password) {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1000;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable.");

    const bg = ctx.createLinearGradient(0, 0, 1600, 1000);
    bg.addColorStop(0, "#24251f");
    bg.addColorStop(0.48, "#111412");
    bg.addColorStop(1, "#292316");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1000);

    const glow = ctx.createRadialGradient(800, 470, 30, 800, 470, 760);
    glow.addColorStop(0, "rgba(205,174,94,0.12)");
    glow.addColorStop(1, "rgba(205,174,94,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1600, 1000);

    // Fine geometric background texture.
    ctx.save();
    ctx.strokeStyle = "rgba(213,189,114,0.055)";
    ctx.lineWidth = 2;
    for (let x = 80; x < 1600; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1000);
      ctx.stroke();
    }
    for (let y = 80; y < 1000; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1600, y);
      ctx.stroke();
    }
    ctx.restore();

    // Double frame and clipped corner details.
    ctx.strokeStyle = "#927b47";
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, 1532, 932);
    ctx.strokeStyle = "rgba(213,189,114,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(49, 49, 1502, 902);

    ctx.strokeStyle = "#c7aa63";
    ctx.lineWidth = 5;
    const corners = [
      [75, 145, 75, 75, 145, 75],
      [1455, 75, 1525, 75, 1525, 145],
      [75, 855, 75, 925, 145, 925],
      [1455, 925, 1525, 925, 1525, 855]
    ];
    for (const [x1, y1, x2, y2, x3, y3] of corners) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    }

    // Minimal brand signature.
    ctx.fillStyle = "#d5bd72";
    ctx.beginPath();
    ctx.arc(116, 118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#171710";
    ctx.font = "bold 38px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Q", 116, 118);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#e6d39a";
    ctx.font = "bold 24px Arial, sans-serif";
    ctx.fillText("Q-PASS", 164, 126);

    ctx.textAlign = "right";
    ctx.fillStyle = "#a99a70";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.fillText("DIGITAL / PRIVATE", 1480, 122);

    // Password is the visual centrepiece.
    const shown = maskInput.checked
      ? "•".repeat(Math.min(Array.from(password).length, 48))
      : password;

    const maxWidth = 1320;
    const chars = Array.from(shown);
    let lines = [];
    let line = "";
    let fontSize = 64;

    for (const char of chars) {
      const candidate = line + char;
      ctx.font = `600 ${fontSize}px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif`;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);

    while (lines.length > 2 && fontSize > 30) {
      fontSize -= 4;
      lines = [];
      line = "";
      ctx.font = `600 ${fontSize}px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif`;
      for (const char of chars) {
        const candidate = line + char;
        if (ctx.measureText(candidate).width > maxWidth && line) {
          lines.push(line);
          line = char;
        } else {
          line = candidate;
        }
      }
      if (line) lines.push(line);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(213,189,114,0.25)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#f0d993";
    ctx.font = `600 ${fontSize}px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif`;

    const lineHeight = fontSize * 1.42;
    const passwordCenterY = 440;
    const firstY = passwordCenterY - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((part, index) => {
      ctx.fillText(part, 800, firstY + index * lineHeight, maxWidth);
    });
    ctx.shadowBlur = 0;

    // Subtle ornament between the password and its message.
    ctx.strokeStyle = "rgba(213,189,114,0.62)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(650, 590);
    ctx.lineTo(950, 590);
    ctx.stroke();
    ctx.fillStyle = "#d5bd72";
    ctx.beginPath();
    ctx.moveTo(800, 579);
    ctx.lineTo(811, 590);
    ctx.lineTo(800, 601);
    ctx.lineTo(789, 590);
    ctx.closePath();
    ctx.fill();

    // Quote sits immediately below the password.
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#cbb477";
    ctx.font = "bold 16px Arial, sans-serif";
    ctx.fillText(currentQuote[0], 800, 665);

    ctx.fillStyle = "#eee9dc";
    ctx.font = "italic 31px Georgia, serif";
    const quoteWords = currentQuote[1].split(/\s+/);
    const quoteLines = [];
    let quoteLine = "";
    for (const word of quoteWords) {
      const candidate = quoteLine ? `${quoteLine} ${word}` : word;
      if (ctx.measureText(candidate).width > 1120 && quoteLine) {
        quoteLines.push(quoteLine);
        quoteLine = word;
      } else {
        quoteLine = candidate;
      }
    }
    if (quoteLine) quoteLines.push(quoteLine);

    const visibleQuoteLines = quoteLines.slice(0, 2);
    visibleQuoteLines.forEach((part, index) => {
      ctx.fillText(`“${part}${index === visibleQuoteLines.length - 1 && quoteLines.length > 2 ? "…" : ""}”`, 800, 720 + index * 43, 1180);
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#89897f";
    ctx.font = "bold 12px Arial, sans-serif";
    ctx.fillText("GENERATED LOCALLY", 100, 900);
    ctx.textAlign = "right";
    ctx.fillText("KEEP THIS CARD PRIVATE", 1500, 900);

    return canvas;
  }

  async function copyPassword() {
    const password = getPassword() || "";
    if (!password) {
      render();
      return;
    }

    if (!navigator.clipboard?.writeText) {
      status.textContent = "Clipboard access unavailable. Reveal the password and copy it manually.";
      return;
    }

    copyButton.disabled = true;
    try {
      await navigator.clipboard.writeText(password);
      status.textContent = "Password copied after your request. Clipboard history may retain it.";
    } catch {
      status.textContent = "Copy failed. Check browser clipboard permissions and try again.";
    } finally {
      copyButton.disabled = !getPassword();
    }
  }

  async function downloadCard() {
    const password = getPassword() || "";
    if (!password) {
      render();
      return;
    }

    downloadButton.disabled = true;
    status.textContent = "Preparing your card…";

    try {
      const canvas = drawCard(password);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("PNG export failed."));
        }, "image/png");
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "q-pass-cyber-card.png";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      status.textContent = "Your PNG card has been prepared.";
    } catch (error) {
      status.textContent = error.message || "Unable to export the card.";
    } finally {
      downloadButton.disabled = !getPassword();
    }
  }

  categorySelect.addEventListener("change", selectQuote);
  maskInput.addEventListener("change", render);
  copyButton.addEventListener("click", copyPassword);
  shuffleButton.addEventListener("click", selectQuote);
  downloadButton.addEventListener("click", downloadCard);

  render();
  return { refresh: render };
}