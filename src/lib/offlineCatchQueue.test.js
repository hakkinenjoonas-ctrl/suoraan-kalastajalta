import { describe, expect, it } from "vitest";
import { createOfflineCatchQueueItem } from "./offlineCatchQueue.js";

describe("offline catch queue", () => {
  it("gives every queued catch a stable client sync id", () => {
    const item = createOfflineCatchQueueItem({ batch_id: "OFF-20261107-ABC" }, new Date("2026-11-07T08:00:00.000Z"));
    expect(item.payload.client_sync_id).toBe(item.clientSyncId);
    expect(item.createdAt).toBe("2026-11-07T08:00:00.000Z");
    expect(item.payload.batch_id).toBe("OFF-20261107-ABC");
  });
});
