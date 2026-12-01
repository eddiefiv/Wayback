import { useEffect, useState } from "react";
import { getMyNotifications, markNotificationRead } from "../api.js";
import "./css/Notifications.css";

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function Notifications({ token }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getMyNotifications(token)
      .then((data) => {
        if (active) setNotifications(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Could not load notifications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleRead(notification) {
    try {
      const updated = await markNotificationRead(notification.id, token);
      setNotifications((current) =>
        current.map((entry) => entry.id === updated.id ? updated : entry)
      );
    } catch (requestError) {
      setError(requestError.message || "Could not mark the notification as read.");
    }
  }

  return (
    <main className="notifications-page">
      <h2>Notifications</h2>
      {loading ? (
        <p>Loading notifications...</p>
      ) : error ? (
        <p className="error-message" role="alert">{error}</p>
      ) : notifications.length === 0 ? (
        <p>No automatic-match notifications yet.</p>
      ) : (
        <div className="notification-list">
          {notifications.map((notification) => (
            <article
              className={`notification-card ${notification.read_at ? "read" : "unread"}`}
              key={notification.id}
            >
              <p>{notification.message}</p>
              <p className="notification-date">Received {formatDate(notification.created_at)}</p>
              {!notification.read_at && (
                <button type="button" onClick={() => handleRead(notification)}>
                  Mark as read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default Notifications;
