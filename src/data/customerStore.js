const CUSTOMERS_KEY = "elanCustomers";

export const readCustomers = () => {
  try {
    const saved = localStorage.getItem(CUSTOMERS_KEY);
    const customers = saved ? JSON.parse(saved) : [];

    return Array.isArray(customers) ? customers : [];
  } catch (error) {
    console.error("Could not read customer records:", error);
    return [];
  }
};

export const saveCustomers = (customers) => {
  if (!Array.isArray(customers)) {
    throw new Error("Customer records must be an array.");
  }

  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));

  window.dispatchEvent(new Event("elanCustomersUpdated"));
};

export const findCustomerByEmail = (email) => {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();

  return (
    readCustomers().find(
      (customer) => customer.email?.trim().toLowerCase() === normalizedEmail,
    ) || null
  );
};

export const createCustomer = (customerDetails) => {
  const customers = readCustomers();
  const normalizedEmail = String(customerDetails.email || "")
    .trim()
    .toLowerCase();

  if (!normalizedEmail) {
    throw new Error("A customer email address is required.");
  }

  const existingCustomer = customers.find(
    (customer) => customer.email?.trim().toLowerCase() === normalizedEmail,
  );

  if (existingCustomer) {
    return {
      created: false,
      customer: existingCustomer,
    };
  }

  const customer = {
    customerId: `ELAN-CUS-${globalThis.crypto.randomUUID()}`,
    firstName: String(customerDetails.firstName || "").trim(),
    lastName: String(customerDetails.lastName || "").trim(),
    fullName: `${String(customerDetails.firstName || "").trim()} ${String(
      customerDetails.lastName || "",
    ).trim()}`.trim(),
    email: normalizedEmail,
    phone: String(customerDetails.phone || "").trim(),
    accountType: "explorer",
    status: "Active",
    registeredAt: new Date().toISOString(),
    source: "Website Registration",
  };

  saveCustomers([...customers, customer]);

  return {
    created: true,
    customer,
  };
};

export const subscribeToCustomerUpdates = (callback) => {
  window.addEventListener("elanCustomersUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanCustomersUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
