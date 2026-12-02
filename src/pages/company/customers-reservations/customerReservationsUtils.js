export const ENQUIRIES_KEY = "elanEnquiries";

export const readEnquiries = () => {
  try {
    const saved = localStorage.getItem(ENQUIRIES_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const getRequestType = (record) =>
  String(record?.enquiryType || record?.type || "").toLowerCase();

export const isViewingRequest = (record) => {
  const type = getRequestType(record);

  return (
    type === "property_viewing" ||
    type === "land_viewing" ||
    type.includes("viewing")
  );
};

export const isStayReservation = (record) =>
  record?.category === "stay" &&
  (record?.enquiryType === "booking" || Boolean(record?.bookingDetails));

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

export const getCustomerName = (record) =>
  record?.customerName ||
  record?.customer?.fullName ||
  record?.customer?.name ||
  "Customer name unavailable";

export const getCustomerEmail = (record) =>
  record?.customerEmail || record?.customer?.email || "";

export const getCustomerPhone = (record) =>
  record?.customerPhone || record?.customer?.phone || "";

export const getListingTitle = (record) =>
  record?.listing?.title ||
  record?.listing?.name ||
  "Property details unavailable";

export const getListingLocation = (record) => record?.listing?.location || "";

export const getCustomerRequests = (record) =>
  Array.isArray(record?.customerRequests) ? record.customerRequests : [];

export const getChangeRequestLabel = (type) => {
  const labels = {
    stay_cancellation: "Stay Cancellation",
    viewing_cancellation: "Viewing Cancellation",
    early_checkout: "Early Checkout",
    reservation_change: "Reservation Change",
  };

  return labels[type] || "Customer Request";
};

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

export const formatDate = (date) => {
  if (!date) return "Not specified";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatTime = (time) => {
  if (!time) return "Not specified";

  const [hours, minutes] = time.split(":");

  if (hours === undefined || minutes === undefined) {
    return time;
  }

  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
  });
};
