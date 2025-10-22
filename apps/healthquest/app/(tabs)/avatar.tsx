import { useCallback } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography, radii, shadows } from '~/theme';
import { useAvatarStore } from '~/stores/avatarStore';
import { useUserStore } from '~/stores/userStore';
import { AvatarItem } from '~/game/types';

const InventoryItem = ({ item }: { item: AvatarItem }) => {
  const equipItem = useAvatarStore((state) => state.equipItem);
  const unequipItem = useAvatarStore((state) => state.unequipItem);
  const handlePress = useCallback(() => {
    if (item.equipped) {
      unequipItem(item.id).catch((error) => console.warn('Unequip error', error));
    } else {
      equipItem(item.id).catch((error) => console.warn('Equip error', error));
    }
  }, [item, equipItem, unequipItem]);

  return (
    <View style={styles.itemCard}>
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemMeta}>{item.slot}</Text>
      <Text style={styles.itemMeta}>{item.rarity}</Text>
      <Pressable style={[styles.actionButton, item.equipped && styles.secondaryButton]} onPress={handlePress}>
        <Text style={styles.actionButtonText}>{item.equipped ? 'Unequip' : 'Equip'}</Text>
      </Pressable>
    </View>
  );
};

const ShopItem = ({ item, canAfford }: { item: AvatarItem; canAfford: boolean }) => {
  const purchaseItem = useAvatarStore((state) => state.purchaseItem);
  const gold = useUserStore((state) => state.stats.gold);
  const handlePurchase = useCallback(() => {
    if (!canAfford) {
      Alert.alert('Not enough gold', 'Complete quests to earn more gold.');
      return;
    }
    purchaseItem(item.id)
      .then((success) => {
        if (success) {
          Alert.alert('Purchased', `${item.name} added to your inventory.`);
        }
      })
      .catch((error) => console.warn('Purchase error', error));
  }, [canAfford, item, purchaseItem]);
  return (
    <View style={styles.itemCard}>
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemMeta}>{item.slot}</Text>
      <Text style={styles.itemMeta}>{item.rarity}</Text>
      <Text style={styles.itemMeta}>Price {item.priceGold} gold</Text>
      <Pressable
        style={[styles.actionButton, !canAfford && styles.disabledButton]}
        onPress={handlePurchase}
        disabled={!canAfford}
      >
        <Text style={styles.actionButtonText}>{canAfford ? 'Buy' : `Need ${item.priceGold - gold} more`}</Text>
      </Pressable>
    </View>
  );
};

export default function AvatarScreen() {
  const inventory = useAvatarStore((state) => state.inventory);
  const shop = useAvatarStore((state) => state.shop);
  const equipped = useAvatarStore((state) => state.equipped);
  const gold = useUserStore((state) => state.stats.gold);

  return (
    <View style={styles.container}>
      <View style={styles.avatarPreview}>
        <Text style={styles.previewTitle}>Avatar</Text>
        <Text style={styles.previewSubtitle}>Equipped gear</Text>
        {Object.entries(equipped).length === 0 ? (
          <Text style={styles.previewEmpty}>No items equipped yet.</Text>
        ) : (
          Object.entries(equipped).map(([slot, item]) => (
            <Text key={slot} style={styles.previewItem}>{`${slot}: ${item?.name}`}</Text>
          ))
        )}
        <Text style={styles.previewGold}>Gold: {gold}</Text>
      </View>
      <Text style={styles.sectionTitle}>Inventory</Text>
      <FlatList
        data={inventory}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.emptyText}>Earn rewards to unlock cosmetics.</Text>}
        renderItem={({ item }) => <InventoryItem item={item} />}
      />
      <Text style={styles.sectionTitle}>Shop</Text>
      <FlatList
        data={shop}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <ShopItem item={item} canAfford={gold >= item.priceGold} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: spacing.lg
  },
  avatarPreview: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    ...shadows.card
  },
  previewTitle: {
    fontSize: typography.heading,
    color: colors.text,
    fontWeight: '600'
  },
  previewSubtitle: {
    fontSize: typography.body,
    color: colors.muted,
    marginTop: spacing.xs
  },
  previewEmpty: {
    color: colors.muted,
    marginTop: spacing.sm
  },
  previewItem: {
    color: colors.text,
    marginTop: spacing.xs
  },
  previewGold: {
    marginTop: spacing.sm,
    color: colors.accent,
    fontWeight: '600'
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.heading,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md
  },
  itemCard: {
    width: 180,
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radii.md,
    marginRight: spacing.md,
    ...shadows.card
  },
  itemName: {
    color: colors.text,
    fontWeight: '600',
    fontSize: typography.body
  },
  itemMeta: {
    color: colors.muted,
    marginTop: spacing.xs
  },
  actionButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.md
  },
  secondaryButton: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.accent
  },
  disabledButton: {
    opacity: 0.5
  },
  actionButtonText: {
    color: colors.background,
    textAlign: 'center',
    fontWeight: '600'
  },
  emptyText: {
    color: colors.muted,
    marginLeft: spacing.lg
  }
});
