
export interface PlayerInventoryItemReference {
  slot: number;
  typeId: string;
  amount: number;
  nameTag: string | null;
}

export interface PlayerInventoryReference {
  id: string;
  name: string;
  inventorySize: number;
  items: readonly PlayerInventoryItemReference[];
}

export interface PlayerInventoryItem {
  slot: number;
  typeId: string;
  amount: number;
  nameTag: string | null;
}

export interface PlayerInventoryEntry {
  id: string;
  name: string;
  inventorySize: number;
  itemCount: number;
  items: PlayerInventoryItem[];
}

export interface PlayerInventorySnapshot {
  capturedAt: number;
  playerCount: number;
  players: PlayerInventoryEntry[];
}

export type PlayerInventoryResult =
  | {
      success: true;
      snapshot: PlayerInventorySnapshot;
    }
  | {
      success: false;
      error:
        | "player-source-failed"
        | "invalid-player-inventory";
    };

export type PlayerInventorySource =
  () => readonly PlayerInventoryReference[];

export type PlayerInventoryClock = () => number;

function isValidItem(
  item: PlayerInventoryItemReference,
  inventorySize: number
): boolean {
  if (
    !Number.isInteger(item.slot) ||
    item.slot < 0 ||
    item.slot >= inventorySize ||
    typeof item.typeId !== "string" ||
    typeof item.amount !== "number" ||
    !Number.isInteger(item.amount) ||
    item.amount <= 0 ||
    item.amount > 255
  ) {
    return false;
  }

  const typeId = item.typeId.trim();

  if (typeId.length === 0 || typeId.length > 128) {
    return false;
  }

  if (
    item.nameTag !== null &&
    (
      typeof item.nameTag !== "string" ||
      item.nameTag.length > 256
    )
  ) {
    return false;
  }

  return true;
}

export class PlayerInventoryService {
  constructor(
    private readonly source: PlayerInventorySource,
    private readonly clock: PlayerInventoryClock = () => Date.now()
  ) {}

  read(): PlayerInventoryResult {
    let references: readonly PlayerInventoryReference[];

    try {
      references = this.source();
    } catch {
      return {
        success: false,
        error: "player-source-failed"
      };
    }

    if (!Array.isArray(references)) {
      return {
        success: false,
        error: "invalid-player-inventory"
      };
    }

    const players: PlayerInventoryEntry[] = [];
    const seenPlayerIds = new Set<string>();

    for (const reference of references) {
      if (
        !reference ||
        typeof reference.id !== "string" ||
        typeof reference.name !== "string" ||
        !Number.isInteger(reference.inventorySize) ||
        !Array.isArray(reference.items)
      ) {
        return {
          success: false,
          error: "invalid-player-inventory"
        };
      }

      const id = reference.id.trim();
      const name = reference.name.trim();
      const inventorySize = reference.inventorySize;

      if (
        id.length === 0 ||
        id.length > 128 ||
        name.length === 0 ||
        name.length > 64 ||
        inventorySize < 1 ||
        inventorySize > 256
      ) {
        return {
          success: false,
          error: "invalid-player-inventory"
        };
      }

      if (seenPlayerIds.has(id)) {
        continue;
      }

      const items: PlayerInventoryItem[] = [];
      const seenSlots = new Set<number>();

      for (const item of reference.items) {
        if (
          !item ||
          !isValidItem(item, inventorySize) ||
          seenSlots.has(item.slot)
        ) {
          return {
            success: false,
            error: "invalid-player-inventory"
          };
        }

        seenSlots.add(item.slot);

        items.push({
          slot: item.slot,
          typeId: item.typeId.trim(),
          amount: item.amount,
          nameTag:
            item.nameTag === null
              ? null
              : item.nameTag.trim()
        });
      }

      seenPlayerIds.add(id);

      players.push({
        id,
        name,
        inventorySize,
        itemCount: items.length,
        items
      });
    }

    let capturedAt: number;

    try {
      capturedAt = this.clock();
    } catch {
      return {
        success: false,
        error: "invalid-player-inventory"
      };
    }

    if (!Number.isFinite(capturedAt) || capturedAt < 0) {
      return {
        success: false,
        error: "invalid-player-inventory"
      };
    }

    return {
      success: true,
      snapshot: {
        capturedAt,
        playerCount: players.length,
        players
      }
    };
  }
          }
