
// =====================================
// DOTFAR TOOLS - MAIN JAVASCRIPT
// =====================================

const $ = (id) => document.getElementById(id);

let toastTimeout;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Copy helper
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();

      const copied = document.execCommand("copy");
      area.remove();

      if (!copied) throw new Error("Copy failed");
    }

    showToast("با موفقیت کپی شد ✓");
  } catch {
    showToast("کپی انجام نشد!");
  }
}

// Number formatting
function faNumber(number) {
  return Number(number).toLocaleString("fa-IR");
}

// Download helper
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =====================================
// TOOL NAVIGATION
// =====================================

const toolNames = {
  qr: "ساخت QR Code",
  text: "شمارشگر متن",
  image: "تبدیل تصویر",
  compress: "فشرده‌ساز تصویر",
  password: "تولید رمز عبور",
  color: "تولیدکننده رنگ",
  timer: "تایمر و کرنومتر"
};

function activateTool(tool) {
  document.querySelectorAll(".tool-card").forEach(card => {
    card.classList.toggle("active", card.dataset.tool === tool);
  });

  document.querySelectorAll(".tool-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === `panel-${tool}`);
  });

  $("workspaceTitle").textContent = toolNames[tool];

  if (window.innerWidth < 750) {
    $("workspace").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

document.querySelectorAll(".tool-card").forEach(card => {
  card.addEventListener("click", () => {
    activateTool(card.dataset.tool);
  });
});

// =====================================
// SEARCH TOOLS
// =====================================

$("toolSearch").addEventListener("input", function () {
  const query = this.value.trim().toLocaleLowerCase();

  let visible = 0;

  document.querySelectorAll(".tool-card").forEach(card => {
    const text = card.textContent.toLocaleLowerCase();
    const matches = text.includes(query);

    card.style.display = matches ? "flex" : "none";

    if (matches) visible++;
  });

  $("toolCount").textContent = `${faNumber(visible)} ابزار`;

  if (query) {
    const first = [...document.querySelectorAll(".tool-card")]
      .find(card => card.style.display !== "none");

    if (first) {
      activateTool(first.dataset.tool);
    }
  }
});

// =====================================
// 1. QR CODE GENERATOR
// =====================================

$("generateQR").addEventListener("click", () => {
  const value = $("qrInput").value.trim();
  const size = Number($("qrSize").value);
  const color = $("qrColor").value;

  if (!value) {
    showToast("اول متن یا لینک رو وارد کن!");
    return;
  }

  if (typeof QRCode === "undefined") {
    showToast("کتابخانه QR بارگذاری نشده است.");
    return;
  }

  $("qrOutput").innerHTML = "";

  try {
    new QRCode($("qrOutput"), {
      text: value,
      width: size,
      height: size,
      colorDark: color,
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

    $("qrResult").classList.remove("hidden");
    showToast("QR Code ساخته شد ✓");
  } catch (error) {
    console.error(error);
    showToast("ساخت QR با خطا مواجه شد.");
  }
});

$("downloadQR").addEventListener("click", () => {
  const output = $("qrOutput");
  const canvas = output.querySelector("canvas");
  const img = output.querySelector("img");

  if (canvas) {
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, "dotfar-qr.png");
    });
  } else if (img && img.src) {
    const link = document.createElement("a");
    link.href = img.src;
    link.download = "dotfar-qr.png";
    link.click();
  } else {
    showToast("ابتدا QR بساز!");
  }
});

// =====================================
// 2. TEXT COUNTER
// =====================================

function updateTextStats() {
  const text = $("textInput").value;

  const words = text.trim()
    ? text.trim().split(/\s+/u).length
    : 0;

  const chars = [...text].length;

  const withoutSpaces = [...text.replace(/\s/gu, "")].length;

  const lines = text.length
    ? text.split(/\r\n|\r|\n/).length
    : 0;

  $("wordCount").textContent = faNumber(words);
  $("charCount").textContent = faNumber(chars);
  $("noSpaceCount").textContent = faNumber(withoutSpaces);
  $("lineCount").textContent = faNumber(lines);
}

