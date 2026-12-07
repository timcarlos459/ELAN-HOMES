import { useCallback, useEffect, useMemo, useState } from "react";
import "./LiveSupportWorkspace.css";

import {
  readLiveSupportConversations,
  addLiveSupportMessage,
  updateLiveSupportConversation,
  subscribeToLiveSupportUpdates,
} from "../../../data/liveSupportStore";

const DEPARTMENT = "Customer Service";

const safeReadConversations = () => {
  try {
    const records = readLiveSupportConversations();
    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Unable to read live support conversations:", error);
    return [];
  }
};

const getStatusClass = (status) =>
  String(status || "Open")
    .toLowerCase()
    .replace(/\s+/g, "-");

export default function LiveSupportWorkspace() {
  const [conversations, setConversations] = useState(safeReadConversations);

  const [selectedId, setSelectedId] = useState("");
  const [reply, setReply] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(() => {
    setConversations(safeReadConversations());
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToLiveSupportUpdates(refresh);

    return typeof unsubscribe === "function" ? unsubscribe : undefined;
  }, [refresh]);

  const filteredConversations = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const matchesSearch =
        !searchText ||
        [
          conversation.customerName,
          conversation.customerEmail,
          conversation.reference,
          conversation.relatedReference,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(searchText),
        );

      const matchesStatus =
        statusFilter === "All" || conversation.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [conversations, search, statusFilter]);

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ||
    filteredConversations[0] ||
    null;

  const totalOpen = conversations.filter(
    (item) => item.status === "Open",
  ).length;

  const totalInProgress = conversations.filter(
    (item) => item.status === "In Progress",
  ).length;

  const totalClosed = conversations.filter(
    (item) => item.status === "Closed",
  ).length;

  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
  };

  const handleSelectConversation = (conversation) => {
    setSelectedId(conversation.id);
    setAssignedTo(conversation.assignedTo || "");
    setReply("");
    setFeedback(null);
  };

  const handleReply = (event) => {
    event.preventDefault();

    const message = reply.trim();

    if (!selectedConversation || !message || saving) return;

    const currentRecord = safeReadConversations().find(
      (item) => item.id === selectedConversation.id,
    );

    if (!currentRecord) {
      refresh();
      showFeedback(
        "error",
        "This conversation could not be found. Refresh the inbox and try again.",
      );
      return;
    }

    if (currentRecord.status === "Closed") {
      refresh();
      showFeedback(
        "error",
        "This conversation is closed. Reopen it before sending a reply.",
      );
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      addLiveSupportMessage(
        selectedConversation.id,
        message,
        "staff",
        DEPARTMENT,
      );

      setReply("");
      refresh();

      showFeedback(
        "success",
        "Your reply has been added to the conversation history.",
      );
    } catch (error) {
      console.error("Unable to add support reply:", error);

      showFeedback("error", "The reply could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (status) => {
    if (!selectedConversation || saving) return;

    const allowedStatuses = ["Open", "In Progress", "Closed"];

    if (!allowedStatuses.includes(status)) return;

    const currentRecord = safeReadConversations().find(
      (item) => item.id === selectedConversation.id,
    );

    if (!currentRecord) {
      refresh();
      showFeedback("error", "This conversation is no longer available.");
      return;
    }

    if (currentRecord.status === status) {
      showFeedback("success", `Conversation is already ${status}.`);
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      updateLiveSupportConversation(
        selectedConversation.id,
        { status },
        DEPARTMENT,
      );

      refresh();

      showFeedback("success", `Conversation status updated to ${status}.`);
    } catch (error) {
      console.error("Unable to update conversation status:", error);

      showFeedback(
        "error",
        "The conversation status could not be updated. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAssignment = (event) => {
    event.preventDefault();

    const staffName = assignedTo.trim();

    if (!selectedConversation || !staffName || saving) return;

    const currentRecord = safeReadConversations().find(
      (item) => item.id === selectedConversation.id,
    );

    if (!currentRecord) {
      refresh();
      showFeedback("error", "This conversation is no longer available.");
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      updateLiveSupportConversation(
        selectedConversation.id,
        { assignedTo: staffName },
        DEPARTMENT,
      );

      refresh();

      showFeedback("success", `Conversation assigned to ${staffName}.`);
    } catch (error) {
      console.error("Unable to assign conversation:", error);

      showFeedback(
        "error",
        "The conversation could not be assigned. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="live-support-page">
      <div className="live-support-heading">
        <div>
          <span className="live-support-eyebrow">CUSTOMER SERVICE</span>

          <h1>Live Support</h1>

          <p>
            Manage customer conversations, respond to enquiries and coordinate
            support requests.
          </p>
        </div>

        <span className="live-support-status">SUPPORT INBOX</span>
      </div>

      {feedback && (
        <div
          className={`live-support-feedback live-support-feedback-${feedback.type}`}
          role="status"
          aria-live="polite"
        >
          {feedback.message}
        </div>
      )}

      <div className="live-support-stats">
        <div className="live-support-stat">
          <span>Total Conversations</span>
          <strong>{conversations.length}</strong>
        </div>

        <div className="live-support-stat">
          <span>Open</span>
          <strong>{totalOpen}</strong>
        </div>

        <div className="live-support-stat">
          <span>In Progress</span>
          <strong>{totalInProgress}</strong>
        </div>

        <div className="live-support-stat">
          <span>Closed</span>
          <strong>{totalClosed}</strong>
        </div>
      </div>

      <div className="live-support-layout">
        <aside className="live-support-inbox" aria-label="Support inbox">
          <div className="live-support-inbox-heading">
            <h2>Conversations</h2>
            <span>{filteredConversations.length}</span>
          </div>

          <label className="live-support-sr-only" htmlFor="live-support-search">
            Search conversations
          </label>

          <input
            id="live-support-search"
            type="search"
            className="live-support-search"
            placeholder="Search customers or references..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <label className="live-support-sr-only" htmlFor="live-support-filter">
            Filter conversations by status
          </label>

          <select
            id="live-support-filter"
            className="live-support-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All conversations</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Closed">Closed</option>
          </select>

          <div className="live-support-conversation-list">
            {filteredConversations.length === 0 ? (
              <div className="live-support-empty">
                <h3>No conversations found</h3>
                <p>
                  Customer support conversations will appear here when they are
                  submitted.
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation.id}
                  className={`live-support-conversation ${
                    selectedConversation?.id === conversation.id ? "active" : ""
                  }`}
                  aria-pressed={selectedConversation?.id === conversation.id}
                  onClick={() => handleSelectConversation(conversation)}
                >
                  <div className="live-support-conversation-top">
                    <strong>{conversation.customerName || "Customer"}</strong>

                    <span
                      className={`live-support-status-tag ${getStatusClass(
                        conversation.status,
                      )}`}
                    >
                      {conversation.status || "Open"}
                    </span>
                  </div>

                  <span className="live-support-reference">
                    {conversation.reference || "No reference"}
                  </span>

                  <p>
                    {conversation.messages?.[conversation.messages.length - 1]
                      ?.message || "No messages"}
                  </p>

                  <small>{formatDate(conversation.updatedAt)}</small>
                </button>
              ))
            )}
          </div>
        </aside>

        <div className="live-support-main">
          {!selectedConversation ? (
            <div className="live-support-no-selection">
              <h2>Select a conversation</h2>
              <p>
                Choose a customer conversation from the inbox to view messages
                and manage the support request.
              </p>
            </div>
          ) : (
            <>
              <div className="live-support-customer-header">
                <div>
                  <span className="live-support-eyebrow">
                    CUSTOMER CONVERSATION
                  </span>

                  <h2>{selectedConversation.customerName || "Customer"}</h2>

                  <p>
                    {selectedConversation.customerEmail || "Email not provided"}
                  </p>
                </div>

                <span className="live-support-reference-large">
                  {selectedConversation.reference || "No reference"}
                </span>
              </div>

              <div className="live-support-customer-details">
                <div>
                  <span>Account Type</span>
                  <strong>
                    {selectedConversation.accountType || "Not specified"}
                  </strong>
                </div>

                <div>
                  <span>Booking / Enquiry Reference</span>
                  <strong>
                    {selectedConversation.relatedReference || "Not provided"}
                  </strong>
                </div>

                <div>
                  <span>Received</span>
                  <strong>{formatDate(selectedConversation.createdAt)}</strong>
                </div>

                <div>
                  <span>Assigned To</span>
                  <strong>
                    {selectedConversation.assignedTo || "Unassigned"}
                  </strong>
                </div>
              </div>

              <div className="live-support-management">
                <form onSubmit={handleAssignment}>
                  <label htmlFor="live-support-assignee">
                    Assign to staff member
                  </label>

                  <div className="live-support-assignment-row">
                    <input
                      id="live-support-assignee"
                      type="text"
                      placeholder="Enter staff member's name"
                      value={assignedTo}
                      onChange={(event) => setAssignedTo(event.target.value)}
                      maxLength={100}
                    />

                    <button
                      type="submit"
                      disabled={!assignedTo.trim() || saving}
                    >
                      {saving ? "Saving..." : "Assign"}
                    </button>
                  </div>
                </form>

                <div className="live-support-status-actions">
                  <span>Update conversation status</span>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleStatusChange("Open")}
                      disabled={saving}
                      aria-pressed={selectedConversation.status === "Open"}
                    >
                      Open
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange("In Progress")}
                      disabled={saving}
                      aria-pressed={
                        selectedConversation.status === "In Progress"
                      }
                    >
                      In Progress
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange("Closed")}
                      disabled={saving}
                      aria-pressed={selectedConversation.status === "Closed"}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>

              <div className="live-support-messages">
                <div className="live-support-messages-heading">
                  <h3>Conversation History</h3>
                </div>

                {(selectedConversation.messages || []).map((item, index) => (
                  <div
                    key={item.id || `${item.createdAt}-${index}`}
                    className={`live-support-message ${
                      item.sender === "staff"
                        ? "staff-message"
                        : "customer-message"
                    }`}
                  >
                    <div className="live-support-message-meta">
                      <strong>
                        {item.senderName ||
                          (item.sender === "staff"
                            ? "Customer Service"
                            : "Customer")}
                      </strong>

                      <span>{formatDate(item.createdAt)}</span>
                    </div>

                    <p>{item.message || ""}</p>
                  </div>
                ))}

                {(!selectedConversation.messages ||
                  selectedConversation.messages.length === 0) && (
                  <p className="live-support-empty-message">
                    No messages have been recorded for this conversation yet.
                  </p>
                )}
              </div>

              {selectedConversation.status !== "Closed" ? (
                <form
                  className="live-support-reply-form"
                  onSubmit={handleReply}
                >
                  <label htmlFor="live-support-reply">Reply to customer</label>

                  <textarea
                    id="live-support-reply"
                    rows="4"
                    placeholder="Write your response..."
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    maxLength={5000}
                    required
                  />

                  <button type="submit" disabled={!reply.trim() || saving}>
                    {saving ? "Sending..." : "Send Reply"}
                  </button>
                </form>
              ) : (
                <div className="live-support-closed-notice">
                  This conversation is closed. Reopen it to send another
                  response.
                </div>
              )}

              <div className="live-support-history">
                <h3>Activity History</h3>

                {(selectedConversation.history || [])
                  .slice()
                  .reverse()
                  .map((item, index) => (
                    <div key={item.id || `${item.createdAt}-${index}`}>
                      <strong>{item.action || "Activity recorded"}</strong>
                      <span>
                        {item.performedBy || "Staff"} ·{" "}
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  ))}

                {(!selectedConversation.history ||
                  selectedConversation.history.length === 0) && (
                  <p>No activity history is available yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <p className="live-support-data-note">
        Support conversations are currently managed through the application's
        local data store. Secure staff access and persistent customer messaging
        will be connected during backend integration.
      </p>
    </section>
  );
}
