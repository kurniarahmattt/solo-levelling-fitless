import { AvatarItem } from '~/game/types';
import { executeSql, executeSqlNonQuery } from '../sqlite';

export const getInventory = async (): Promise<AvatarItem[]> => {
  const rows = await executeSql<AvatarItem & { equipped: number }>('SELECT * FROM inventory');
  return rows.map((row) => ({ ...row, equipped: row.equipped === 1 }));
};

export const addToInventory = async (item: AvatarItem): Promise<void> => {
  await executeSqlNonQuery(
    'INSERT OR REPLACE INTO inventory (id, name, slot, rarity, priceGold, equipped) VALUES (?, ?, ?, ?, ?, ?)',
    [item.id, item.name, item.slot, item.rarity, item.priceGold, item.equipped ? 1 : 0]
  );
};

export const setEquipped = async (itemId: string, equipped: boolean): Promise<void> => {
  await executeSqlNonQuery('UPDATE inventory SET equipped = ? WHERE id = ?', [equipped ? 1 : 0, itemId]);
};

export const clearInventory = async () => {
  await executeSqlNonQuery('DELETE FROM inventory');
};
