import initialProperties from "./properties";

const STORAGE_KEY = "elanSharedProperties";

const notifyPropertyUpdate = () => {
  window.dispatchEvent(new Event("elanPropertiesUpdated"));
};

export const readProperties = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      return JSON.parse(saved);
    }

    return initialProperties;
  } catch (error) {
    console.error("Could not read property records:", error);
    return initialProperties;
  }
};

export const saveProperties = (properties) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
  notifyPropertyUpdate();
};

export const addProperty = (property) => {
  const updatedProperties = [...readProperties(), property];

  saveProperties(updatedProperties);

  return updatedProperties;
};

export const updateProperty = (id, changes) => {
  const updatedProperties = readProperties().map((property) =>
    property.id === id ? { ...property, ...changes } : property,
  );

  saveProperties(updatedProperties);

  return updatedProperties;
};

export const deleteProperty = (id) => {
  const updatedProperties = readProperties().filter(
    (property) => property.id !== id,
  );

  saveProperties(updatedProperties);

  return updatedProperties;
};

export const subscribeToPropertyUpdates = (callback) => {
  window.addEventListener("elanPropertiesUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanPropertiesUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
