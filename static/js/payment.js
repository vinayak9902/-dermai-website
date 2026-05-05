// ── PAYMENT LOCK SYSTEM ──────────────────────────────────
// UPI: 9902413471@ibl | Amount: ₹20 per analysis

const UPI_ID   = "9902413471@ibl";
const UPI_NAME = "DermAI";
const AMOUNT   = "20";

let paymentUnlocked = false;

// ── Init on page load ─────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  // Check session unlock
  if (sessionStorage.getItem("dermai_paid") === "yes") {
    paymentUnlocked = true;
  } else {
    lockUploadZone();
  }

  // Generate QR code
  generateQR();

  // Show lock badge when user scrolls to detect section
  const detectSection = document.getElementById("detect");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      const badge = document.getElementById("lockBadge");
      if (e.isIntersecting && !paymentUnlocked) {
        badge.classList.add("show");
      } else {
        badge.classList.remove("show");
      }
    });
  }, { threshold: 0.2 });
  if (detectSection) observer.observe(detectSection);

  // Lock badge click opens payment
  document.getElementById("lockBadge").onclick = openPayment;
});

// ── Lock the upload zone ──────────────────────────────────
function lockUploadZone() {
  const zone = document.getElementById("uploadZone");
  if (!zone) return;
  zone.classList.add("locked");
  zone.addEventListener("click", interceptLock, true);

  const analyzeBtn = document.getElementById("analyzeBtn");
  if (analyzeBtn) {
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "🔒 Pay ₹20 to Analyze";
    analyzeBtn.onclick = openPayment;
  }
}

function interceptLock(e) {
  if (!paymentUnlocked) {
    e.stopPropagation();
    e.preventDefault();
    openPayment();
  }
}

function unlockUploadZone() {
  const zone = document.getElementById("uploadZone");
  if (!zone) return;
  zone.classList.remove("locked");
  zone.removeEventListener("click", interceptLock, true);

  const analyzeBtn = document.getElementById("analyzeBtn");
  if (analyzeBtn) {
    analyzeBtn.textContent = "Analyze Image";
    analyzeBtn.onclick = analyzeImage;
    // Keep disabled until image is chosen
  }

  document.getElementById("lockBadge").classList.remove("show");
}

// ── Open / Close modal ────────────────────────────────────
function openPayment() {
  document.getElementById("paymentOverlay").classList.add("active");
  document.body.style.overflow = "hidden";
  resetModal();
}

function closePayment() {
  document.getElementById("paymentOverlay").classList.remove("active");
  document.body.style.overflow = "";
}

// Close on backdrop click
document.getElementById("paymentOverlay").addEventListener("click", function(e) {
  if (e.target === this) closePayment();
});

// ── Step navigation ───────────────────────────────────────
function resetModal() {
  showStep(1);
  document.getElementById("txnInput").value = "";
  setStepState("step1", "active");
  setStepState("step2", "");
  setStepState("step3", "");
}

function showStep(n) {
  [1, 2, 3].forEach(i => {
    const el = document.getElementById("payStep" + i);
    if (el) el.classList.toggle("hidden", i !== n);
  });
}

function setStepState(id, state) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("active", "done");
  if (state) el.classList.add(state);
}

function showConfirmStep() {
  showStep(2);
  setStepState("step1", "done");
  setStepState("step2", "active");
}

function backToStep1() {
  showStep(1);
  setStepState("step1", "active");
  setStepState("step2", "");
}

function confirmPayment() {
  showStep(3);
  setStepState("step2", "done");
  setStepState("step3", "active");
}

function unlockAndClose() {
  paymentUnlocked = true;
  sessionStorage.setItem("dermai_paid", "yes");
  closePayment();
  unlockUploadZone();

  // Show success toast
  showToast("✅ Unlocked! Upload your skin photo now.");
}

