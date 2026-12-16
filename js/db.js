/**
 * Local IndexedDB storage for drivers, 24h check-in window, and audit logs.
 * Each driver has a single record whose photoDataUrl is overwritten on new photo capture
 * so old photos are replaced in-place rather than accumulating extra files.
 */

(function () {
const DB_NAME = "gxo_driver_checkin_db";
const DB_VERSION = 1;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("drivers")) {
        const drivers = db.createObjectStore("drivers", { keyPath: "id" });
        drivers.createIndex("nameLower", "nameLower", { unique: false });
        drivers.createIndex("lastCheckInAt", "lastCheckInAt", { unique: false });
      }
      if (!db.objectStoreNames.contains("checkins")) {
        const checkins = db.createObjectStore("checkins", {
          keyPath: "id",
          autoIncrement: true,
        });
        checkins.createIndex("timestamp", "timestamp", { unique: false });
        checkins.createIndex("driverId", "driverId", { unique: false });
      }
      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function normalizeText(value) {
  return (value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function makeDriverId(name, company) {
  return `${normalizeText(name)}::${normalizeText(company)}`;
}

function isWithin24h(driver, now = Date.now()) {
  if (!driver || !driver.lastFullCheckInAt) return false;
  return now - driver.lastFullCheckInAt < TWENTY_FOUR_HOURS_MS;
}

function getRemaining24hMs(driver, now = Date.now()) {
  if (!driver || !driver.lastFullCheckInAt) return 0;
  return Math.max(0, TWENTY_FOUR_HOURS_MS - (now - driver.lastFullCheckInAt));
}

function formatDurationShort(ms) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

async function getAllDrivers() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drivers", "readonly");
    const req = tx.objectStore("drivers").getAll();
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => (b.lastCheckInAt || 0) - (a.lastCheckInAt || 0));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getDriverById(id) {
  if (!id) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drivers", "readonly");
    const req = tx.objectStore("drivers").get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function searchDriversByName(query, limit = 8) {
  const q = normalizeText(query);
  if (!q) return [];
  const all = await getAllDrivers();
  const matches = all.filter((d) => d.nameLower.includes(q));
  matches.sort((a, b) => {
    const aStarts = a.nameLower.startsWith(q) ? 0 : 1;
    const bStarts = b.nameLower.startsWith(q) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    return (b.lastCheckInAt || 0) - (a.lastCheckInAt || 0);
  });
  return matches.slice(0, limit);
}

/**
 * Full check-in: saves/updates the driver's single record, REPLACING any old photoDataUrl,
 * and sets lastFullCheckInAt so the 24-hour window starts from this check-in.
 */
async function saveFullCheckIn({ name, company, language, photoDataUrl }) {
  const cleanName = (name || "").trim().replace(/\s+/g, " ");
  const cleanCompany = (company || "").trim().replace(/\s+/g, " ");
  const id = makeDriverId(cleanName, cleanCompany);
  const now = Date.now();

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["drivers", "checkins"], "readwrite");
    const driversStore = tx.objectStore("drivers");
    const checkinsStore = tx.objectStore("checkins");

    const driverRecord = {
      id,
      name: cleanName,
      nameLower: normalizeText(cleanName),
      company: cleanCompany,
      companyLower: normalizeText(cleanCompany),
      language,
      photoDataUrl, // Overwrites old photo in-place on the single driver record
      lastFullCheckInAt: now,
      lastCheckInAt: now,
      updatedAt: now,
    };

    driversStore.put(driverRecord);
    checkinsStore.add({
      driverId: id,
      driverName: cleanName,
      company: cleanCompany,
      language,
      timestamp: now,
      kind: "full",
    });

    tx.oncomplete = () => resolve(driverRecord);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Express check-in within the 24h window: does NOT take a new photo or reset lastFullCheckInAt.
 */
async function saveExpressCheckIn(driverId, languageOverride = null) {
  const db = await openDb();
  const existing = await getDriverById(driverId);
  if (!existing) throw new Error("Driver record not found");

  const now = Date.now();
  const language = languageOverride || existing.language || "en";

  return new Promise((resolve, reject) => {
    const tx = db.transaction(["drivers", "checkins"], "readwrite");
    const driversStore = tx.objectStore("drivers");
    const checkinsStore = tx.objectStore("checkins");

    const updated = {
      ...existing,
      language,
      lastCheckInAt: now,
      updatedAt: now,
    };

    driversStore.put(updated);
    checkinsStore.add({
      driverId: updated.id,
      driverName: updated.name,
      company: updated.company,
      language,
      timestamp: now,
      kind: "express_24h",
    });

    tx.oncomplete = () => resolve(updated);
    tx.onerror = () => reject(tx.error);
  });
}

async function expireDriver24h(driverId) {
  const existing = await getDriverById(driverId);
  if (!existing) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drivers", "readwrite");
    const updated = {
      ...existing,
      lastFullCheckInAt: Date.now() - TWENTY_FOUR_HOURS_MS - 60000,
      updatedAt: Date.now(),
    };
    tx.objectStore("drivers").put(updated);
    tx.oncomplete = () => resolve(updated);
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteDriver(driverId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("drivers", "readwrite");
    tx.objectStore("drivers").delete(driverId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getCheckInLogs(limit = 250) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("checkins", "readonly");
    const req = tx.objectStore("checkins").getAll();
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => b.timestamp - a.timestamp);
      resolve(limit ? list.slice(0, limit) : list);
    };
    req.onerror = () => reject(req.error);
  });
}

async function clearAllData() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["drivers", "checkins"], "readwrite");
    tx.objectStore("drivers").clear();
    tx.objectStore("checkins").clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAdminPin() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("settings", "readonly");
    const req = tx.objectStore("settings").get("adminPin");
    req.onsuccess = () => resolve(req.result?.value || "1234");
    req.onerror = () => reject(req.error);
  });
}