$("textInput").addEventListener("input", updateTextStats);

$("copyText").addEventListener("click", () => {
  const text = $("textInput").value;

  if (!text.trim()) {
    showToast("متنی برای کپی وجود ندارد!");
    return;
  }

  copyText(text);
});

// =====================================
// IMAGE HELPERS
// =====================================

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => resolve({
      img,
      url
    });

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image load failed"));
    };

    img.src = url;
  });
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("Conversion failed"));
    }, type, quality);
  });
}

function createCanvas(img, background = null) {
  const canvas = document.createElement("canvas");

  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext("2d");

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(img, 0, 0);

  return canvas;
}

// =====================================
// 3. IMAGE CONVERTER
// =====================================

let imageFile = null;
let imageObjectURL = null;

$("imageInput").addEventListener("change", async function () {
  const file = this.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("لطفاً یک تصویر انتخاب کن.");
    this.value = "";
    return;
  }

  if (imageObjectURL) {
    URL.revokeObjectURL(imageObjectURL);
  }

  imageFile = file;

  imageObjectURL = URL.createObjectURL(file);

  $("imagePreview").src = imageObjectURL;
  $("imageInfo").textContent =
    `${file.name} | ${formatSize(file.size)}`;

  $("imagePreviewBox").classList.remove("hidden");
  $("convertImage").disabled = false;

  showToast("تصویر انتخاب شد ✓");
});

$("convertImage").addEventListener("click", async () => {
  if (!imageFile) return;

  const format = $("imageFormat").value;
  const button = $("convertImage");

  button.disabled = true;
  button.textContent = "در حال تبدیل...";

  let loaded;

  try {
    loaded = await loadImage(imageFile);

    // Keep transparent background for PNG and WebP.
    // JPG requires an opaque background.
    const canvas = createCanvas(
      loaded.img,
      format === "image/jpeg" ? "#ffffff" : null
    );

    const blob = await canvasToBlob(
      canvas,
      format,
      0.92
    );

    const extension = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp"
    }[format];

    downloadBlob(blob, `dotfar-image.${extension}`);

    showToast("تصویر تبدیل و دانلود شد ✓");

  } catch (error) {
    console.error(error);
    showToast("تبدیل تصویر انجام نشد.");
  } finally {
    if (loaded) URL.revokeObjectURL(loaded.url);

    button.disabled = false;
    button.textContent = "تبدیل و دانلود تصویر";
  }
});

// =====================================
// 4. IMAGE COMPRESSOR
// =====================================

let compressFile = null;
let compressObjectURL = null;

$("compressInput").addEventListener("change", function () {
  const file = this.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("فقط فایل تصویر انتخاب کن.");
    this.value = "";
    return;
  }

  if (compressObjectURL) {
    URL.revokeObjectURL(compressObjectURL);
  }

  compressFile = file;
  compressObjectURL = URL.createObjectURL(file);

  $("compressPreview").src = compressObjectURL;
  $("compressInfo").textContent =
    `${file.name} | حجم اولیه: ${formatSize(file.size)}`;

  $("compressPreviewBox").classList.remove("hidden");
  $("compressImage").disabled = false;
  $("compressResult").classList.add("hidden");

  showToast("تصویر آماده فشرده‌سازی است.");
});

$("qualityRange").addEventListener("input", function () {
  $("qualityValue").textContent = `${faNumber(this.value)}٪`;
});

