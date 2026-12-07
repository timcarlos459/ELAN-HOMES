import initialProperties from "./properties";

const STORAGE_KEY = "elanSharedProperties";

const notifyPropertyUpdate = () => {
  window.dispatchEvent(new Event("elanPropertiesUpdated"));
};

/* READ SHARED PROPERTIES */
export const readProperties = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return [...initialProperties];
    }

    const parsed = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [...initialProperties];
  } catch (error) {
    console.error("Could not read property records:", error);
    return [...initialProperties];
  }
};

/* SAVE SHARED PROPERTIES */
export const saveProperties = (properties) => {
  if (!Array.isArray(properties)) {
    throw new TypeError("Property records must be an array.");
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
    notifyPropertyUpdate();
  } catch (error) {
    console.error("Could not save property records:", error);
    throw error;
  }
};

/* ADD A PROPERTY */
export const addProperty = (property) => {
  if (!property || property.id == null || String(property.id).trim() === "") {
    throw new Error("A property with a valid ID is required.");
  }

  const existingProperties = readProperties();

  const alreadyExists = existingProperties.some(
    (item) => String(item.id) === String(property.id),
  );

  if (alreadyExists) {
    throw new Error("A property with this ID already exists.");
  }

  const updatedProperties = [...existingProperties, property];

  saveProperties(updatedProperties);

  return updatedProperties;
};

/* UPDATE A PROPERTY */
export const updateProperty = (id, changes) => {
  if (
    id == null ||
    !changes ||
    typeof changes !== "object" ||
    Array.isArray(changes)
  ) {
    throw new Error("A valid property ID and update object are required.");
  }

  const existingProperties = readProperties();

  if (
    !existingProperties.some((property) => String(property.id) === String(id))
  ) {
    throw new Error("The property could not be found.");
  }

  const updatedProperties = existingProperties.map((property) =>
    String(property.id) === String(id)
      ? { ...property, ...changes, id: property.id }
      : property,
  );

  saveProperties(updatedProperties);

  return updatedProperties;
};

/* DELETE A PROPERTY */
export const deleteProperty = (id) => {
  if (id == null || String(id).trim() === "") {
    throw new Error("A valid property ID is required.");
  }

  const existingProperties = readProperties();

  if (
    !existingProperties.some((property) => String(property.id) === String(id))
  ) {
    throw new Error("The property could not be found.");
  }

  const updatedProperties = existingProperties.filter(
    (property) => String(property.id) !== String(id),
  );

  saveProperties(updatedProperties);

  return updatedProperties;
};

/* SUBSCRIBE TO PROPERTY UPDATES */
export const subscribeToPropertyUpdates = (callback) => {
  window.addEventListener("elanPropertiesUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanPropertiesUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
