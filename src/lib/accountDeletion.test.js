import { describe, expect, it, vi } from "vitest";
import { confirmOwnAccountDeletion } from "./accountDeletion.js";

describe("own account deletion confirmation", () => {
  it("stops immediately when the first confirmation is declined", () => {
    const confirm = vi.fn(() => false);
    expect(confirmOwnAccountDeletion("fi", confirm)).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
  });
  it("requires the final confirmation as well", () => {
    const confirm = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
    expect(confirmOwnAccountDeletion("en", confirm)).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(2);
  });
  it.each(["fi", "sv", "en"])("warns about both stores before confirming deletion in %s", (locale) => {
    const confirm = vi.fn(() => true);
    expect(confirmOwnAccountDeletion(locale, confirm)).toBe(true);
    expect(confirm).toHaveBeenCalledTimes(2);
    const message = confirm.mock.calls[1][0];
    expect(message).toContain("App Store");
    expect(message).toContain("Google Play");
  });
});
