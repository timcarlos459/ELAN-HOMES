import { useEffect, useState } from "react";
import "./LiveSupportWorkspace.css";

import {
  readLiveSupportConversations,
  addLiveSupportMessage,
  updateLiveSupportConversation,
  subscribeToLiveSupportUpdates,
} from "../../../data/liveSupportStore";

export default function LiveSupportWorkspace() {
  const [conversations, setConversations] = useState(
    readLiveSupportConversations,
  );

  const [selectedId, setSelectedId] = useState("");
  const [reply, setReply] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    const refreshConversations = () => {
      setConversations(readLiveSupportConversations());
    };

    return subscribeToLiveSupportUpdates(refreshConversations);
  }, []);

  const filteredConversations = conversations.filter((conversation) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      conversation.customerName?.toLowerCase().includes(searchText) ||
      conversation.customerEmail?.toLowerCase().includes(searchText) ||
      conversation.reference?.toLowerCase().includes(searchText) ||
      conversation.relatedReference?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || conversation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ||
    filteredConversations[0] ||
    null;

  const refresh = () => {
    setConversations(readLiveSupportConversations());
  };

  const handleReply = (event) => {
    event.preventDefault();

    if (!selectedConversation || !reply.trim()) return;

    addLiveSupportMessage(
      selectedConversation.id,
      reply,
      "staff",
      "Customer Service",
    );

    setReply("");
    refresh();
  };

  const handleStatusChange = (status) => {
    if (!selectedConversation) return;

    updateLiveSupportConversation(
      selectedConversation.id,
      { status },
      "Customer Service",
    );

    refresh();
  };

  const handleAssignment = (event) => {
    event.preventDefault();

    if (!selectedConversation || !assignedTo.trim()) return;

    updateLiveSupportConversation(
      selectedConversation.id,
      { assignedTo: assignedTo.trim() },
      "Customer Service",
    );

    setAssignedTo("");
    refresh();
  };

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
        <aside className="live-support-inbox">
          <div className="live-support-inbox-heading">
            <h2>Conversations</h2>
            <span>{filteredConversations.length}</span>
          </div>

          <input
            type="search"
            className="live-support-search"
            placeholder="Search customers or references..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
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
                  onClick={() => {
                    setSelectedId(conversation.id);
                    setAssignedTo(conversation.assignedTo || "");
                  }}
                >
                  <div className="live-support-conversation-top">
                    <strong>{conversation.customerName}</strong>

                    <span
                      className={`live-support-status-tag ${conversation.status
                        ?.toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {conversation.status}
                    </span>
                  </div>

                  <span className="live-support-reference">
                    {conversation.reference}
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

                  <h2>{selectedConversation.customerName}</h2>

                  <p>
                    {selectedConversation.customerEmail || "Email not provided"}
                  </p>
                </div>

                <span className="live-support-reference-large">
                  {selectedConversation.reference}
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
                    />

                    <button type="submit">Assign</button>
                  </div>
                </form>

                <div className="live-support-status-actions">
                  <span>Update conversation status</span>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleStatusChange("Open")}
                    >
                      Open
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange("In Progress")}
                    >
                      In Progress
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange("Closed")}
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

                {(selectedConversation.messages || []).map((item) => (
                  <div
                    key={item.id}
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

                    <p>{item.message}</p>
                  </div>
                ))}
              </div>

              {selectedConversation.status !== "Closed" && (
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
                    required
                  />

                  <button type="submit" disabled={!reply.trim()}>
                    Send Reply
                  </button>
                </form>
              )}

              {selectedConversation.status === "Closed" && (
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
                    <div key={`${item.createdAt}-${index}`}>
                      <strong>{item.action}</strong>
                      <span>
                        {item.performedBy} · {formatDate(item.createdAt)}
                      </span>
                    </div>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
