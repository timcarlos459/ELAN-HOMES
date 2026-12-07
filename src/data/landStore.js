import initialLandListings from "./land";

const STORAGE_KEY = "elanSharedLand";
const UPDATE_EVENT = "elanLandUpdated";

const getLandId = (land) => String(land?.id ?? land?.listingId ?? "");

const notifyLandUpdate = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
};

export const readLand = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return [...initialLandListings];
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Saved land inventory must be an array.");
    }

    return parsed;
  } catch (error) {
    console.error("Could not read land records:", error);
    return [...initialLandListings];
  }
};

export const saveLand = (landListings) => {
  if (!Array.isArray(landListings)) {
    throw new Error("Land inventory must be an array.");
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(landListings));
    notifyLandUpdate();
    return landListings;
  } catch (error) {
    console.error("Could not save land records:", error);
    throw error;
  }
};

export const addLand = (land) => {
  if (!land || typeof land !== "object" || Array.isArray(land)) {
    throw new Error("A valid land listing is required.");
  }

  const id = getLandId(land);

  if (!id) {
    throw new Error("The land listing must have an ID.");
  }

  const existingLand = readLand();

  if (existingLand.some((item) => getLandId(item) === id)) {
    throw new Error("A land listing with this ID already exists.");
  }

  return saveLand([...existingLand, land]);
};

export const updateLand = (id, changes) => {
  const listingId = String(id ?? "");

  if (!listingId) {
    throw new Error("A valid land listing ID is required.");
  }

  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new Error("Valid land listing changes are required.");
  }

  const existingLand = readLand();
  const index = existingLand.findIndex((land) => getLandId(land) === listingId);

  if (index === -1) {
    throw new Error("The land listing could not be found.");
  }

  const updatedLand = [...existingLand];

  updatedLand[index] = {
    ...updatedLand[index],
    ...changes,
    id: updatedLand[index].id ?? listingId,
  };

  return saveLand(updatedLand);
};

export const deleteLand = (id) => {
  const listingId = String(id ?? "");

  if (!listingId) {
    throw new Error("A valid land listing ID is required.");
  }

  const existingLand = readLand();

  const updatedLand = existingLand.filter(
    (land) => getLandId(land) !== listingId,
  );

  if (updatedLand.length === existingLand.length) {
    throw new Error("The land listing could not be found.");
  }

  return saveLand(updatedLand);
};

export const subscribeToLandUpdates = (callback) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(UPDATE_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(UPDATE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};