async function setAdminPin(pin) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("settings", "readwrite");
    tx.objectStore("settings").put({ key: "adminPin", value: String(pin) });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function requestPersistentStorage() {
  if (!navigator.storage || !navigator.storage.persist) {
    return { supported: false, persisted: false };
  }
  try {
    const already = navigator.storage.persisted
      ? await navigator.storage.persisted()
      : false;
    if (already) return { supported: true, persisted: true };
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: Boolean(granted) };
  } catch {
    return { supported: false, persisted: false };
  }
}

async function exportBackupData() {
  const [drivers, checkins] = await Promise.all([
    getAllDrivers(),
    getCheckInLogs(0),
  ]);
  return {
    app: "gxo-driver-checkin",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    drivers,
    checkins,
  };
}

async function importBackupData(payload) {
  if (
    !payload ||
    !Array.isArray(payload.drivers) ||
    !Array.isArray(payload.checkins)
  ) {
    throw new Error("Invalid backup file format.");
  }

  const [existingDrivers, existingLogs] = await Promise.all([
    getAllDrivers(),
    getCheckInLogs(0),
  ]);
  const existingDriverMap = new Map(existingDrivers.map((d) => [d.id, d]));
  const existingLogKeys = new Set(
    existingLogs.map((l) => `${l.driverId}|${l.timestamp}|${l.kind}`)
  );

  const db = await openDb();
  let driversImported = 0;
  let logsImported = 0;

  await new Promise((resolve, reject) => {
    const tx = db.transaction(["drivers", "checkins"], "readwrite");
    const driversStore = tx.objectStore("drivers");
    const checkinsStore = tx.objectStore("checkins");

    for (const raw of payload.drivers) {
      if (!raw || !raw.name || !raw.company) continue;
      const cleanName = String(raw.name).trim().replace(/\s+/g, " ");
      const cleanCompany = String(raw.company).trim().replace(/\s+/g, " ");
      const id = makeDriverId(cleanName, cleanCompany);
      const existing = existingDriverMap.get(id);
      const incomingTime = Number(raw.updatedAt || raw.lastCheckInAt || 0);
      const existingTime = existing
        ? Number(existing.updatedAt || existing.lastCheckInAt || 0)
        : -1;

      if (!existing || incomingTime >= existingTime) {
        const record = {
          id,
          name: cleanName,
          nameLower: normalizeText(cleanName),
          company: cleanCompany,
          companyLower: normalizeText(cleanCompany),
          language: raw.language || "en",
          photoDataUrl: raw.photoDataUrl || null,
          lastFullCheckInAt: Number(raw.lastFullCheckInAt || 0),
          lastCheckInAt: Number(raw.lastCheckInAt || 0),
          updatedAt: incomingTime || Date.now(),
        };
        driversStore.put(record);
        existingDriverMap.set(id, record);
        driversImported += 1;
      }
    }

    for (const log of payload.checkins) {
      if (!log || !log.driverName || !log.company || !log.timestamp) continue;
      const driverId = makeDriverId(log.driverName, log.company);
      const kind = log.kind === "express_24h" ? "express_24h" : "full";
      const timestamp = Number(log.timestamp);
      const key = `${driverId}|${timestamp}|${kind}`;
      if (existingLogKeys.has(key)) continue;

      existingLogKeys.add(key);
      checkinsStore.add({
        driverId,
        driverName: String(log.driverName).trim().replace(/\s+/g, " "),
        company: String(log.company).trim().replace(/\s+/g, " "),
        language: log.language || "en",
        timestamp,
        kind,
      });
      logsImported += 1;
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    driversImported,
    logsImported,
    totalDrivers: existingDriverMap.size,
  };
}

window.DriverApp = window.DriverApp || {};
window.DriverApp.db = {
  TWENTY_FOUR_HOURS_MS,
  normalizeText,
  makeDriverId,
  isWithin24h,
  getRemaining24hMs,
  formatDurationShort,
  getAllDrivers,
  getDriverById,
  searchDriversByName,
  saveFullCheckIn,
  saveExpressCheckIn,
  expireDriver24h,
  deleteDriver,
  getCheckInLogs,
  clearAllData,
  getAdminPin,
  setAdminPin,
  requestPersistentStorage,
  exportBackupData,
  importBackupData,
};
})();
