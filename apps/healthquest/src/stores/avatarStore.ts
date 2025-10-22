import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { AvatarItem, AvatarSlot } from '~/game/types';
import { getInventory, addToInventory, setEquipped, clearInventory } from '~/db/repositories/inventoryRepository';
import { getShopItems, seedShopItems } from '~/db/repositories/shopRepository';
import { useUserStore } from './userStore';
import { logTransaction } from '~/db/repositories/transactionRepository';

interface AvatarState {
  inventory: AvatarItem[];
  shop: AvatarItem[];
  equipped: Partial<Record<AvatarSlot, AvatarItem>>;
  loading: boolean;
  hydrate: () => Promise<void>;
  purchaseItem: (itemId: string) => Promise<boolean>;
  equipItem: (itemId: string) => Promise<void>;
  unequipItem: (itemId: string) => Promise<void>;
  reset: () => Promise<void>;
}

export const useAvatarStore = create<AvatarState>()(
  immer((set, get) => ({
    inventory: [],
    shop: [],
    equipped: {},
    loading: false,
    hydrate: async () => {
      set((state) => {
        state.loading = true;
      });
      await seedShopItems();
      const [inventory, shop] = await Promise.all([getInventory(), getShopItems()]);
      const equipped: Partial<Record<AvatarSlot, AvatarItem>> = {};
      inventory.forEach((item) => {
        if (item.equipped) {
          equipped[item.slot] = item;
        }
      });
      set((state) => {
        state.inventory = inventory;
        state.shop = shop;
        state.equipped = equipped;
        state.loading = false;
      });
    },
    purchaseItem: async (itemId: string) => {
      const shopItem = get().shop.find((item) => item.id === itemId);
      if (!shopItem) return false;
      const user = useUserStore.getState().stats;
      if (user.gold < shopItem.priceGold) return false;
      await useUserStore.getState().addGold(-shopItem.priceGold);
      const ownedItem: AvatarItem = { ...shopItem, equipped: false };
      await addToInventory(ownedItem);
      set((state) => {
        state.inventory.push(ownedItem);
      });
      await logTransaction('SHOP_PURCHASE', -shopItem.priceGold, { itemId });
      return true;
    },
    equipItem: async (itemId: string) => {
      const item = get().inventory.find((i) => i.id === itemId);
      if (!item) return;
      const slot = item.slot;
      const currentlyEquipped = get().equipped[slot];
      if (currentlyEquipped && currentlyEquipped.id === item.id) return;
      if (currentlyEquipped) {
        await setEquipped(currentlyEquipped.id, false);
      }
      await setEquipped(item.id, true);
      set((state) => {
        state.inventory = state.inventory.map((inv) =>
          inv.id === item.id ? { ...inv, equipped: true } : { ...inv, equipped: inv.id === currentlyEquipped?.id ? false : inv.equipped }
        );
        state.equipped[slot] = { ...item, equipped: true };
      });
    },
    unequipItem: async (itemId: string) => {
      const item = get().inventory.find((i) => i.id === itemId);
      if (!item) return;
      await setEquipped(item.id, false);
      set((state) => {
        state.inventory = state.inventory.map((inv) =>
          inv.id === item.id ? { ...inv, equipped: false } : inv
        );
        if (state.equipped[item.slot]?.id === item.id) {
          delete state.equipped[item.slot];
        }
      });
    },
    reset: async () => {
      await clearInventory();
      set((state) => {
        state.inventory = [];
        state.equipped = {};
      });
      await get().hydrate();
    }
  }))
);
