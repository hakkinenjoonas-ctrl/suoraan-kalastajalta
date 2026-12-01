import { describe, expect, it } from "vitest";
import { groupConsumerCommissionReservations } from "../lib/consumerAdminBilling.js";

describe("consumer admin billing", () => {
  it("groups all package sizes in one commissionable reservation", () => {
    const reservations = groupConsumerCommissionReservations([
      { id: "line-1", reservation_group_id: "reservation-1", variant_label: "1 kg", unit_count: 4, total_including_vat: 40, net_trade_value: 35.24, commission_amount: 2.82, commission_status: "unbilled" },
      { id: "line-2", reservation_group_id: "reservation-1", variant_label: "0,5 kg", unit_count: 1, total_including_vat: 5, net_trade_value: 4.41, commission_amount: 0.35, commission_status: "unbilled" },
    ]);

    expect(reservations).toHaveLength(1);
    expect(reservations[0]).toMatchObject({
      id: "reservation-1",
      lines: ["4 × 1 kg", "1 × 0,5 kg"],
      totalIncludingVat: 45,
      netTradeValue: 39.65,
      commissionAmount: 3.17,
    });
  });

  it("excludes uninvoiced cancelled orders but retains previously invoiced ones for credit review", () => {
    const reservations = groupConsumerCommissionReservations([
      { id: "cancelled-1", order_status: "cancelled", commission_status: "unbilled", net_trade_value: 10, commission_amount: 0.8 },
      { id: "cancelled-2", order_status: "cancelled", commission_status: "invoiced", net_trade_value: 20, commission_amount: 1.6 },
      { id: "active-1", order_status: "reserved", commission_status: "unbilled", net_trade_value: 10, commission_amount: 0.8 },
    ]);
    expect(reservations.map((item) => item.id)).toEqual(["cancelled-2", "active-1"]);
    expect(reservations[0].commissionAmount).toBe(1.6);
  });

  it("separates cancelled invoiced lines from active lines in the same reservation", () => {
    const reservations = groupConsumerCommissionReservations([
      { id: "active", reservation_group_id: "group-1", order_status: "reserved", commission_status: "invoiced", commission_amount: 3 },
      { id: "cancelled", reservation_group_id: "group-1", order_status: "cancelled", commission_status: "invoiced", commission_amount: 1 },
      { id: "cancelled-unbilled", reservation_group_id: "group-1", order_status: "cancelled", commission_status: "unbilled", commission_amount: 2 },
    ]);
    expect(reservations).toHaveLength(2);
    expect(reservations.map((item) => item.commissionAmount)).toEqual([3, 1]);
    expect(reservations.map((item) => item.order_status)).toEqual(["reserved", "cancelled"]);
    expect(reservations[0].displayKey).not.toBe(reservations[1].displayKey);
  });
});
