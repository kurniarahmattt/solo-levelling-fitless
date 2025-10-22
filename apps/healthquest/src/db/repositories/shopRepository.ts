import { AvatarItem } from '~/game/types';
import { executeSql, executeSqlNonQuery } from '../sqlite';

const SHOP_SEED: AvatarItem[] = [
  { id: 'hat-classic', name: 'Classic Cap', slot: 'HAT', rarity: 'COMMON', priceGold: 100 },
  { id: 'hair-spiky', name: 'Spiky Hair', slot: 'HAIR', rarity: 'RARE', priceGold: 250 },
  { id: 'shirt-fitness', name: 'Fitness Tee', slot: 'SHIRT', rarity: 'COMMON', priceGold: 150 },
  { id: 'pants-runner', name: 'Runner Pants', slot: 'PANTS', rarity: 'RARE', priceGold: 220 },
  { id: 'shoes-sprinter', name: 'Sprinter Shoes', slot: 'SHOES', rarity: 'EPIC', priceGold: 400 },
  { id: 'accessory-energyband', name: 'Energy Band', slot: 'ACCESSORY', rarity: 'RARE', priceGold: 280 }
];

export const seedShopItems = async () => {
  const rows = await executeSql<{ count: number }>('SELECT COUNT(*) as count FROM shop_items');
  if (rows[0]?.count > 0) return;
  for (const item of SHOP_SEED) {
    await executeSqlNonQuery(
      'INSERT INTO shop_items (id, name, slot, rarity, priceGold) VALUES (?, ?, ?, ?, ?)',
      [item.id, item.name, item.slot, item.rarity, item.priceGold]
    );
  }
};

export const getShopItems = async (): Promise<AvatarItem[]> => {
  return executeSql<AvatarItem>('SELECT * FROM shop_items');
};

export const resetShop = async () => {
  await executeSqlNonQuery('DELETE FROM shop_items');
  await seedShopItems();
};