// ── Copy UPI ID ───────────────────────────────────────────
function copyUPI() {
  navigator.clipboard.writeText(UPI_ID).then(() => {
    const btn = document.querySelector(".copy-btn");
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 2000);
  }).catch(() => {
    // Fallback
    const el = document.getElementById("upiIdText");
    const range = document.createRange();
    range.selectNode(el);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    document.execCommand("copy");
  });
}

// ── Toast notification ────────────────────────────────────
function showToast(msg) {
  let toast = document.getElementById("dermToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "dermToast";
    toast.style.cssText = `
      position:fixed; bottom:2rem; left:50%; transform:translateX(-50%);
      background:#1A1410; color:white; padding:0.85rem 1.75rem;
      border-radius:100px; font-size:0.9rem; font-weight:600;
      z-index:9999; box-shadow:0 4px 20px rgba(0,0,0,0.3);
      transition:opacity 0.3s; font-family:'DM Sans',sans-serif;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = "1";
  setTimeout(() => { toast.style.opacity = "0"; }, 3500);
}

// ── Generate QR Code (pure JS, no library) ────────────────
function generateQR() {
  // Build UPI deep link
  const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${AMOUNT}&cu=INR&tn=${encodeURIComponent("DermAI Skin Analysis")}`;

  // Draw a visual QR placeholder with UPI info
  // (For a real QR, integrate qrcode.js library)
  const svg = document.getElementById("qrSvg");
  if (!svg) return;

  // Use qrcode-generator style simple pattern
  svg.innerHTML = `
    <rect width="180" height="180" fill="white" rx="8"/>
    <!-- Corner squares -->
    <rect x="10" y="10" width="50" height="50" fill="none" stroke="#1A1410" stroke-width="5" rx="4"/>
    <rect x="18" y="18" width="34" height="34" fill="#1A1410" rx="2"/>
    <rect x="120" y="10" width="50" height="50" fill="none" stroke="#1A1410" stroke-width="5" rx="4"/>
    <rect x="128" y="18" width="34" height="34" fill="#1A1410" rx="2"/>
    <rect x="10" y="120" width="50" height="50" fill="none" stroke="#1A1410" stroke-width="5" rx="4"/>
    <rect x="18" y="128" width="34" height="34" fill="#1A1410" rx="2"/>
    <!-- Data dots pattern -->
    <rect x="72" y="10" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="84" y="10" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="96" y="10" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="72" y="22" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="96" y="22" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="72" y="34" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="84" y="34" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="10" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="22" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="34" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="10" y="84" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="34" y="84" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="10" y="96" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="22" y="96" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="34" y="96" width="8" height="8" fill="#1A1410" rx="1"/>
    <!-- Center UPI logo area -->
    <rect x="68" y="68" width="44" height="44" fill="#C4603A" rx="6"/>
    <text x="90" y="87" text-anchor="middle" fill="white" font-size="8" font-weight="bold" font-family="Arial">UPI</text>
    <text x="90" y="99" text-anchor="middle" fill="white" font-size="6" font-family="Arial">₹20</text>
    <!-- More data dots -->
    <rect x="120" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="132" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="144" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="156" y="72" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="120" y="84" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="144" y="84" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="132" y="96" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="156" y="96" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="72" y="120" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="84" y="120" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="96" y="120" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="72" y="132" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="96" y="132" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="72" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="84" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="96" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="120" y="120" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="144" y="120" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="156" y="132" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="120" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="132" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <rect x="156" y="144" width="8" height="8" fill="#1A1410" rx="1"/>
    <!-- Bottom UPI ID -->
    <text x="90" y="170" text-anchor="middle" fill="#8C7B6E" font-size="7" font-family="Arial">9902413471@ibl</text>
  `;

  // Make QR clickable to open UPI app
  svg.style.cursor = "pointer";
  svg.onclick = () => { window.location.href = upiLink; };
  document.getElementById("qrFallback").style.display = "flex";
}
