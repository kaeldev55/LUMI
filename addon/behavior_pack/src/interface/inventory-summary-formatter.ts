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
  scannedSlots: number;
  occupiedSlots: number;
  emptySlots: number;
  failedSlots: number;
  uniqueItemTypes: number;
  totalItems: number;
  items: InventorySummaryItem[];
}

const MAX_ITEM_TYPE_ID_LENGTH = 128;
const MAX_VISIBLE_ITEMS_LIMIT = 128;

function isSafeNonNegativeInteger(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function unavailableSummary(): InventorySummary {
  return {
    available: false,
    partial: false,
    truncated: false,
    totalSlots: 0,
    scannedSlots: 0,
    occupiedSlots: 0,
    emptySlots: 0,
    failedSlots: 0,
    uniqueItemTypes: 0,
    totalItems: 0,
    items: []
  };
}

export function summarizePlayerInventory(
  snapshot: PlayerInventorySnapshot
): InventorySummary {
  if (
    typeof snapshot !== "object" ||
    snapshot === null ||
    snapshot.available !== true
  ) {
    return unavailableSummary();
  }

  const totalSlots = isSafeNonNegativeInteger(
    snapshot.totalSlots
  ) ? snapshot.totalSlots : 0;

  const scannedSlots = isSafeNonNegativeInteger(
    snapshot.scannedSlots
  ) ? snapshot.scannedSlots : 0;

  const occupiedSlots = isSafeNonNegativeInteger(
    snapshot.occupiedSlots
  ) ? snapshot.occupiedSlots : 0;

  const emptySlots = isSafeNonNegativeInteger(
    snapshot.emptySlots
  ) ? snapshot.emptySlots : 0;

  const failedSlots = isSafeNonNegativeInteger(
    snapshot.failedSlots
  ) ? snapshot.failedSlots : 0;

  const accountingTotal =
    occupiedSlots + emptySlots + failedSlots;

  const accountingSafe =
    Number.isSafeInteger(accountingTotal);

  const countersValid =
    isSafeNonNegativeInteger(snapshot.totalSlots) &&
    isSafeNonNegativeInteger(snapshot.scannedSlots) &&
    isSafeNonNegativeInteger(snapshot.occupiedSlots) &&
    isSafeNonNegativeInteger(snapshot.emptySlots) &&
    isSafeNonNegativeInteger(snapshot.failedSlots) &&
    accountingSafe &&
    scannedSlots <= totalSlots &&
    scannedSlots === accountingTotal;

  const expectedTruncated =
    countersValid && totalSlots > scannedSlots;

  const truncationValid =
    typeof snapshot.truncated === "boolean" &&
    snapshot.truncated === expectedTruncated;

  const metadataInvalid =
    !countersValid ||
    !truncationValid ||
    typeof snapshot.partial !== "boolean" ||
    !Array.isArray(snapshot.items);

  const sourceItems = Array.isArray(snapshot.items)
    ? snapshot.items
    : [];

  const grouped = new Map<string, InventorySummaryItem>();
  const seenSlots = new Set<number>();

  let totalItems = 0;
  let validItemCount = 0;

  let partial =
    metadataInvalid ||
    snapshot.partial === true ||
    failedSlots > 0 ||
    expectedTruncated;

  for (const item of sourceItems) {
    if (
      typeof item !== "object" ||
      item === null
    ) {
      partial = true;
      continue;
    }

    if (
      typeof item.typeId !== "string" ||
      item.typeId.trim().length === 0 ||
      item.typeId.length > MAX_ITEM_TYPE_ID_LENGTH ||
      !isSafeNonNegativeInteger(item.amount) ||
      item.amount === 0 ||
      !isSafeNonNegativeInteger(item.slot) ||
      item.slot >= scannedSlots
    ) {
      partial = true;
      continue;
    }

    if (seenSlots.has(item.slot)) {
      partial = true;
      continue;
    }

    seenSlots.add(item.slot);

    const nextTotalItems = totalItems + item.amount;

    if (!Number.isSafeInteger(nextTotalItems)) {
      partial = true;
      continue;
    }

    const existing = grouped.get(item.typeId);

    if (existing) {
      const nextAmount =
        existing.totalAmount + item.amount;

      const nextStackCount =
        existing.stackCount + 1;

      if (
        !Number.isSafeInteger(nextAmount) ||
        !Number.isSafeInteger(nextStackCount)
      ) {
        partial = true;
        continue;
      }

      existing.totalAmount = nextAmount;
      existing.stackCount = nextStackCount;
      existing.slots.push(item.slot);
    } else {
      grouped.set(item.typeId, {
        typeId: item.typeId,
        totalAmount: item.amount,
        stackCount: 1,
        slots: [item.slot]
      });
    }

    totalItems = nextTotalItems;
    validItemCount++;
  }

  if (validItemCount !== occupiedSlots) {
    partial = true;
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
    partial,
    truncated: expectedTruncated,
    totalSlots,
    scannedSlots,
    occupiedSlots,
    emptySlots,
    failedSlots,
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
    !Number.isSafeInteger(maxVisibleItems) ||
    maxVisibleItems < 0 ||
    maxVisibleItems > MAX_VISIBLE_ITEMS_LIMIT
  ) {
    throw new RangeError(
      "maxVisibleItems must be a safe integer between 0 and 128."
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
    `Failed slots: ${summary.failedSlots}`,
    `Scanned slots: ${summary.scannedSlots}/${summary.totalSlots}`,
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

    if (summary.truncated) {
      lines.push(
        "Inventory scan reached its safety limit."
      );
    }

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
