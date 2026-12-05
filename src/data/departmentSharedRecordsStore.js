const SHARED_RECORDS_KEY = "elanDepartmentSharedRecords";

export const COMPANY_DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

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
  if (!recordData || typeof recordData !== "object") {
    throw new Error("Invalid shared record information.");
  }

  const records = readSharedRecords();

  const recipients = Array.isArray(recordData.sharedWith)
    ? [...new Set(recordData.sharedWith)].filter((department) =>
        COMPANY_DEPARTMENTS.includes(department),
      )
    : [];

  const fromDepartment = recordData.fromDepartment;

  if (
    !fromDepartment ||
    (!COMPANY_DEPARTMENTS.includes(fromDepartment) &&
      fromDepartment !== "Company Management") ||
    recipients.length === 0 ||
    recipients.includes(fromDepartment)
  ) {
    throw new Error("Please select a valid receiving department.");
  }

  const now = new Date().toISOString();

  const newRecord = {
    id: crypto.randomUUID(),
    reference: `SHR-${Date.now()}`,
    fromDepartment,
    sharedWith: recipients,
    recordType: recordData.recordType || "General Coordination",
    title: recordData.title || "Shared Department Record",
    description: recordData.description || "",
    relatedReference: recordData.relatedReference || "",
    sharedData: recordData.sharedData || {},
    status: "Shared",
    createdAt: now,
    updatedAt: now,
    history: [
      {
        action: "Record shared",
        department: fromDepartment,
        date: now,
      },
    ],
  };

  saveSharedRecords([...records, newRecord]);

  return newRecord;
};

export const updateSharedRecord = (recordId, updates) => {
  const records = readSharedRecords();

  const updatedAt = new Date().toISOString();

  const updatedRecords = records.map((record) => {
    if (record.id !== recordId) return record;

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
