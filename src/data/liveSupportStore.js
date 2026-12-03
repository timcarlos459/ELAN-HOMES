const LIVE_SUPPORT_KEY = "elanLiveSupportConversations";

const notifyLiveSupportUpdate = () => {
  window.dispatchEvent(new Event("elanLiveSupportUpdated"));
};

export const readLiveSupportConversations = () => {
  try {
    const saved = localStorage.getItem(LIVE_SUPPORT_KEY);
    const conversations = saved ? JSON.parse(saved) : [];

    return Array.isArray(conversations) ? conversations : [];
  } catch {
    return [];
  }
};

export const saveLiveSupportConversations = (conversations) => {
  if (!Array.isArray(conversations)) {
    throw new Error("Live Support conversations must be an array.");
  }

  localStorage.setItem(LIVE_SUPPORT_KEY, JSON.stringify(conversations));

  notifyLiveSupportUpdate();
};

export const createLiveSupportConversation = ({
  customerName = "Website Customer",
  customerEmail = "",
  accountType = "",
  reference = "",
  message,
}) => {
  if (!message || !message.trim()) {
    throw new Error("A support message is required.");
  }

  const conversations = readLiveSupportConversations();
  const now = new Date().toISOString();

  const conversation = {
    id: crypto.randomUUID(),
    reference: `SUP-${Date.now()}`,
    customerName: customerName.trim() || "Website Customer",
    customerEmail: customerEmail.trim().toLowerCase(),
    accountType,
    relatedReference: reference.trim(),
    status: "Open",
    priority: "Normal",
    assignedTo: "",
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: crypto.randomUUID(),
        sender: "customer",
        senderName: customerName.trim() || "Website Customer",
        message: message.trim(),
        createdAt: now,
      },
    ],
    history: [
      {
        action: "Support conversation created",
        performedBy: "Customer",
        createdAt: now,
      },
    ],
  };

  saveLiveSupportConversations([conversation, ...conversations]);

  return conversation;
};

export const updateLiveSupportConversation = (
  conversationId,
  updates,
  performedBy = "Customer Service",
) => {
  const conversations = readLiveSupportConversations();
  const now = new Date().toISOString();

  const updatedConversations = conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;

    return {
      ...conversation,
      ...updates,
      id: conversation.id,
      reference: conversation.reference,
      createdAt: conversation.createdAt,
      updatedAt: now,
      history: [
        ...(Array.isArray(conversation.history) ? conversation.history : []),
        {
          action: updates.status
            ? `Status changed to ${updates.status}`
            : updates.assignedTo
              ? `Assigned to ${updates.assignedTo}`
              : "Conversation updated",
          performedBy,
          createdAt: now,
        },
      ],
    };
  });

  saveLiveSupportConversations(updatedConversations);

  return (
    updatedConversations.find(
      (conversation) => conversation.id === conversationId,
    ) || null
  );
};

export const addLiveSupportMessage = (
  conversationId,
  message,
  sender = "customer",
  senderName = "",
) => {
  if (!message || !message.trim()) {
    throw new Error("A message cannot be empty.");
  }

  const conversations = readLiveSupportConversations();
  const now = new Date().toISOString();

  const updatedConversations = conversations.map((conversation) => {
    if (conversation.id !== conversationId) return conversation;

    return {
      ...conversation,
      status:
        sender === "customer" && conversation.status === "Closed"
          ? "Open"
          : conversation.status,
      updatedAt: now,
      messages: [
        ...(Array.isArray(conversation.messages) ? conversation.messages : []),
        {
          id: crypto.randomUUID(),
          sender,
          senderName:
            senderName ||
            (sender === "customer" ? "Customer" : "Customer Service"),
          message: message.trim(),
          createdAt: now,
        },
      ],
      history: [
        ...(Array.isArray(conversation.history) ? conversation.history : []),
        {
          action: "Message added",
          performedBy: senderName || sender,
          createdAt: now,
        },
      ],
    };
  });

  saveLiveSupportConversations(updatedConversations);

  return (
    updatedConversations.find(
      (conversation) => conversation.id === conversationId,
    ) || null
  );
};

export const subscribeToLiveSupportUpdates = (callback) => {
  window.addEventListener("elanLiveSupportUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanLiveSupportUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
