const SHARED_RECORDS_KEY = "elanDepartmentSharedRecords";

const notifySharedRecordsUpdate = () => {
  window.dispatchEvent(new Event("elanSharedRecordsUpdated"));
};

export const readSharedRecords = (department = null) => {
  try {
    const saved = localStorage.getItem(SHARED_RECORDS_KEY);
    const records = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(records)) return [];

    if (!department) return records;

    return records.filter(
      (record) =>
        record.fromDepartment === department ||
        (Array.isArray(record.sharedWith) &&
          record.sharedWith.includes(department)),
    );
  } catch {
    return [];
  }
};

export const saveSharedRecords = (records) => {
  if (!Array.isArray(records)) {
    throw new Error("Shared records must be an array.");
  }

  localStorage.setItem(SHARED_RECORDS_KEY, JSON.stringify(records));
  notifySharedRecordsUpdate();
};

export const createSharedRecord = (recordData) => {
  const records = readSharedRecords();

  const newRecord = {
    id: crypto.randomUUID(),
    reference: `SHR-${Date.now()}`,
    fromDepartment: recordData.fromDepartment,
    sharedWith: Array.isArray(recordData.sharedWith)
      ? recordData.sharedWith
      : [],
    recordType: recordData.recordType || "General Coordination",
    title: recordData.title || "Shared Department Record",
    description: recordData.description || "",
    relatedReference: recordData.relatedReference || "",
    sharedData: recordData.sharedData || {},
    status: "Shared",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    history: [
      {
        action: "Record shared",
        department: recordData.fromDepartment,
        date: new Date().toISOString(),
      },
    ],
  };

  if (
    !newRecord.fromDepartment ||
    newRecord.sharedWith.length === 0 ||
    newRecord.sharedWith.includes(newRecord.fromDepartment)
  ) {
    throw new Error("Please select a valid receiving department.");
  }

  saveSharedRecords([...records, newRecord]);

  return newRecord;
};

export const updateSharedRecord = (recordId, updates) => {
  const records = readSharedRecords();

  const updatedRecords = records.map((record) => {
    if (record.id !== recordId) return record;

    const updatedAt = new Date().toISOString();

    return {
      ...record,
      ...updates,
      id: record.id,
      reference: record.reference,
      fromDepartment: record.fromDepartment,
      sharedWith: record.sharedWith,
      createdAt: record.createdAt,
      updatedAt,
      history: [
        ...(Array.isArray(record.history) ? record.history : []),
        {
          action: updates.status
            ? `Status updated to ${updates.status}`
            : "Shared record updated",
          department: updates.updatedBy || "Authorised Department",
          date: updatedAt,
        },
      ],
    };
  });

  saveSharedRecords(updatedRecords);

  return updatedRecords.find((record) => record.id === recordId) || null;
};

export const subscribeToSharedRecords = (callback) => {
  window.addEventListener("elanSharedRecordsUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanSharedRecordsUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
