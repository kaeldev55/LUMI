
export interface PlayerInventoryItem {
  slot: number;
  typeId: string;
  amount: number;
}

export interface PlayerInventorySnapshot {
  available: boolean;
  partial: boolean;
  truncated: boolean;
  totalSlots: number;
  scannedSlots: number;
  occupiedSlots: number;
  emptySlots: number;
  failedSlots: number;
  items: PlayerInventoryItem[];
}

interface ComponentReader {
  getComponent?: (id: string) => unknown;
}

interface InventoryComponent {
  container?: unknown;
}

interface InventoryContainer {
  size?: unknown;
  getItem?: (slot: number) => unknown;
}

interface ItemStackReader {
  typeId?: unknown;
  amount?: unknown;
}

export const DEFAULT_MAX_INVENTORY_SLOTS = 128;

function unavailableSnapshot(): PlayerInventorySnapshot {
  return {
    available: false,
    partial: false,
    truncated: false,
    totalSlots: 0,
    scannedSlots: 0,
    occupiedSlots: 0,
    emptySlots: 0,
    failedSlots: 0,
    items: []
  };
}

export function readPlayerInventory(
  player: unknown,
  maxSlots = DEFAULT_MAX_INVENTORY_SLOTS
): PlayerInventorySnapshot {
  if (
    !Number.isSafeInteger(maxSlots) ||
    maxSlots <= 0 ||
    maxSlots > 512
  ) {
    throw new RangeError(
      "maxSlots must be a safe integer between 1 and 512."
    );
  }

  if (
    typeof player !== "object" ||
    player === null
  ) {
    return unavailableSnapshot();
  }

  const candidate = player as ComponentReader;

  if (typeof candidate.getComponent !== "function") {
    return unavailableSnapshot();
  }

  try {
    const component = candidate.getComponent(
      "minecraft:inventory"
    );

    if (
      typeof component !== "object" ||
      component === null
    ) {
      return unavailableSnapshot();
    }

    const inventoryComponent =
      component as InventoryComponent;

    const container = inventoryComponent.container;

    if (
      typeof container !== "object" ||
      container === null
    ) {
      return unavailableSnapshot();
    }

    const inventory = container as InventoryContainer;
    const size = inventory.size;

    if (
      typeof size !== "number" ||
      !Number.isSafeInteger(size) ||
      size < 0 ||
      typeof inventory.getItem !== "function"
    ) {
      return unavailableSnapshot();
    }

    const scanLimit = Math.min(size, maxSlots);
    const items: PlayerInventoryItem[] = [];

    let scannedSlots = 0;
    let occupiedSlots = 0;
    let emptySlots = 0;
    let failedSlots = 0;

    for (let slot = 0; slot < scanLimit; slot++) {
      scannedSlots++;

      try {
        const item = inventory.getItem(slot);

        if (item === undefined || item === null) {
          emptySlots++;
          continue;
        }

        if (typeof item !== "object") {
          failedSlots++;
          continue;
        }

        const stack = item as ItemStackReader;

        if (
          typeof stack.typeId !== "string" ||
          stack.typeId.trim().length === 0 ||
          stack.typeId.length > 128 ||
          typeof stack.amount !== "number" ||
          !Number.isSafeInteger(stack.amount) ||
          stack.amount <= 0
        ) {
          failedSlots++;
          continue;
        }

        occupiedSlots++;

        items.push({
          slot,
          typeId: stack.typeId,
          amount: stack.amount
        });
      } catch {
        failedSlots++;
      }
    }

    const truncated = size > scanLimit;

    return {
      available: true,
      partial: failedSlots > 0 || truncated,
      truncated,
      totalSlots: size,
      scannedSlots,
      occupiedSlots,
      emptySlots,
      failedSlots,
      items
    };
  } catch {
    return unavailableSnapshot();
  }
}
