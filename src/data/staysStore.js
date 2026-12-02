import initialStays from "./stays";

const STORAGE_KEY = "elanSharedStays";

const notifyStayUpdate = () => {
  window.dispatchEvent(new Event("elanStaysUpdated"));
};

/* =====================================
   READ SHARED STAYS
===================================== */

export const readStays = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      return Array.isArray(parsed) ? parsed : [...initialStays];
    }

    return [...initialStays];
  } catch (error) {
    console.error("Could not read stay records:", error);
    return [...initialStays];
  }
};

/* =====================================
   SAVE SHARED STAYS
===================================== */

export const saveStays = (stays) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stays));
    notifyStayUpdate();
  } catch (error) {
    console.error("Could not save stay records:", error);
    throw error;
  }
};

/* =====================================
   ADD A STAY
===================================== */

export const addStay = (stay) => {
  const updatedStays = [...readStays(), stay];

  saveStays(updatedStays);

  return updatedStays;
};

/* =====================================
   UPDATE A STAY
===================================== */

export const updateStay = (id, changes) => {
  const updatedStays = readStays().map((stay) =>
    String(stay.id) === String(id) ? { ...stay, ...changes } : stay,
  );

  saveStays(updatedStays);

  return updatedStays;
};

/* =====================================
   DELETE A STAY
===================================== */

export const deleteStay = (id) => {
  const updatedStays = readStays().filter(
    (stay) => String(stay.id) !== String(id),
  );

  saveStays(updatedStays);

  return updatedStays;
};

/* =====================================
   SUBSCRIBE TO STAY UPDATES
===================================== */

export const subscribeToStayUpdates = (callback) => {
  window.addEventListener("elanStaysUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanStaysUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
