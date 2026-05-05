
let currentFile = null;

function handleFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  loadFile(file);
}

function loadFile(file) {
  currentFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    const zone = document.getElementById("uploadZone");
    const inner = document.getElementById("uploadInner");
    const preview = document.getElementById("previewImg");
    preview.src = e.target.result;
    inner.classList.add("hidden");
    preview.classList.remove("hidden");
    zone.classList.add("has-image");
    document.getElementById("analyzeBtn").disabled = false;
    resetResults();
  };
  reader.readAsDataURL(file);
  zone.ondragover = null;
}

document.getElementById("uploadZone").addEventListener("dragover", (e) => {
  e.preventDefault();
  e.currentTarget.style.borderColor = "var(--accent)";
});
document.getElementById("uploadZone").addEventListener("dragleave", (e) => {
  e.currentTarget.style.borderColor = "";
});
document.getElementById("uploadZone").addEventListener("drop", (e) => {
  e.preventDefault();
  e.currentTarget.style.borderColor = "";
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) loadFile(file);
});

function resetTool() {
  currentFile = null;
  const zone = document.getElementById("uploadZone");
  const inner = document.getElementById("uploadInner");
  const preview = document.getElementById("previewImg");
  inner.classList.remove("hidden");
  preview.classList.add("hidden");
  zone.classList.remove("has-image");
  zone.style.borderColor = "";
  document.getElementById("analyzeBtn").disabled = true;
  document.getElementById("fileInput").value = "";
  resetResults();
}

function resetResults() {
  document.getElementById("resultsPlaceholder").classList.remove("hidden");
  document.getElementById("loadingSpinner").classList.add("hidden");
  document.getElementById("resultsContent").classList.add("hidden");
  document.getElementById("resultsContent").innerHTML = "";
}

function analyzeImage() {
  if (!currentFile) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const b64 = e.target.result;
    document.getElementById("resultsPlaceholder").classList.add("hidden");
    document.getElementById("loadingSpinner").classList.remove("hidden");
    document.getElementById("resultsContent").classList.add("hidden");

    fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: b64 })
    })
    .then(r => r.json())
    .then(data => {
      document.getElementById("loadingSpinner").classList.add("hidden");
      if (data.success) {
        showResults(data.results);
      } else {
        showError(data.error);
      }
    })
    .catch(err => {
      document.getElementById("loadingSpinner").classList.add("hidden");
      showError("Connection error. Make sure the Flask server is running.");
    });
  };
  reader.readAsDataURL(currentFile);
}

function getSeverityClass(severity) {
  if (!severity) return "";
  if (severity.includes("critical")) return "severity-critical";
  if (severity.includes("severe")) return "severity-severe";
  if (severity.includes("moderate")) return "severity-moderate";
  return "severity-mild";
}

function getConfidenceClass(conf) {
  if (conf >= 60) return "high";
  if (conf >= 35) return "med";
  return "low";
}

function showResults(results) {
  const el = document.getElementById("resultsContent");
  el.innerHTML = `
    <div class="result-header">
      <h3>Diagnosis Results</h3>
      <p>Top 3 most likely conditions based on image analysis</p>
    </div>
    ${results.map((r, i) => `
      <div class="diagnosis-card ${i === 0 ? "top-result" : ""}">
        <div class="diag-header">
          <div class="diag-rank">${i === 0 ? "★" : `#${i+1}`}</div>
          <div class="diag-name">
            ${r.disease}
            <span class="severity-tag ${getSeverityClass(r.severity)}">${r.severity}</span>
          </div>
          <div class="confidence-badge ${getConfidenceClass(r.confidence)}">${r.confidence}%</div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${r.confidence}%"></div>
        </div>
        <div class="diag-desc">${r.description}</div>
        ${i === 0 && r.treatments.length ? `
          <div class="treatments-title">Suggested Treatments</div>
          <ul class="treatment-list">
            ${r.treatments.slice(0, 4).map(t => `<li>${t}</li>`).join("")}
          </ul>
          <a href="${r.dermnet_ref}" target="_blank" class="dermnet-btn">View on DermNet NZ →</a>
        ` : ""}
      </div>
    `).join("")}
    <p style="font-size:0.75rem;color:var(--muted);margin-top:1rem;line-height:1.6">
      ⚕️ This AI analysis is for informational purposes only. Please consult a certified dermatologist for an accurate diagnosis and treatment plan.
    </p>
  `;
  el.classList.remove("hidden");
}

function showError(msg) {
  const el = document.getElementById("resultsContent");
  el.innerHTML = `<div style="padding:2rem;text-align:center;color:#c0392b">
    <p style="font-size:2rem;margin-bottom:1rem">⚠️</p>
    <p style="font-weight:600;margin-bottom:0.5rem">Analysis Failed</p>
    <p style="font-size:0.85rem;color:var(--muted)">${msg}</p>
  </div>`;
  el.classList.remove("hidden");
}

// Load disease library
fetch("/api/diseases").then(r => r.json()).then(data => {
  const grid = document.getElementById("diseasesGrid");
  Object.entries(data).forEach(([name, info]) => {
    const card = document.createElement("div");
    card.className = "disease-card";
    card.dataset.severity = info.severity || "mild";
    card.innerHTML = `
      <div class="disease-card-header">
        <h4>${name}</h4>
        <span class="severity-tag ${getSeverityClass(info.severity)}">${info.severity || "mild"}</span>
      </div>
      <p class="disease-desc">${info.description}</p>
      <div class="disease-treatments">
        <p>Treatment Options</p>
        <ul>
          ${info.treatments.slice(0,3).map(t => `<li>${t}</li>`).join("")}
        </ul>
        <a href="${info.dermnet_ref}" target="_blank">View on DermNet NZ →</a>
      </div>
    `;
    grid.appendChild(card);
  });
}).catch(() => {});

function filterDiseases(type, btn) {
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".disease-card").forEach(card => {
    const sev = card.dataset.severity || "";
    const show = type === "all" || sev.includes(type);
    card.style.display = show ? "" : "none";
  });
}

// Active nav link on scroll
const sections = document.querySelectorAll("section[id]");
window.addEventListener("scroll", () => {
  let current = "";
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 120) current = s.id;
  });
  document.querySelectorAll(".nav-link").forEach(a => {
    a.classList.toggle("active", a.getAttribute("href") === "#" + current);
  });
});
