(function () {
const { t } = window.DriverApp.i18n;
const {
  TWENTY_FOUR_HOURS_MS,
  clearAllData,
  deleteDriver,
  expireDriver24h,
  formatDurationShort,
  getAdminPin,
  getAllDrivers,
  getCheckInLogs,
  getDriverById,
  getRemaining24hMs,
  isWithin24h,
  makeDriverId,
  normalizeText,
  saveExpressCheckIn,
  saveFullCheckIn,
  searchDriversByName,
  setAdminPin,
  requestPersistentStorage,
  exportBackupData,
  importBackupData,
} = window.DriverApp.db;
const { CameraController } = window.DriverApp;

const state = {
  rulesData: null,
  language: "en",
  step: 1,
  matchedDriver: null,
  forceFullFlow: false,
  capturedPhotoDataUrl: null,
  autoResetTimer: null,
  expressCountdownTimer: null,
  allDriversCache: [],
};

const els = {
  appShell: document.getElementById("appShell"),
  headerTitle: document.getElementById("headerTitle"),
  adminBtnLabel: document.getElementById("adminBtnLabel"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeToggleIcon: document.getElementById("themeToggleIcon"),
  screens: {
    1: document.getElementById("screenStep1"),
    2: document.getElementById("screenStep2"),
    3: document.getElementById("screenStep3"),
    4: document.getElementById("screenStep4"),
    5: document.getElementById("screenSuccess"),
  },
  welcomeHero: document.getElementById("welcomeHero"),
  welcomeTitle: document.getElementById("welcomeTitle"),
  welcomeSubtitle: document.getElementById("welcomeSubtitle"),
  chipSpeed: document.getElementById("chipSpeed"),
  chipPpe: document.getElementById("chipPpe"),
  chipPass: document.getElementById("chipPass"),
  flowStrip: document.getElementById("flowStrip"),
  flowStep1: document.getElementById("flowStep1"),
  flowStep2: document.getElementById("flowStep2"),
  flowStep3: document.getElementById("flowStep3"),
  selectLangHeading: document.getElementById("selectLangHeading"),
  languageGrid: document.getElementById("languageGrid"),
  fullNameLabel: document.getElementById("fullNameLabel"),
  driverNameInput: document.getElementById("driverNameInput"),
  clearDriverBtn: document.getElementById("clearDriverBtn"),
  returningHint: document.getElementById("returningHint"),
  autocompleteList: document.getElementById("autocompleteList"),
  companyLabel: document.getElementById("companyLabel"),
  companyInput: document.getElementById("companyInput"),
  companySuggestions: document.getElementById("companySuggestions"),
  expressPassCard: document.getElementById("expressPassCard"),
  expressPhoto: document.getElementById("expressPhoto"),
  expressBadge: document.getElementById("expressBadge"),
  expressTitle: document.getElementById("expressTitle"),
  expressDriverIdentity: document.getElementById("expressDriverIdentity"),
  expressTimingLine: document.getElementById("expressTimingLine"),
  expressSubtitle: document.getElementById("expressSubtitle"),
  expressConfirmBtn: document.getElementById("expressConfirmBtn"),
  expressRedoBtn: document.getElementById("expressRedoBtn"),
  step1Error: document.getElementById("step1Error"),
  step1Footer: document.getElementById("step1Footer"),
  toStep2Btn: document.getElementById("toStep2Btn"),
  backToLangBtn: document.getElementById("backToLangBtn"),
  backBtnTextLang: document.getElementById("backBtnTextLang"),
  toStep2Btn: document.getElementById("toStep2Btn"),

  rulesDocTitle: document.getElementById("rulesDocTitle"),
  rulesDriverSummary: document.getElementById("rulesDriverSummary"),
  rulesMiniLangs: document.getElementById("rulesMiniLangs"),
  siteMapContainer: document.getElementById("siteMapContainer"),
  siteMapImg: document.getElementById("siteMapImg"),
  siteMapHint: document.getElementById("siteMapHint"),
  rulesSections: document.getElementById("rulesSections"),
  rulesFooterMeta: document.getElementById("rulesFooterMeta"),
  ackCheckbox: document.getElementById("ackCheckbox"),
  ackText: document.getElementById("ackText"),
  step2Error: document.getElementById("step2Error"),
  backToStep1Btn: document.getElementById("backToStep1Btn"),
  backBtnText1: document.getElementById("backBtnText1"),
  toStep3Btn: document.getElementById("toStep3Btn"),
  toStep3Text: document.getElementById("toStep3Text"),

  photoHint: document.getElementById("photoHint"),
  cameraVideo: document.getElementById("cameraVideo"),
  capturedPhotoPreview: document.getElementById("capturedPhotoPreview"),
  captureCanvas: document.getElementById("captureCanvas"),
  cameraFallbackBox: document.getElementById("cameraFallbackBox"),
  cameraFallbackMsg: document.getElementById("cameraFallbackMsg"),
  uploadFallbackLabel: document.getElementById("uploadFallbackLabel"),
  uploadAltLabel: document.getElementById("uploadAltLabel"),
  photoFileInput: document.getElementById("photoFileInput"),
  photoFileAltInput: document.getElementById("photoFileAltInput"),
  demoSnapshotBtn: document.getElementById("demoSnapshotBtn"),
  cameraControlsLive: document.getElementById("cameraControlsLive"),
  cameraControlsPreview: document.getElementById("cameraControlsPreview"),
  switchCameraBtn: document.getElementById("switchCameraBtn"),
  takePhotoBtn: document.getElementById("takePhotoBtn"),
  retakePhotoBtn: document.getElementById("retakePhotoBtn"),
  confirmCheckInBtn: document.getElementById("confirmCheckInBtn"),
  step3Error: document.getElementById("step3Error"),
  backToStep2Btn: document.getElementById("backToStep2Btn"),
  backBtnText2: document.getElementById("backBtnText2"),

  successTitle: document.getElementById("successTitle"),
  successSubtitle: document.getElementById("successSubtitle"),
  successSummary: document.getElementById("successSummary"),
  autoResetCountdown: document.getElementById("autoResetCountdown"),
  nextDriverBtn: document.getElementById("nextDriverBtn"),

  mapModal: document.getElementById("mapModal"),
  mapModalBackdrop: document.getElementById("mapModalBackdrop"),
  mapModalImg: document.getElementById("mapModalImg"),
  closeMapModalBtn: document.getElementById("closeMapModalBtn"),

  openAdminBtn: document.getElementById("openAdminBtn"),
  adminModal: document.getElementById("adminModal"),
  adminModalBackdrop: document.getElementById("adminModalBackdrop"),
  closeAdminModalBtn: document.getElementById("closeAdminModalBtn"),
  adminPinGate: document.getElementById("adminPinGate"),
  adminPinInput: document.getElementById("adminPinInput"),
  unlockAdminBtn: document.getElementById("unlockAdminBtn"),
  adminPinError: document.getElementById("adminPinError"),
  adminBody: document.getElementById("adminBody"),
  adminDriverSearch: document.getElementById("adminDriverSearch"),
  adminDriverCount: document.getElementById("adminDriverCount"),
  adminDriversList: document.getElementById("adminDriversList"),
  adminLogCount: document.getElementById("adminLogCount"),
  adminLogsBody: document.getElementById("adminLogsBody"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  exportBackupBtn: document.getElementById("exportBackupBtn"),
  importBackupInput: document.getElementById("importBackupInput"),
  backupStatusMsg: document.getElementById("backupStatusMsg"),
  backupErrorMsg: document.getElementById("backupErrorMsg"),
  storagePersistStatus: document.getElementById("storagePersistStatus"),
  newPinInput: document.getElementById("newPinInput"),
  saveNewPinBtn: document.getElementById("saveNewPinBtn"),
  pinSavedMsg: document.getElementById("pinSavedMsg"),
  clearAllDataBtn: document.getElementById("clearAllDataBtn"),
};

const camera = new CameraController(els.cameraVideo, els.captureCanvas);

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showBanner(el, msg) {
  if (!msg) {
    el.textContent = "";
    el.classList.add("hidden");
  } else {
    el.textContent = msg;
    el.classList.remove("hidden");
  }
}

async function refreshDriverCache() {
  state.allDriversCache = await getAllDrivers();
}

function applyUiLanguage() {
  const L = state.language;
  document.documentElement.lang = L;

  els.headerTitle.textContent = t(L, "appTitle");
  els.welcomeTitle.textContent = t(L, "welcomeTitle");
  els.welcomeSubtitle.textContent = t(L, "welcomeSubtitle");
  els.chipSpeed.textContent = t(L, "chipSpeed");
  els.chipPpe.textContent = t(L, "chipPpe");
  els.chipPass.textContent = t(L, "chipPass");
  els.flowStep1.textContent = t(L, "flowStep1");
  els.flowStep2.textContent = t(L, "flowStep2");
  els.flowStep3.textContent = t(L, "flowStep3");

  els.selectLangHeading.textContent = t(L, "selectLanguage");
  els.fullNameLabel.textContent = t(L, "fullNameLabel");
  els.driverNameInput.placeholder = t(L, "fullNamePlaceholder");
  els.companyLabel.textContent = t(L, "companyLabel");
  els.companyInput.placeholder = t(L, "companyPlaceholder");
  els.returningHint.textContent = t(L, "returningMatchHint");

  els.expressBadge.textContent = t(L, "validPassBadge");
  els.expressTitle.textContent = t(L, "expressTitle");
  els.expressSubtitle.textContent = t(L, "expressSubtitle");
  els.expressConfirmBtn.textContent = t(L, "expressConfirmBtn");
  els.expressRedoBtn.textContent = t(L, "expressRedoBtn");
  els.toStep2Btn.textContent = `${t(L, "continueToRules")} →`;

  els.siteMapHint.textContent = t(L, "siteMapHint");
  els.closeMapModalBtn.textContent = t(L, "closeMap");
  els.ackText.textContent = t(L, "acknowledgeLabel");
  els.backBtnText1.textContent = t(L, "back");
  els.toStep3Text.textContent = t(L, "continueToPhoto");

  els.photoHint.textContent = t(L, "photoHint");
  els.switchCameraBtn.textContent = t(L, "switchCamera");
  els.takePhotoBtn.textContent = t(L, "takePhoto");
  els.retakePhotoBtn.textContent = t(L, "retakePhoto");
  els.confirmCheckInBtn.textContent = t(L, "confirmCheckIn");
  els.cameraFallbackMsg.textContent = t(L, "cameraUnavailable");
  els.uploadFallbackLabel.textContent = t(L, "uploadPhotoFallback");
  els.uploadAltLabel.textContent = t(L, "uploadPhotoFallback");
  els.demoSnapshotBtn.textContent = t(L, "demoPhotoBtn");
  els.backBtnText2.textContent = t(L, "back");

  els.successTitle.textContent = t(L, "successTitle");
  els.nextDriverBtn.textContent = t(L, "nextDriverBtn");
  els.backBtnTextLang.textContent = t(L, "back");

  renderLanguageButtons();
  if (state.step === 3) {
    renderRulesScreen();
  }
  if (state.matchedDriver) {
    updateExpressPassCard();
  }
}

function renderLanguageButtons() {
  if (!state.rulesData) return;
  const order = state.rulesData.languageOrder;
  const langs = state.rulesData.languages;

  els.languageGrid.innerHTML = order
    .map((code) => {
      const lang = langs[code];
      const selected = code === state.language ? "selected" : "";
      return `
        <button type="button" class="lang-btn ${selected}" data-lang="${code}" role="radio" aria-checked="${code === state.language}">
          <img class="lang-flag" src="${esc(lang.flag)}" alt="${esc(lang.name)}" />
          <span class="lang-names">
            <span class="lang-native">${esc(lang.nativeName)}</span>
            <span class="lang-en">${esc(lang.name)}</span>
          </span>
        </button>
      `;
    })
    .join("");

  els.rulesMiniLangs.innerHTML = order
    .map((code) => {
      const lang = langs[code];
      const selected = code === state.language ? "selected" : "";
      return `
        <button type="button" class="mini-lang-btn ${selected}" data-lang="${code}" title="${esc(lang.name)}">
          <img src="${esc(lang.flag)}" alt="${esc(lang.name)}" />
          <span>${esc(code.toUpperCase())}</span>
        </button>
      `;
    })
    .join("");
}

function setLanguage(code) {
  if (!state.rulesData?.languages?.[code]) return;
  state.language = code;
  applyUiLanguage();
}

function goToStep(stepNum) {
  state.step = stepNum;
  document.documentElement.classList.toggle("camera-light-mode", stepNum === 4);
  if (stepNum !== 4) {
    camera.stop();
  }
  Object.entries(els.screens).forEach(([k, sec]) => {
    sec.classList.toggle("hidden", Number(k) !== stepNum);
    sec.classList.toggle("active", Number(k) === stepNum);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderRulesScreen() {
  const langObj = state.rulesData.languages[state.language] || state.rulesData.languages.en;
  els.rulesDocTitle.textContent = langObj.title;
  els.rulesDriverSummary.textContent = `${els.driverNameInput.value.trim()} — ${els.companyInput.value.trim()}`;

  if (langObj.siteMap) {
    els.siteMapImg.src = langObj.siteMap;
    els.mapModalImg.src = langObj.siteMap;
    els.siteMapContainer.classList.remove("hidden");
  } else {
    els.siteMapContainer.classList.add("hidden");
  }

  els.rulesSections.innerHTML = langObj.sections
    .map((sec) => {
      const imgsHtml = (sec.images || [])
        .map((src) => `<img src="${esc(src)}" alt="" loading="lazy" />`)
        .join("");

      const headingHtml = sec.heading ? `<h3>${esc(sec.heading)}</h3>` : "";
      let bodyHtml = "";
      if (sec.items && sec.items.length === 1 && !sec.heading) {
        bodyHtml = `<p class="rule-single-para">${esc(sec.items[0])}</p>`;
      } else if (sec.items && sec.items.length > 0) {
        bodyHtml = `<ul>${sec.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
      }

      let colsHtml = "";
      if (sec.columns && sec.columns.length > 0) {
        colsHtml = `
          <div class="black-columns">
            ${sec.columns
              .map(
                (col) => `
              <div class="black-col">
                <h4>${esc(col.title)}</h4>
                <ol>${col.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>
              </div>
            `
              )
              .join("")}
          </div>
        `;
      }

      return `
        <article class="rule-row">
          <div class="rule-icons">${imgsHtml}</div>
          <div class="rule-body">
            ${headingHtml}
            ${bodyHtml}
            ${colsHtml}
          </div>
        </article>
      `;
    })
    .join("");

  els.rulesFooterMeta.textContent = langObj.footer || "";
}

function updateExpressPassCard() {
  clearInterval(state.expressCountdownTimer);
  const driver = state.matchedDriver;

  if (!driver || state.forceFullFlow || !isWithin24h(driver)) {
    els.expressPassCard.classList.add("hidden");
    els.step1Footer.classList.remove("hidden");
    els.welcomeHero.classList.remove("hidden");
    els.flowStrip.classList.remove("hidden");
    return;
  }

  els.welcomeHero.classList.add("hidden");
  els.flowStrip.classList.add("hidden");

  const L = state.language;
  els.expressPhoto.src = driver.photoDataUrl || "assets/icons/icon-192.png";
  els.expressDriverIdentity.textContent = `${driver.name} • ${driver.company}`;

  const updateTimeText = () => {
    const remaining = getRemaining24hMs(driver);
    if (remaining <= 0) {
      // 24h expired right while open -> automatically require full flow!
      updateExpressPassCard();
      return;
    }
    const lastStr = new Date(driver.lastFullCheckInAt).toLocaleString();
    els.expressTimingLine.textContent = `${t(L, "expressRemaining")}: ${formatDurationShort(remaining)} (${t(L, "expressLastRules")}: ${lastStr})`;
  };

  updateTimeText();
  state.expressCountdownTimer = setInterval(updateTimeText, 30000);

  els.expressPassCard.classList.remove("hidden");
  els.step1Footer.classList.add("hidden");
}

async function checkExactDriverMatch() {
  const name = els.driverNameInput.value;
  const company = els.companyInput.value;
  if (!normalizeText(name) || !normalizeText(company)) {
    state.matchedDriver = null;
    updateExpressPassCard();
    return;
  }
  const id = makeDriverId(name, company);
  const exact = await getDriverById(id);
  state.matchedDriver = exact;
  updateExpressPassCard();
}

async function handleNameInput() {
  const val = els.driverNameInput.value;
  els.clearDriverBtn.classList.toggle("hidden", !val);
  showBanner(els.step1Error, "");

  if (state.matchedDriver && normalizeText(val) !== state.matchedDriver.nameLower) {
    state.matchedDriver = null;
    state.forceFullFlow = false;
    updateExpressPassCard();
  }

  if (!normalizeText(val)) {
    els.autocompleteList.classList.add("hidden");
    els.autocompleteList.innerHTML = "";
    return;
  }

  const matches = await searchDriversByName(val, 8);
  if (matches.length === 0) {
    els.autocompleteList.classList.add("hidden");
    els.autocompleteList.innerHTML = "";
    return;
  }

  const L = state.language;
  els.autocompleteList.innerHTML = matches
    .map((d) => {
      const valid = isWithin24h(d);
      const badgeClass = valid ? "badge-success" : "badge-warning";
      const badgeText = valid
        ? `${t(L, "validPassBadge")} (${formatDurationShort(getRemaining24hMs(d))})`
        : t(L, "expiredPassBadge");
      const avatar = d.photoDataUrl || "assets/icons/icon-192.png";
      return `
        <div class="autocomplete-item" data-driver-id="${esc(d.id)}" role="option">
          <img class="ac-avatar" src="${esc(avatar)}" alt="" />
          <div class="ac-info">
            <div class="ac-name">${esc(d.name)}</div>
            <div class="ac-company">${esc(d.company)}</div>
          </div>
          <span class="badge ${badgeClass}">${esc(badgeText)}</span>
        </div>
      `;
    })
    .join("");
  els.autocompleteList.classList.remove("hidden");

  await checkExactDriverMatch();
}

function handleCompanyInput() {
  showBanner(els.step1Error, "");
  const q = normalizeText(els.companyInput.value);
  if (!q) {
    els.companySuggestions.classList.add("hidden");
    checkExactDriverMatch();
    return;
  }

  const seen = new Set();
  const companies = [];
  for (const d of state.allDriversCache) {
    if (d.company && !seen.has(d.companyLower) && (d.companyLower || "").startsWith(q)) {
      seen.add(d.companyLower);
      companies.push(d.company);
    }
  }

  if (companies.length === 0 || (companies.length === 1 && normalizeText(companies[0]) === q)) {
    els.companySuggestions.classList.add("hidden");
  } else {
    els.companySuggestions.innerHTML = companies
      .slice(0, 6)
      .map(
        (c) => `
        <div class="autocomplete-item" data-company="${esc(c)}" role="option">
          <div class="ac-info"><div class="ac-name">${esc(c)}</div></div>
        </div>
      `
      )
      .join("");
    els.companySuggestions.classList.remove("hidden");
  }

  checkExactDriverMatch();
}

async function selectAutocompleteDriver(driverId) {
  const driver = await getDriverById(driverId);
  if (!driver) return;
  els.driverNameInput.value = driver.name;
  els.companyInput.value = driver.company;
  els.clearDriverBtn.classList.remove("hidden");
  els.autocompleteList.classList.add("hidden");
  els.companySuggestions.classList.add("hidden");

  state.matchedDriver = driver;
  state.forceFullFlow = false;
  applyUiLanguage();
  updateExpressPassCard();
}

async function startCameraStep() {
  state.capturedPhotoDataUrl = null;
  showBanner(els.step3Error, "");
  els.capturedPhotoPreview.classList.add("hidden");
  els.cameraVideo.classList.remove("hidden");
  els.cameraControlsPreview.classList.add("hidden");
  els.cameraControlsLive.classList.remove("hidden");
  els.cameraFallbackBox.classList.add("hidden");

  try {
    await camera.start("user");
    els.cameraVideo.classList.toggle("mirrored", camera.facingMode === "user");
  } catch (err) {
    els.cameraVideo.classList.add("hidden");
    els.cameraControlsLive.classList.add("hidden");
    els.cameraFallbackBox.classList.remove("hidden");
  }
}

function showCapturedPreview(dataUrl) {
  state.capturedPhotoDataUrl = dataUrl;
  camera.stop();
  els.cameraVideo.classList.add("hidden");
  els.cameraFallbackBox.classList.add("hidden");
  els.capturedPhotoPreview.src = dataUrl;
  els.capturedPhotoPreview.classList.remove("hidden");
  els.cameraControlsLive.classList.add("hidden");
  els.cameraControlsPreview.classList.remove("hidden");
}

function showSuccessScreen(driver, isExpress) {
  const L = state.language;
  clearInterval(state.autoResetTimer);
  els.successTitle.textContent = t(L, "successTitle");
  els.successSubtitle.textContent = isExpress
    ? t(L, "successSubtitleExpress")
    : t(L, "successSubtitleFull");

  const validUntil = new Date(
    driver.lastFullCheckInAt + 24 * 60 * 60 * 1000
  ).toLocaleString();
  els.successSummary.innerHTML = `
    <img src="${esc(driver.photoDataUrl || "assets/icons/icon-192.png")}" alt="" />
    <div>
      <strong>${esc(driver.name)}</strong><br />
      <span>${esc(driver.company)}</span><br />
      <small>${esc(t(L, "validPassBadge"))}: ${esc(validUntil)}</small>
    </div>
  `;

  goToStep(5);

  let seconds = 6;
  const updateCount = () => {
    els.autoResetCountdown.textContent = `${t(L, "autoResetText")} ${seconds}s`;
  };
  updateCount();
  state.autoResetTimer = setInterval(() => {
    seconds -= 1;
    if (seconds <= 0) {
      resetForNextDriver();
    } else {
      updateCount();
    }
  }, 1000);
}

async function resetForNextDriver() {
  clearInterval(state.autoResetTimer);
  clearInterval(state.expressCountdownTimer);
  camera.stop();
  state.matchedDriver = null;
  state.forceFullFlow = false;
  state.capturedPhotoDataUrl = null;
  els.driverNameInput.value = "";
  els.companyInput.value = "";
  els.clearDriverBtn.classList.add("hidden");
  els.autocompleteList.classList.add("hidden");
  els.companySuggestions.classList.add("hidden");
  els.ackCheckbox.checked = false;
  els.toStep3Btn.disabled = true;
  showBanner(els.step1Error, "");
  showBanner(els.step2Error, "");
  showBanner(els.step3Error, "");
  updateExpressPassCard();
  await refreshDriverCache();
  goToStep(1);
}

/* ---------------- Transport Office / Admin ---------------- */

async function renderAdminDrivers() {
  const filter = normalizeText(els.adminDriverSearch.value);
  const [drivers, logs] = await Promise.all([
    getAllDrivers(),
    getCheckInLogs(0),
  ]);
  const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
  const visits24hByDriver = new Map();
  for (const log of logs) {
    if (log.timestamp >= cutoff) {
      visits24hByDriver.set(
        log.driverId,
        (visits24hByDriver.get(log.driverId) || 0) + 1
      );
    }
  }

  const filtered = filter
    ? drivers.filter(
        (d) => d.nameLower.includes(filter) || d.companyLower.includes(filter)
      )
    : drivers;

  els.adminDriverCount.textContent = `${filtered.length} driver${filtered.length === 1 ? "" : "s"}`;

  if (filtered.length === 0) {
    els.adminDriversList.innerHTML = `<p class="field-hint">No drivers saved locally yet.</p>`;
    return;
  }

  els.adminDriversList.innerHTML = filtered
    .map((d) => {
      const valid = isWithin24h(d);
      const visits24h = visits24hByDriver.get(d.id) || 0;
      const badge = valid
        ? `<span class="badge badge-success">Valid 24h (${formatDurationShort(getRemaining24hMs(d))} left)</span>`
        : `<span class="badge badge-warning">24h Expired</span>`;
      const visitsBadge = `<span class="badge badge-info">On site (24h): ${visits24h}</span>`;
      const fullAt = d.lastFullCheckInAt
        ? new Date(d.lastFullCheckInAt).toLocaleString()
        : "—";
      const lastAt = d.lastCheckInAt
        ? new Date(d.lastCheckInAt).toLocaleString()
        : "—";
      return `
        <div class="admin-driver-row">
          <img src="${esc(d.photoDataUrl || "assets/icons/icon-192.png")}" alt="" />
          <div class="admin-driver-info">
            <strong>${esc(d.name)} — ${esc(d.company)}</strong>
            <div class="admin-driver-sub">
              Language: ${esc((d.language || "en").toUpperCase())} • Rules/Photo: ${esc(fullAt)} • Last Entry: ${esc(lastAt)}
            </div>
            <div style="margin-top:4px; display:flex; flex-wrap:wrap; gap:6px;">${badge}${visitsBadge}</div>
          </div>
          <div class="admin-driver-actions">
            ${
              valid
                ? `<button type="button" class="btn btn-outline btn-sm" data-expire-id="${esc(d.id)}">Reset 24h</button>`
                : ""
            }
            <button type="button" class="btn btn-danger btn-sm" data-delete-id="${esc(d.id)}">Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function renderAdminLogs() {
  const logs = await getCheckInLogs(300);
  els.adminLogCount.textContent = `${logs.length} check-in${logs.length === 1 ? "" : "s"}`;
  els.adminLogsBody.innerHTML = logs
    .map(
      (log) => `
      <tr>
        <td>${esc(new Date(log.timestamp).toLocaleString())}</td>
        <td>${esc(log.driverName)}</td>
        <td>${esc(log.company)}</td>
        <td>${esc((log.language || "en").toUpperCase())}</td>
        <td>${log.kind === "express_24h" ? "24h Express" : "Full (Rules + Photo)"}</td>
      </tr>
    `
    )
    .join("");
}

async function exportLogsCsv() {
  const logs = await getCheckInLogs(0);
  const header = ["Timestamp", "Driver Name", "Company", "Language", "Check-In Type"];
  const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = logs.map((l) =>
    [
      new Date(l.timestamp).toISOString(),
      l.driverName,
      l.company,
      l.language,
      l.kind,
    ]
      .map(csvEscape)
      .join(",")
  );
  const csv = [header.join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `gxo-driver-checkins-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  if (els.themeToggleIcon) {
    els.themeToggleIcon.textContent = isDark ? "☀️" : "🌙";
  }
  localStorage.setItem("gxo_theme", isDark ? "dark" : "light");
}

/* ---------------- Event Wiring ---------------- */

function bindEvents() {
  els.languageGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang]");
    if (btn) {
      setLanguage(btn.dataset.lang);
      goToStep(2);
    }
  });

  els.themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  els.rulesMiniLangs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang]");
    if (btn) setLanguage(btn.dataset.lang);
  });

  els.driverNameInput.addEventListener("input", handleNameInput);
  els.companyInput.addEventListener("input", handleCompanyInput);

  els.clearDriverBtn.addEventListener("click", () => {
    els.driverNameInput.value = "";
    els.companyInput.value = "";
    state.matchedDriver = null;
    state.forceFullFlow = false;
    els.clearDriverBtn.classList.add("hidden");
    els.autocompleteList.classList.add("hidden");
    els.companySuggestions.classList.add("hidden");
    updateExpressPassCard();
    els.driverNameInput.focus();
  });

  els.autocompleteList.addEventListener("click", (e) => {
    const item = e.target.closest("[data-driver-id]");
    if (item) selectAutocompleteDriver(item.dataset.driverId);
  });

  els.companySuggestions.addEventListener("click", (e) => {
    const item = e.target.closest("[data-company]");
    if (item) {
      els.companyInput.value = item.dataset.company;
      els.companySuggestions.classList.add("hidden");
      checkExactDriverMatch();
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete-wrapper")) {
      els.autocompleteList.classList.add("hidden");
      els.companySuggestions.classList.add("hidden");
    }
  });

  els.backToLangBtn.addEventListener("click", () => goToStep(1));

  els.expressConfirmBtn.addEventListener("click", async () => {
    if (!state.matchedDriver) return;
    const updated = await saveExpressCheckIn(state.matchedDriver.id, state.language);
    await refreshDriverCache();
    showSuccessScreen(updated, true);
  });

  els.expressRedoBtn.addEventListener("click", () => {
    state.forceFullFlow = true;
    updateExpressPassCard();
    renderRulesScreen();
    goToStep(3);
  });

  els.toStep2Btn.addEventListener("click", async () => {
    const name = els.driverNameInput.value.trim();
    const company = els.companyInput.value.trim();
    if (!name || !company) {
      showBanner(els.step1Error, t(state.language, "validationMissing"));
      return;
    }

    await checkExactDriverMatch();
    if (state.matchedDriver && isWithin24h(state.matchedDriver) && !state.forceFullFlow) {
      updateExpressPassCard();
      return;
    }

    showBanner(els.step1Error, "");
    renderRulesScreen();
    goToStep(3);
  });

  els.siteMapContainer.addEventListener("click", () => {
    els.mapModal.classList.remove("hidden");
  });
  els.closeMapModalBtn.addEventListener("click", () => {
    els.mapModal.classList.add("hidden");
  });
  els.mapModalBackdrop.addEventListener("click", () => {
    els.mapModal.classList.add("hidden");
  });

  els.ackCheckbox.addEventListener("change", () => {
    els.toStep3Btn.disabled = !els.ackCheckbox.checked;
    if (els.ackCheckbox.checked) showBanner(els.step2Error, "");
  });

  els.backToStep1Btn.addEventListener("click", () => goToStep(2));

  els.toStep3Btn.addEventListener("click", () => {
    if (!els.ackCheckbox.checked) {
      showBanner(els.step2Error, t(state.language, "validationCheckBox"));
      return;
    }
    goToStep(4);
    startCameraStep();
  });

  els.backToStep2Btn.addEventListener("click", () => {
    goToStep(3);
  });

  els.switchCameraBtn.addEventListener("click", async () => {
    try {
      await camera.toggleFacingMode();
      els.cameraVideo.classList.toggle("mirrored", camera.facingMode === "user");
    } catch {
      // Ignore if single-camera device
    }
  });

  els.takePhotoBtn.addEventListener("click", () => {
    const dataUrl = camera.captureFrame(640, 0.8);
    showCapturedPreview(dataUrl);
  });

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await camera.resizeImageFile(file, 640, 0.8);
      showCapturedPreview(dataUrl);
    } catch (err) {
      showBanner(els.step3Error, err.message);
    }
    e.target.value = "";
  };

  els.photoFileInput.addEventListener("change", handleFilePick);
  els.photoFileAltInput.addEventListener("change", handleFilePick);

  els.demoSnapshotBtn.addEventListener("click", () => {
    const dataUrl = camera.createDemoSnapshot(
      els.driverNameInput.value.trim(),
      els.companyInput.value.trim()
    );
    showCapturedPreview(dataUrl);
  });

  els.retakePhotoBtn.addEventListener("click", () => {
    startCameraStep();
  });

  els.confirmCheckInBtn.addEventListener("click", async () => {
    if (!state.capturedPhotoDataUrl) {
      showBanner(els.step3Error, t(state.language, "validationPhoto"));
      return;
    }
    const saved = await saveFullCheckIn({
      name: els.driverNameInput.value,
      company: els.companyInput.value,
      language: state.language,
      photoDataUrl: state.capturedPhotoDataUrl,
    });
    await refreshDriverCache();
    showSuccessScreen(saved, false);
  });

  els.nextDriverBtn.addEventListener("click", resetForNextDriver);

  /* Admin modal */
  els.openAdminBtn.addEventListener("click", () => {
    els.adminPinInput.value = "";
    showBanner(els.adminPinError, "");
    els.adminPinGate.classList.remove("hidden");
    els.adminBody.classList.add("hidden");
    els.adminModal.classList.remove("hidden");
    setTimeout(() => els.adminPinInput.focus(), 50);
  });

  const closeAdmin = () => els.adminModal.classList.add("hidden");
  els.closeAdminModalBtn.addEventListener("click", closeAdmin);
  els.adminModalBackdrop.addEventListener("click", closeAdmin);

  const tryUnlockAdmin = async () => {
    const pin = await getAdminPin();
    if (els.adminPinInput.value === pin) {
      els.adminPinGate.classList.add("hidden");
      els.adminBody.classList.remove("hidden");
      await renderAdminDrivers();
      await renderAdminLogs();
    } else {
      showBanner(els.adminPinError, "Incorrect PIN");
    }
  };

  els.unlockAdminBtn.addEventListener("click", tryUnlockAdmin);
  els.adminPinInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlockAdmin();
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      document.getElementById("tabDrivers").classList.toggle("hidden", tab !== "drivers");
      document.getElementById("tabLogs").classList.toggle("hidden", tab !== "logs");
      document.getElementById("tabSettings").classList.toggle("hidden", tab !== "settings");
      if (tab === "drivers") await renderAdminDrivers();
      if (tab === "logs") await renderAdminLogs();
    });
  });

  els.adminDriverSearch.addEventListener("input", renderAdminDrivers);

  els.adminDriversList.addEventListener("click", async (e) => {
    const expireBtn = e.target.closest("[data-expire-id]");
    if (expireBtn) {
      await expireDriver24h(expireBtn.dataset.expireId);
      await refreshDriverCache();
      await renderAdminDrivers();
      await checkExactDriverMatch();
      return;
    }
    const delBtn = e.target.closest("[data-delete-id]");
    if (delBtn) {
      await deleteDriver(delBtn.dataset.deleteId);
      await refreshDriverCache();
      await renderAdminDrivers();
      await checkExactDriverMatch();
    }
  });

  els.exportCsvBtn.addEventListener("click", exportLogsCsv);

  els.exportBackupBtn.addEventListener("click", async () => {
    showBanner(els.backupErrorMsg, "");
    els.backupStatusMsg.classList.add("hidden");
    const backup = await exportBackupData();
    const blob = new Blob([JSON.stringify(backup)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gxo-driver-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    els.backupStatusMsg.textContent = `Backup downloaded (${backup.drivers.length} drivers, ${backup.checkins.length} check-ins).`;
    els.backupStatusMsg.classList.remove("hidden");
  });

  els.importBackupInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    showBanner(els.backupErrorMsg, "");
    els.backupStatusMsg.classList.add("hidden");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importBackupData(parsed);
      await refreshDriverCache();
      await renderAdminDrivers();
      await renderAdminLogs();
      await checkExactDriverMatch();
      els.backupStatusMsg.textContent = `Restored ${res.driversImported} driver(s) and ${res.logsImported} log(s). Total saved drivers: ${res.totalDrivers}.`;
      els.backupStatusMsg.classList.remove("hidden");
    } catch (err) {
      showBanner(els.backupErrorMsg, err.message || "Could not read backup file.");
    }
  });

  els.saveNewPinBtn.addEventListener("click", async () => {
    const val = els.newPinInput.value.trim();
    if (val.length < 4) return;
    await setAdminPin(val);
    els.newPinInput.value = "";
    els.pinSavedMsg.classList.remove("hidden");
    setTimeout(() => els.pinSavedMsg.classList.add("hidden"), 2500);
  });

  els.clearAllDataBtn.addEventListener("click", async () => {
    if (!confirm("Delete ALL locally saved drivers, photos, and check-in logs?")) return;
    await clearAllData();
    await refreshDriverCache();
    await renderAdminDrivers();
    await renderAdminLogs();
    await resetForNextDriver();
  });
}

async function registerServiceWorker() {
  const isSecureHost =
    location.protocol === "https:" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";
  if ("serviceWorker" in navigator && isSecureHost) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch {
      // Service worker registration skipped if unsupported context
    }
  }
}

async function init() {
  if (window.RULES_DATA) {
    state.rulesData = window.RULES_DATA;
  } else {
    const res = await fetch("./data/rules.json");
    state.rulesData = await res.json();
  }
  await refreshDriverCache();
  const persistInfo = await requestPersistentStorage();
  if (els.storagePersistStatus) {
    els.storagePersistStatus.textContent = persistInfo.supported
      ? `Browser persistent storage: ${persistInfo.persisted ? "Active (protected)" : "Standard"}`
      : "Local IndexedDB storage active";
  }
  applyTheme(localStorage.getItem("gxo_theme") || "dark");
  bindEvents();
  applyUiLanguage();
  goToStep(1);
  registerServiceWorker();
  displayAppVersion();

async function displayAppVersion() {
  const el = document.getElementById("appVersionBadge");
  if (!el) return;

  let version = typeof APP_VERSION !== "undefined" ? APP_VERSION : "unknown";

  if ("caches" in window) {
    const keys = await caches.keys();
    const active = keys.filter((k) => k.startsWith("gxo-driver-checkin-")).pop();
    if (active) version = active.replace("gxo-driver-checkin-", "");
  }

  el.textContent = `Version: ${version}`;
  }
}

init();
})();