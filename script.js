// ------- Smart Study Planner: script.js -------

// Cache elements
const subjects = document.querySelectorAll(".subject");
const dropzones = document.querySelectorAll(".dropzone");
const saveBtn = document.getElementById("saveBtn");
const loadBtn = document.getElementById("loadBtn");
const exportBtn = document.getElementById("exportBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const timetable = document.getElementById("timetable");

// ---------- Drag & Drop for subjects ----------
subjects.forEach((sub, idx) => {
  // give each subject a stable id label for future use if needed
  sub.dataset.subject = sub.innerText.trim() || `SUBJECT_${idx}`;

  sub.addEventListener("dragstart", (e) => {
    // pass the subject label through DnD
    e.dataTransfer.setData("text/plain", e.target.dataset.subject);
    // small visual
    e.dataTransfer.effectAllowed = "copyMove";
  });
});

// Enable drop on each timetable cell
dropzones.forEach((zone) => {
  zone.addEventListener("dragover", (e) => {
    e.preventDefault(); // allow drop
    zone.classList.add("highlight");
  });

  zone.addEventListener("dragleave", () => {
    zone.classList.remove("highlight");
  });

  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("highlight");

    const subjectLabel = e.dataTransfer.getData("text/plain");
    // If dropped from subjects palette, we set text; if from another slot, we still set text.
    zone.innerText = subjectLabel;
    zone.dataset.subject = subjectLabel; // keep a clean value
  });

  // Double-click to clear a slot
  zone.addEventListener("dblclick", () => {
    zone.innerText = "";
    delete zone.dataset.subject;
  });
});

// ---------- Save / Load to localStorage ----------
const STORAGE_KEY = "timetable_v1";

saveBtn.addEventListener("click", () => {
  // Create a simple array of values, preserving order of dropzones
  const data = Array.from(dropzones).map((z) => z.dataset.subject || "");
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  alert("✅ Timetable saved!");
});

loadBtn.addEventListener("click", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    alert("ℹ️ No saved timetable found.");
    return;
  }
  const data = JSON.parse(raw);
  Array.from(dropzones).forEach((z, i) => {
    const val = data[i] || "";
    z.innerText = val;
    if (val) z.dataset.subject = val;
    else delete z.dataset.subject;
  });
  alert("📂 Timetable loaded!");
});

// ---------- Export to PDF (uses html2pdf.js) ----------
if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    if (typeof html2pdf === "undefined") {
      alert("❗html2pdf library not found. Make sure you included it in index.html.");
      return;
    }

    // Optional: add a class to improve print look (you can style via CSS @media print)
    timetable.classList.add("print-ready");

    const opt = {
      margin: 0.5,
      filename: "Study_Timetable.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "in", format: "letter", orientation: "landscape" },
    };

    html2pdf().set(opt).from(timetable).save().then(() => {
      // cleanup if you added any print-only styling
      timetable.classList.remove("print-ready");
    });
  });
}

// ---------- Export to CSV ----------
if (exportCsvBtn) {
  exportCsvBtn.addEventListener("click", () => {
    const timetable = document.getElementById('timetable');
    let csv = '';
    timetable.querySelectorAll('tr').forEach(row => {
      let rowData = [];
      row.querySelectorAll('th,td').forEach(cell => {
        rowData.push('"' + cell.innerText.replace(/"/g, '""') + '"');
      });
      csv += rowData.join(',') + '\n';
    });
    const blob = new Blob([csv], {type: 'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timetable.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ---------- Quality-of-life: restore on first load if exists ----------
document.addEventListener("DOMContentLoaded", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    Array.from(dropzones).forEach((z, i) => {
      const val = data[i] || "";
      z.innerText = val;
      if (val) z.dataset.subject = val;
      else delete z.dataset.subject;
    });
  } catch {
    // ignore parse errors
  }
});

function analyzeTimetable() {
  const timetable = document.getElementById('timetable');
  if (!timetable) return;
  const subjectTimes = {};
  const rows = timetable.querySelectorAll('tbody tr');
  rows.forEach(row => {
    const cells = row.querySelectorAll('td');
    for (let i = 1; i < cells.length; i++) {
      const subject = cells[i].innerText.trim();
      if (subject) subjectTimes[subject] = (subjectTimes[subject] || 0) + 1;
    }
  });

  // Show progress
  const progressDiv = document.getElementById('progress');
  progressDiv.innerHTML = '';
  Object.keys(subjectTimes).forEach(sub => {
    progressDiv.innerHTML += `<div style="margin:8px 0;"><b>${sub}:</b> ${subjectTimes[sub]} slot(s)</div>`;
  });

  // Smart Suggestions
  const suggestionsDiv = document.getElementById('suggestions');
  let suggestions = [];
  if (subjectTimes["Math"] && subjectTimes["Math"] < 2) {
    suggestions.push("⚠️ You’re under-studying Math, consider adding 1 more slot.");
  }
  if (subjectTimes["OS"] && subjectTimes["OS"] > 8) {
    suggestions.push("🎯 Balanced, but maybe reduce OS and give more time to DSA.");
  }
  if (suggestions.length === 0) {
    suggestions.push("✅ Your study plan looks balanced!");
  }
  suggestionsDiv.innerHTML = suggestions.join("<br>");
}

// Re-analyze whenever timetable changes
document.addEventListener('DOMContentLoaded', analyzeTimetable);
document.getElementById('timetable').addEventListener('input', analyzeTimetable);
document.getElementById('timetable').addEventListener('drop', () => setTimeout(analyzeTimetable, 100));
