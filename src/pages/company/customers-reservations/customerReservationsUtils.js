export const ENQUIRIES_KEY = "elanEnquiries";

/* READ ENQUIRY RECORDS */

export const readEnquiries = () => {
  try {
    if (typeof localStorage === "undefined") return [];

    const saved = localStorage.getItem(ENQUIRIES_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to read enquiry records:", error);
    return [];
  }
};

/* NORMALISATION */

export const normalizeValue = (value, fallback = "") =>
  String(value ?? fallback)
    .trim()
    .toLowerCase();

export const getRequestType = (record) =>
  normalizeValue(record?.enquiryType || record?.type);

export const getRecordStatus = (record) =>
  String(record?.status || "Requested").trim() || "Requested";

/* REQUEST CLASSIFICATION */

export const isViewingRequest = (record) => {
  const type = getRequestType(record);

  return (
    type === "property_viewing" ||
    type === "land_viewing" ||
    type.includes("viewing")
  );
};

export const isStayReservation = (record) => {
  const category = normalizeValue(record?.category);
  const enquiryType = normalizeValue(record?.enquiryType);

  return (
    category === "stay" &&
    (enquiryType === "booking" || Boolean(record?.bookingDetails))
  );
};

/* GENERAL CUSTOMER ENQUIRIES */

export const isGeneralEnquiry = (record) => {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return false;
  }

  return !isViewingRequest(record) && !isStayReservation(record);
};

/* VIEWING DETAILS */

export const getViewingDate = (record) =>
  record?.viewingDetails?.preferredDate ||
  record?.preferredDate ||
  record?.viewingDate ||
  "";

export const getViewingTime = (record) =>
  record?.viewingDetails?.preferredTime ||
  record?.preferredTime ||
  record?.viewingTime ||
  "";

export const getViewingStatus = (record) =>
  record?.viewingStatus ||
  record?.viewingDetails?.status ||
  record?.status ||
  "Requested";

/* CUSTOMER DETAILS */

export const getCustomerName = (record) =>
  record?.customerName ||
  record?.customer?.fullName ||
  record?.customer?.name ||
  "Customer name unavailable";

export const getCustomerEmail = (record) =>
  record?.customerEmail || record?.customer?.email || "";

export const getCustomerPhone = (record) =>
  record?.customerPhone || record?.customer?.phone || "";

/* LISTING DETAILS */

export const getListingTitle = (record) =>
  record?.listing?.title ||
  record?.listing?.name ||
  "Property details unavailable";

export const getListingLocation = (record) => record?.listing?.location || "";

/* CUSTOMER CHANGE REQUESTS */

export const getCustomerRequests = (record) =>
  Array.isArray(record?.customerRequests) ? record.customerRequests : [];

export const getChangeRequestLabel = (type) => {
  const labels = {
    stay_cancellation: "Stay Cancellation",
    viewing_cancellation: "Viewing Cancellation",
    early_checkout: "Early Checkout",
    reservation_change: "Reservation Change",
  };

  return labels[normalizeValue(type)] || "Customer Request";
};

/* DATE FORMATTING */

export const formatRequestDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export const formatDate = (value) => {
  if (!value) return "Not specified";

  const dateString = String(value).trim();

  if (!dateString) return "Not specified";

  // Handle YYYY-MM-DD as a local calendar date.
  const dateOnlyMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  let parsed;

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;

    parsed = new Date(Number(year), Number(month) - 1, Number(day));

    // Reject impossible calendar dates.
    if (
      parsed.getFullYear() !== Number(year) ||
      parsed.getMonth() !== Number(month) - 1 ||
      parsed.getDate() !== Number(day)
    ) {
      return "Date unavailable";
    }
  } else {
    parsed = new Date(value);
  }

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/* TIME FORMATTING */

export const formatTime = (time) => {
  if (!time) return "Not specified";

  const timeString = String(time).trim();

  const match = timeString.match(/^(\d{1,2}):(\d{2})$/);

  if (!match) return timeString;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return timeString;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
  });
};
