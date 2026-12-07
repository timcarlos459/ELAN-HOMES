import initialStays from "./stays";

const STORAGE_KEY = "elanSharedStays";
const UPDATE_EVENT = "elanStaysUpdated";

const notifyStayUpdate = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
};

/* READ SHARED STAYS */
export const readStays = () => {
  try {
    if (typeof localStorage === "undefined") {
      return [...initialStays];
    }

    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return [...initialStays];
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [...initialStays];
  } catch (error) {
    console.error("Could not read stay records:", error);
    return [...initialStays];
  }
};

/* SAVE SHARED STAYS */
export const saveStays = (stays) => {
  if (!Array.isArray(stays)) {
    throw new TypeError("Stay records must be an array.");
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stays));
    notifyStayUpdate();
  } catch (error) {
    console.error("Could not save stay records:", error);
    throw error;
  }
};

/* ADD A STAY */
export const addStay = (stay) => {
  if (!stay || stay.id == null || String(stay.id).trim() === "") {
    throw new Error("A stay with a valid ID is required.");
  }

  const existingStays = readStays();

  const alreadyExists = existingStays.some(
    (item) => String(item.id) === String(stay.id),
  );

  if (alreadyExists) {
    throw new Error("A stay with this ID already exists.");
  }

  const updatedStays = [...existingStays, stay];

  saveStays(updatedStays);

  return updatedStays;
};

/* UPDATE A STAY */
export const updateStay = (id, changes) => {
  if (
    id == null ||
    String(id).trim() === "" ||
    !changes ||
    typeof changes !== "object" ||
    Array.isArray(changes)
  ) {
    throw new Error("A valid stay ID and update object are required.");
  }

  const existingStays = readStays();

  const exists = existingStays.some((stay) => String(stay.id) === String(id));

  if (!exists) {
    throw new Error("The stay could not be found.");
  }

  const updatedStays = existingStays.map((stay) =>
    String(stay.id) === String(id)
      ? { ...stay, ...changes, id: stay.id }
      : stay,
  );

  saveStays(updatedStays);

  return updatedStays;
};

/* DELETE A STAY */
export const deleteStay = (id) => {
  if (id == null || String(id).trim() === "") {
    throw new Error("A valid stay ID is required.");
  }

  const existingStays = readStays();

  if (!existingStays.some((stay) => String(stay.id) === String(id))) {
    throw new Error("The stay could not be found.");
  }

  const updatedStays = existingStays.filter(
    (stay) => String(stay.id) !== String(id),
  );

  saveStays(updatedStays);

  return updatedStays;
};

/* SUBSCRIBE TO STAY UPDATES */
export const subscribeToStayUpdates = (callback) => {
  if (typeof window === "undefined" || typeof callback !== "function") {
    return () => {};
  }

  window.addEventListener(UPDATE_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(UPDATE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};
