export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "The request could not be completed.");
  }

  return data;
}

export function getItems() {
  return request("/items");
}

export function getMySubmissions(token) {
  return request("/items/mine", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function saveItem(item, token) {
  return request("/items", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(item)
  });
}

export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });
}

export function register(name, email, password) {
  return request("/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, email, password })
  });
}

export function submitClaim(itemId, claim, token) {
  return request(`/claims/${itemId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: claim instanceof FormData ? claim : (() => {
      const formData = new FormData();
      formData.set("explanation", claim.explanation);
      formData.set("evidence", JSON.stringify(claim.evidence || []));
      return formData;
    })()
  });
}

export function runItemMatch(itemId, token) {
  return request(`/items/${itemId}/match`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });
}

export function getStaffMatches(token) {
  return request("/items/matches/staff", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export function getMyMatches(token) {
  return request("/items/matches/mine", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export function getMyNotifications(token) {
  return request("/notifications/mine", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export function markNotificationRead(notificationId, token) {
  return request(`/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` }
  });
}

export function getMyClaims(token) {
  return request("/claims/mine", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function getStaffItems(token) {
  return request("/items/staff", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function updateItem(itemId, item, token) {
  return request(`/items/${itemId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(item)
  });
}

export function removeItem(itemId, token) {
  return request(`/items/${itemId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function getAdminUsers(token) {
  return request("/admin/users", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function getAdminUser(userId, token) {
  return request(`/admin/users/${userId}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function updateAdminUser(userId, user, token) {
  return request(`/admin/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(user)
  });
}

export function getAdminReport(type, token) {
  return request(`/admin/reports?type=${encodeURIComponent(type)}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function getClaimsForReview(token) {
  return request("/claims/review", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function reviewClaim(claimId, status, adminNotes, token) {
  return request(`/claims/${claimId}/review`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status, admin_notes: adminNotes })
  });
}