$("compressImage").addEventListener("click", async () => {
  if (!compressFile) return;

  const button = $("compressImage");
  const quality = Number($("qualityRange").value) / 100;

  button.disabled = true;
  button.textContent = "در حال فشرده‌سازی...";

  let loaded;

  try {
    loaded = await loadImage(compressFile);

    const canvas = createCanvas(loaded.img, "#ffffff");

    const blob = await canvasToBlob(
      canvas,
      "image/jpeg",
      quality
    );

    downloadBlob(blob, "dotfar-compressed.jpg");

    const difference = compressFile.size - blob.size;

    let message;

    if (difference > 0) {
      const percent = (
        difference / compressFile.size * 100
      ).toFixed(1);

      message =
        `حجم اولیه: ${formatSize(compressFile.size)} | ` +
        `حجم جدید: ${formatSize(blob.size)} | ` +
        `${percent}٪ کاهش حجم`;
    } else {
      message =
        `حجم اولیه: ${formatSize(compressFile.size)} | ` +
        `حجم جدید: ${formatSize(blob.size)} | ` +
        `کاهش حجمی اتفاق نیفتاد.`;
    }

    $("compressResult").textContent = message;
    $("compressResult").classList.remove("hidden");

    showToast("تصویر فشرده و دانلود شد ✓");

  } catch (error) {
    console.error(error);
    showToast("فشرده‌سازی انجام نشد.");
  } finally {
    if (loaded) URL.revokeObjectURL(loaded.url);

    button.disabled = false;
    button.textContent = "فشرده‌سازی و دانلود";
  }
});

// =====================================
// 5. PASSWORD GENERATOR
// =====================================

$("passwordLength").addEventListener("input", function () {
  $("passwordLengthValue").textContent = faNumber(this.value);
});

function secureRandom(max) {
  const range = 256;
  const limit = Math.floor(range / max) * max;
  const array = new Uint8Array(1);

  let value;

  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);

  return value % max;
}

function randomCharacter(characters) {
  return characters[secureRandom(characters.length)];
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = secureRandom(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

$("generatePassword").addEventListener("click", () => {
  if (!window.crypto || !crypto.getRandomValues) {
    showToast("مرورگر شما تولید رمز امن را پشتیبانی نمی‌کند.");
    return;
  }

  const length = Number($("passwordLength").value);

  const groups = [];

  if ($("includeUpper").checked) {
    groups.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  }

  if ($("includeLower").checked) {
    groups.push("abcdefghijklmnopqrstuvwxyz");
  }

  if ($("includeNumbers").checked) {
    groups.push("0123456789");
  }

  if ($("includeSymbols").checked) {
    groups.push("!@#$%^&*()_+-=[]{}?");
  }

  if (!groups.length) {
    showToast("حداقل یک نوع کاراکتر انتخاب کن!");
    return;
  }

  if (groups.length > length) {
    showToast("طول رمز برای گزینه‌های انتخابی کافی نیست.");
    return;
  }

  const allCharacters = groups.join("");

  const password = [];

  // Ensure at least one character from every selected group.
  groups.forEach(group => {
    password.push(randomCharacter(group));
  });

  while (password.length < length) {
    password.push(randomCharacter(allCharacters));
  }

  shuffleArray(password);

  $("passwordOutput").value = password.join("");

  showToast("رمز عبور ساخته شد ✓");
});

$("copyPassword").addEventListener("click", () => {
  const value = $("passwordOutput").value;

  if (!value) {
    showToast("اول یک رمز بساز!");
    return;
  }

  copyText(value);
});

// =====================================
// 6. COLOR GENERATOR
// =====================================

function generateColor() {
  const values = new Uint8Array(3);
  crypto.getRandomValues(values);

  const color = "#" + [...values]
    .map(value => value.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

  $("colorPreview").style.background = color;
  $("colorHex").textContent = color;
}

$("generateColor").addEventListener("click", generateColor);

$("copyColor").addEventListener("click", () => {
  copyText($("colorHex").textContent);
});

generateColor();

// =====================================
// 7. TIMER & STOPWATCH
// =====================================

let timerInterval = null;
let timerRemaining = 0;
let stopwatchElapsed = 0;
let stopwatchInterval = null;
let timerMode = "timer";
let timerRunning = false;

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const pad = number => String(number).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
  }

  return `${pad(minutes)}:${pad(secs)}`;
}

function renderTimer() {
  $("timerDisplay").textContent = formatTime(timerRemaining);
}

function renderStopwatch() {
  $("timerDisplay").textContent = formatTime(stopwatchElapsed);
}

function stopTimerInterval() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
}

