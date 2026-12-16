// A marketing link can preselect registration, never change an existing account's role.
export function requestedRegistrationRole(locationLike = typeof window !== "undefined" ? window.location : null) {
  const role = new URLSearchParams(locationLike?.search || "").get("role");
  return role === "buyer" ? "buyer" : "member";
}
