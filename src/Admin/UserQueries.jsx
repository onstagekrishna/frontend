
import React, { useEffect, useMemo, useState } from "react";
import {
  FaUser,
  FaEnvelope,
  FaSearch,
  FaCheckCircle,
  FaClock,
  FaEye,
  FaTrash,
  FaSyncAlt,
} from "react-icons/fa";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import "./UserQueries.css";

const BASE_URL = "https://api.onstage.co.in/api/v1";
const RESOLVED_KEY = "resolvedUserQueries";
const DELETE_AFTER = 24 * 60 * 60 * 1000;

export default function UserQueries() {
  const [queries, setQueries] = useState([]);
  const [resolvedQueries, setResolvedQueries] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("active");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const getToken = () => localStorage.getItem("token");

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  });

  const getQueryId = (item) => item?._id || item?.id;

  const formatDate = (date) => {
    if (!date) return "No date";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "No date";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Load resolved queries
  const loadResolvedQueries = () => {
    try {
      const saved =
        JSON.parse(localStorage.getItem(RESOLVED_KEY)) || [];

      const valid = saved.filter(
        (item) =>
          item.resolvedAt &&
          Date.now() - item.resolvedAt < DELETE_AFTER
      );

      localStorage.setItem(RESOLVED_KEY, JSON.stringify(valid));
      setResolvedQueries(valid);
    } catch {
      localStorage.removeItem(RESOLVED_KEY);
      setResolvedQueries([]);
    }
  };

  useEffect(() => {
    loadResolvedQueries();
    fetchUserQueries();
  }, []);

  // Fetch API queries
  const fetchUserQueries = async () => {
    try {
      setLoading(true);

      const res = await fetch(`${BASE_URL}/userQuery`, {
        method: "GET",
        credentials: "include",
        headers: authHeaders(),
      });

      const data = await res.json();

      if (res.ok && data.success === true) {
        const apiQueries =
          data.queries || data.data || data.userQueries || [];

        const savedResolved =
          JSON.parse(localStorage.getItem(RESOLVED_KEY)) || [];

        const validResolved = savedResolved.filter(
          (item) =>
            item.resolvedAt &&
            Date.now() - item.resolvedAt < DELETE_AFTER
        );

        localStorage.setItem(
          RESOLVED_KEY,
          JSON.stringify(validResolved)
        );

        setResolvedQueries(validResolved);

        const activeQueries = apiQueries.filter((item) => {
          return !validResolved.some(
            (r) => getQueryId(r) === getQueryId(item)
          );
        });

        setQueries(activeQueries);
      } else {
        setQueries([]);
      }
    } catch (error) {
      console.error("User Queries Error:", error);
      setQueries([]);
    } finally {
      setLoading(false);
    }
  };

  // Latest date first
  const filteredQueries = useMemo(() => {
    const list =
      activeFilter === "active" ? queries : resolvedQueries;

    const search = searchTerm.trim().toLowerCase();

    return [...list]
      .filter((item) => {
        const text = `
          ${item.firstName || ""}
          ${item.lastName || ""}
          ${item.email || ""}
          ${item.mobile || ""}
          ${item.phone || ""}
          ${item.phoneNumber || ""}
          ${item.mobileNumber || ""}
          ${item.subject || ""}
          ${item.message || ""}
        `.toLowerCase();

        return text.includes(search);
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return (
          (Number.isFinite(dateB) ? dateB : 0) -
          (Number.isFinite(dateA) ? dateA : 0)
        );
      });
  }, [queries, resolvedQueries, searchTerm, activeFilter]);

  // Save resolved query
  const saveResolvedQuery = (item, queryId) => {
    const resolvedItem = {
      ...item,
      resolvedAt: Date.now(),
    };

    setQueries((prev) =>
      prev.filter((q) => getQueryId(q) !== queryId)
    );

    const oldResolved =
      JSON.parse(localStorage.getItem(RESOLVED_KEY)) || [];

    const updatedResolved = [
      resolvedItem,
      ...oldResolved.filter(
        (r) => getQueryId(r) !== queryId
      ),
    ];

    localStorage.setItem(
      RESOLVED_KEY,
      JSON.stringify(updatedResolved)
    );

    setResolvedQueries(updatedResolved);
    setActiveFilter("resolved");
  };

  // Resolve query
  const handleResolve = async (item) => {
    const queryId = getQueryId(item);

    if (!queryId) {
      Swal.fire("Error!", "Query ID not found.", "error");
      return;
    }

    const result = await Swal.fire({
      title: "Resolve Query?",
      text: "This query will be moved to resolved queries.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Yes, Resolve",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      setDeletingId(queryId);

      const res = await fetch(
        `${BASE_URL}/delete-contact-query/${queryId}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: authHeaders(),
        }
      );

      const data = await res.json();

      if (res.ok && data.success === true) {
        saveResolvedQuery(item, queryId);

        Swal.fire({
          title: "Resolved!",
          text: data.message || "Query resolved successfully.",
          icon: "success",
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        Swal.fire(
          "Failed!",
          data.message || "Query resolve failed.",
          "error"
        );
      }
    } catch (error) {
      Swal.fire("Error!", "Something went wrong.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  // View popup - Email and Subject inside popup
  const handleView = (item) => {
    const escapeHTML = (value) =>
      String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const name = `${item.firstName || "Unknown"} ${
      item.lastName || ""
    }`;

    Swal.fire({
      title: "Query Details",
      width: "600px",
      confirmButtonText: "Close",
      confirmButtonColor: "#3a182f",
      html: `
        <div class="uq-view-details">

          <div class="uq-view-row">
            <strong>Customer Name</strong>
            <p>${escapeHTML(name)}</p>
          </div>

          <div class="uq-view-row">
            <strong>Email Address</strong>
            <p>${escapeHTML(item.email || "No email")}</p>
          </div>

          <div class="uq-view-row">
            <strong>Mobile Number</strong>
            <p>${escapeHTML(
              item.mobile ||
              item.phone ||
              item.phoneNumber ||
              item.mobileNumber ||
              "No mobile number"
            )}</p>
          </div>

          <div class="uq-view-row">
            <strong>Subject</strong>
            <p>${escapeHTML(item.subject || "No subject")}</p>
          </div>

          <div class="uq-view-row">
            <strong>Date & Time</strong>
            <p>${escapeHTML(formatDate(item.createdAt))}</p>
          </div>

          <div class="uq-view-row uq-view-message">
            <strong>Message</strong>
            <p>${escapeHTML(item.message || "No message")}</p>
          </div>

        </div>
      `,
    });
  };

  // Delete query
  const handleDelete = async (item) => {
    const queryId = getQueryId(item);

    if (!queryId) {
      Swal.fire("Error!", "Query ID not found.", "error");
      return;
    }

    const result = await Swal.fire({
      title: "Delete Query?",
      text: "Are you sure you want to permanently delete this query?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#777",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      setDeletingId(queryId);

      if (activeFilter === "active") {
        const res = await fetch(
          `${BASE_URL}/delete-contact-query/${queryId}`,
          {
            method: "DELETE",
            credentials: "include",
            headers: authHeaders(),
          }
        );

        const data = await res.json();

        if (!res.ok || data.success !== true) {
          throw new Error(data.message || "Delete failed.");
        }

        setQueries((prev) =>
          prev.filter((q) => getQueryId(q) !== queryId)
        );
      } else {
        const updated = resolvedQueries.filter(
          (q) => getQueryId(q) !== queryId
        );

        localStorage.setItem(
          RESOLVED_KEY,
          JSON.stringify(updated)
        );

        setResolvedQueries(updated);
      }

      Swal.fire({
        title: "Deleted!",
        text: "Query deleted successfully.",
        icon: "success",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "Failed!",
        error.message || "Unable to delete query.",
        "error"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="uq-page">

      {/* Header */}
      <div className="uq-header">
        <div>
          <h1>User Queries</h1>
          <p className="adm-subtitle">
            View and manage customer queries.
          </p>
        </div>

        <div className="uq-header-actions">
          <div className="uq-search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Search queries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button
            className="uq-refresh-btn"
            onClick={fetchUserQueries}
            disabled={loading}
          >
            <FaSyncAlt className={loading ? "uq-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="uq-tabs">
        <button
          className={activeFilter === "active" ? "active" : ""}
          onClick={() => setActiveFilter("active")}
        >
          Active Queries <span>{queries.length}</span>
        </button>

        <button
          className={activeFilter === "resolved" ? "active" : ""}
          onClick={() => setActiveFilter("resolved")}
        >
          Resolved <span>{resolvedQueries.length}</span>
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="uq-state-box">Loading queries...</div>
      ) : filteredQueries.length === 0 ? (
        <div className="uq-state-box">
          <FaEnvelope />
          <h3>No Queries Found</h3>
          <p>No customer queries available.</p>
        </div>
      ) : (
        <div className="uq-table-wrapper">
          <table className="uq-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Customer</th>
                <th>Message</th>
                <th>Date & Time</th>
                <th>Status</th>
                <th className="uq-action-heading">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredQueries.map((item, index) => {
                const queryId = getQueryId(item);
                const isDeleting = deletingId === queryId;

                return (
                  <tr key={queryId || index}>
                    <td className="uq-number">{index + 1}</td>

                    <td>
                      <div className="uq-customer">
                        <div className="uq-avatar">
                          <FaUser />
                        </div>

                        <div>
                          <strong>
                            {item.firstName || "Unknown"}{" "}
                            {item.lastName || ""}
                          </strong>
                          <small>
                            {item.mobile ||
                              item.phone ||
                              item.phoneNumber ||
                              item.mobileNumber ||
                              "No mobile number"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="uq-message-text">
                        {item.message || "No message"}
                      </div>
                    </td>

                    <td className="uq-date">
                      <FaClock />
                      <span>{formatDate(item.createdAt)}</span>
                    </td>

                    <td>
                      {activeFilter === "active" ? (
                        <span className="uq-status-active">
                          <span className="uq-status-dot"></span>
                          Active
                        </span>
                      ) : (
                        <span className="uq-status-resolved">
                          <FaCheckCircle />
                          Resolved
                        </span>
                      )}
                    </td>

                    <td>
                      <div className="uq-actions">
                        <button
                          className="uq-view-btn"
                          onClick={() => handleView(item)}
                          title="View details"
                        >
                          <FaEye />
                        </button>

                        {activeFilter === "active" && (
                          <button
                            className="uq-resolve-btn"
                            disabled={isDeleting}
                            onClick={() => handleResolve(item)}
                            title="Resolve query"
                          >
                            <FaCheckCircle />
                          </button>
                        )}

                        <button
                          className="uq-delete-btn"
                          disabled={isDeleting}
                          onClick={() => handleDelete(item)}
                          title="Delete query"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="uq-table-footer">
            <span>
              Showing <strong>{filteredQueries.length}</strong> queries
            </span>
            <span>
              Sorted by: <strong>Newest First</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