function stopStopwatchInterval() {
  clearInterval(stopwatchInterval);
  stopwatchInterval = null;
}

function getTimerInput() {
  const minutes = Number($("timerMinutes").value);
  const seconds = Number($("timerSeconds").value);

  if (
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds) ||
    minutes < 0 ||
    minutes > 999 ||
    seconds < 0 ||
    seconds > 59
  ) {
    return null;
  }

  return minutes * 60 + seconds;
}

document.querySelectorAll(".timer-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    stopTimerInterval();
    stopStopwatchInterval();

    timerMode = tab.dataset.mode;

    document.querySelectorAll(".timer-tab").forEach(item => {
      item.classList.toggle("active", item === tab);
    });

    $("timerMode").classList.toggle(
      "hidden",
      timerMode !== "timer"
    );

    $("startTimer").textContent = "شروع";

    if (timerMode === "timer") {
      const input = getTimerInput();
      timerRemaining = input === null ? 0 : input;

      renderTimer();
      $("timerHint").textContent = "زمان موردنظر را تنظیم کن.";
    } else {
      stopwatchElapsed = 0;
      renderStopwatch();
      $("timerHint").textContent = "برای شروع کرنومتر کلیک کن.";
    }
  });
});

$("timerMinutes").addEventListener("input", () => {
  if (timerMode !== "timer" || timerRunning) return;

  const value = getTimerInput();

  if (value !== null) {
    timerRemaining = value;
    renderTimer();
  }
});

$("timerSeconds").addEventListener("input", () => {
  if (timerMode !== "timer" || timerRunning) return;

  const value = getTimerInput();

  if (value !== null) {
    timerRemaining = value;
    renderTimer();
  }
});

$("startTimer").addEventListener("click", () => {
  if (timerMode === "timer") {
    if (timerRunning) {
      stopTimerInterval();
      $("startTimer").textContent = "ادامه";
      $("timerHint").textContent = "تایمر متوقف شد.";
      return;
    }

    if (timerRemaining <= 0) {
      const input = getTimerInput();

      if (input === null || input <= 0) {
        showToast("یک زمان معتبر وارد کن!");
        return;
      }

      timerRemaining = input;
    }

    timerRunning = true;
    $("startTimer").textContent = "توقف";
    $("timerHint").textContent = "زمان در حال شمارش است.";

    let endTime = Date.now() + timerRemaining * 1000;

    timerInterval = setInterval(() => {
      timerRemaining = Math.max(
        0,
        Math.ceil((endTime - Date.now()) / 1000)
      );

      renderTimer();

      if (timerRemaining <= 0) {
        stopTimerInterval();

        $("startTimer").textContent = "شروع دوباره";
        $("timerHint").textContent = "زمان تمام شد! 🎉";

        showToast("⏰ زمان به پایان رسید!");
      }
    }, 200);

  } else {
    if (stopwatchInterval) {
      stopStopwatchInterval();

      $("startTimer").textContent = "ادامه";
      $("timerHint").textContent = "کرنومتر متوقف شد.";

      return;
    }

    const startTime = Date.now() - stopwatchElapsed * 1000;

    $("startTimer").textContent = "توقف";
    $("timerHint").textContent = "کرنومتر در حال اجراست.";

    stopwatchInterval = setInterval(() => {
      stopwatchElapsed = Math.floor(
        (Date.now() - startTime) / 1000
      );

      renderStopwatch();
    }, 200);
  }
});

$("resetTimer").addEventListener("click", () => {
  stopTimerInterval();
  stopStopwatchInterval();

  $("startTimer").textContent = "شروع";

  if (timerMode === "timer") {
    const input = getTimerInput();

    timerRemaining = input === null ? 0 : input;

    renderTimer();
    $("timerHint").textContent = "تایمر بازنشانی شد.";
  } else {
    stopwatchElapsed = 0;

    renderStopwatch();
    $("timerHint").textContent = "کرنومتر بازنشانی شد.";
  }
});

// =====================================
// INITIALIZATION
// =====================================

updateTextStats();
renderTimer();

console.log("Dotfar Tools is ready!");
