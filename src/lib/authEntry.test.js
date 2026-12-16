import { describe, expect, it } from "vitest";
import { requestedRegistrationRole } from "./authEntry.js";
describe("marketing registration entry", () => {
  it("preselects the business buyer from the business marketing link", () => {
    expect(requestedRegistrationRole({ search: "?role=buyer" })).toBe("buyer");
  });
  it("keeps the normal default for absent or unrecognized roles", () => {
    for (const search of ["", "?role=owner", "?role=processor", "?role=consumer"]) expect(requestedRegistrationRole({ search })).toBe("member");
    expect(requestedRegistrationRole(null)).toBe("member");
  });
});
