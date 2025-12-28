/* =====================================================
   WEEKLY TIME AUDIT — SAFE, SEPARATE, PERSISTENT
   ===================================================== */

(() => {
  const STORAGE_KEY = "lifeSupremeStable";

  function loadData() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { weeks: {} };
  }

  function saveData(d) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  }

  function getWeek() {
    return weekKey(); // from main JS
  }

  function ensureAudit(d) {
    if (!d.weeks[getWeek()]) return;

    if (!Array.isArray(d.weeks[getWeek()].timeAudit)) {
      d.weeks[getWeek()].timeAudit = [];
    }

    for (let i = 0; i < 7; i++) {
      if (!d.weeks[getWeek()].timeAudit[i]) {
        d.weeks[getWeek()].timeAudit[i] = { sleep: 0, study: 0 };
      }
    }
  }

  const donuts = document.querySelectorAll(".donut-placeholder");

  /* ===== MODAL ELEMENTS (ONCE) ===== */
  const modal = document.getElementById("auditModal");
  const sleepInput = document.getElementById("sleepInput");
  const studyInput = document.getElementById("studyInput");
  const auditSave = document.getElementById("auditSave");
  const auditCancel = document.getElementById("auditCancel");

  let activeDayIndex = null;

  /* ===== RENDER ===== */
  function renderAudit() {
    const d = loadData();
    if (!d.weeks[getWeek()]) return;

    ensureAudit(d);
    const audit = d.weeks[getWeek()].timeAudit;

    donuts.forEach((el, i) => {
      const { sleep, study } = audit[i];

      const sleepDeg = (sleep / 24) * 360;
      const studyDeg = (study / 24) * 360;

      el.style.background = `
        conic-gradient(
          #3b82f6 0deg ${sleepDeg}deg,
          #22c55e ${sleepDeg}deg ${sleepDeg + studyDeg}deg,
          #374151 ${sleepDeg + studyDeg}deg 360deg
        )
      `;

      const sleepText = el.querySelector(".sleep-text textPath");
      const studyText = el.querySelector(".study-text textPath");

      if (sleepText) sleepText.textContent = sleep > 0 ? "Sleep" : "";
      if (studyText) {
        studyText.textContent = study > 0 ? "Study" : "";
        studyText.setAttribute(
          "startOffset",
          `${(sleepDeg / 360) * 100 + 5}%`
        );
      }
    });
  }

  /* ===== OPEN MODAL ===== */
  donuts.forEach((el, dayIndex) => {
    el.addEventListener("click", () => {
      const d = loadData();
      if (!d.weeks[getWeek()]) return;

      ensureAudit(d);
      const entry = d.weeks[getWeek()].timeAudit[dayIndex];

      activeDayIndex = dayIndex;
      sleepInput.value = entry.sleep;
      studyInput.value = entry.study;

      modal.classList.remove("hidden");
    });
  });

  /* ===== MODAL ACTIONS ===== */
  auditCancel.onclick = () => {
    modal.classList.add("hidden");
    activeDayIndex = null;
  };

  auditSave.onclick = () => {
    if (activeDayIndex === null) return;

    const d = loadData();
    if (!d.weeks[getWeek()]) return;

    ensureAudit(d);
    const entry = d.weeks[getWeek()].timeAudit[activeDayIndex];

    entry.sleep = Math.max(0, Math.min(24, Number(sleepInput.value) || 0));
    entry.study = Math.max(0, Math.min(24, Number(studyInput.value) || 0));

    saveData(d);
    renderAudit();

    modal.classList.add("hidden");
    activeDayIndex = null;
  };

  /* ===== INIT ===== */
  window.addEventListener("load", renderAudit);
  document.addEventListener("weekChanged", renderAudit);

})();
