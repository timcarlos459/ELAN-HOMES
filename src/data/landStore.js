import initialLandListings from "./land";

const STORAGE_KEY = "elanSharedLand";

const notifyLandUpdate = () => {
  window.dispatchEvent(new Event("elanLandUpdated"));
};

export const readLand = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [...initialLandListings];
    }

    return [...initialLandListings];
  } catch (error) {
    console.error("Could not read land records:", error);
    return [...initialLandListings];
  }
};

export const saveLand = (landListings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(landListings));
    notifyLandUpdate();
  } catch (error) {
    console.error("Could not save land records:", error);
    throw error;
  }
};

export const addLand = (land) => {
  const updatedLand = [...readLand(), land];
  saveLand(updatedLand);
  return updatedLand;
};

export const updateLand = (id, changes) => {
  const updatedLand = readLand().map((land) =>
    String(land.id) === String(id) ? { ...land, ...changes } : land,
  );

  saveLand(updatedLand);
  return updatedLand;
};

export const deleteLand = (id) => {
  const updatedLand = readLand().filter(
    (land) => String(land.id) !== String(id),
  );

  saveLand(updatedLand);
  return updatedLand;
};

export const subscribeToLandUpdates = (callback) => {
  window.addEventListener("elanLandUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanLandUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
