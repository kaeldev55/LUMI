import type {
  PlayerInventorySnapshot
} from "./player-inventory-reader.js";

export interface InventorySummaryItem {
  typeId: string;
  totalAmount: number;
  stackCount: number;
  slots: number[];
}

export interface InventorySummary {
  available: boolean;
  partial: boolean;
  truncated: boolean;
  totalSlots: number;
  occupiedSlots: number;
  emptySlots: number;
  uniqueItemTypes: number;
  totalItems: number;
  items: InventorySummaryItem[];
}

export function summarizePlayerInventory(
  snapshot: PlayerInventorySnapshot
): InventorySummary {
  if (!snapshot.available) {
    return {
      available: false,
      partial: false,
      truncated: false,
      totalSlots: 0,
      occupiedSlots: 0,
      emptySlots: 0,
      uniqueItemTypes: 0,
      totalItems: 0,
      items: []
    };
  }

  const grouped = new Map<
    string,
    InventorySummaryItem
  >();

  let totalItems = 0;

  for (const item of snapshot.items) {
    if (
      typeof item.typeId !== "string" ||
      item.typeId.trim().length === 0 ||
      !Number.isInteger(item.amount) ||
      item.amount <= 0 ||
      !Number.isInteger(item.slot) ||
      item.slot < 0
    ) {
      continue;
    }

    totalItems += item.amount;

    const existing = grouped.get(item.typeId);

    if (existing) {
      existing.totalAmount += item.amount;
      existing.stackCount++;
      existing.slots.push(item.slot);
      continue;
    }

    grouped.set(item.typeId, {
      typeId: item.typeId,
      totalAmount: item.amount,
      stackCount: 1,
      slots: [item.slot]
    });
  }

  const items = Array.from(grouped.values())
    .sort((a, b) => {
      if (b.totalAmount !== a.totalAmount) {
        return b.totalAmount - a.totalAmount;
      }

      return a.typeId.localeCompare(b.typeId);
    })
    .map((item) => ({
      ...item,
      slots: [...item.slots]
    }));

  return {
    available: true,
    partial: snapshot.partial,
    truncated: snapshot.truncated,
    totalSlots: snapshot.totalSlots,
    occupiedSlots: snapshot.occupiedSlots,
    emptySlots: snapshot.emptySlots,
    uniqueItemTypes: items.length,
    totalItems,
    items
  };
}

export function formatInventorySummary(
  snapshot: PlayerInventorySnapshot,
  maxVisibleItems = 8
): string[] {
  if (
    !Number.isInteger(maxVisibleItems) ||
    maxVisibleItems < 0 ||
    maxVisibleItems > 128
  ) {
    throw new RangeError(
      "maxVisibleItems must be an integer between 0 and 128."
    );
  }

  const summary = summarizePlayerInventory(snapshot);

  if (!summary.available) {
    return [
      "INVENTORY",
      "Status: Unavailable"
    ];
  }

  const lines = [
    "INVENTORY",
    `Occupied slots: ${summary.occupiedSlots}/${summary.totalSlots}`,
    `Empty slots: ${summary.emptySlots}`,
    `Unique item types: ${summary.uniqueItemTypes}`,
    `Total items: ${summary.totalItems}`,
    `Inventory status: ${
      summary.partial
        ? "Partially available"
        : "Available"
    }`
  ];

  if (summary.items.length === 0) {
    lines.push("Items: Empty");
    return lines;
  }

  lines.push("", "ITEM SUMMARY");

  const visibleItems = summary.items.slice(
    0,
    maxVisibleItems
  );

  for (const item of visibleItems) {
    lines.push(
      `${item.typeId} x${item.totalAmount} (${item.stackCount} stacks)`
    );
  }

  const hiddenItems =
    summary.items.length - visibleItems.length;

  if (hiddenItems > 0) {
    lines.push(
      `And ${hiddenItems} more item types.`
    );
  }

  if (summary.truncated) {
    lines.push(
      "Inventory scan reached its safety limit."
    );
  }

  return lines;
}
