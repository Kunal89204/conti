
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useLocalSearchParams } from 'expo-router';
import query, { getApiErrorMessage } from '@/lib/query/query';
import { TabPage, tabColors } from '../../components/TabPage';
import { tapHaptic } from '../../utils/haptics';

export default function Groups() {
  const { deleted } = useLocalSearchParams<{ deleted?: string }>();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['allGroups'],
    queryFn: query.allGroups,
  });

  const groups = data?.Allgroups ?? [];

  return (
    <TabPage title="Groups">
      {deleted === '1' && <Text accessibilityRole="alert" style={{ color: tabColors.accent }}>Group deleted.</Text>}
      <Text style={styles.subtitle}>Split expenses and keep track of who owes what.</Text>
      <View style={styles.actions}>
        <Link href="/groups/create" asChild onPress={tapHaptic}>
          <Pressable style={styles.primaryAction}>
            <Ionicons name="add" size={21} color="#142017" />
            <Text style={styles.primaryText}>Create group</Text>
          </Pressable>
        </Link>

        <Link href="/groups/join" asChild onPress={tapHaptic}>
          <Pressable style={styles.secondaryAction}>
            <Ionicons name="enter-outline" size={20} color={tabColors.text} />
            <Text style={styles.secondaryText}>Join</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Your groups</Text>
          {data && (
            <Text style={styles.sectionMeta}>{groups.length} {groups.length === 1 ? 'group' : 'groups'}</Text>
          )}
        </View>

        {isPending ? (
          <View style={styles.state}>
            <ActivityIndicator color={tabColors.accent} size="large" />
            <Text style={styles.stateText}>Loading your groups...</Text>
          </View>
        ) : error && !data ? (
          <View style={styles.state}>
            <Ionicons name="cloud-offline-outline" size={30} color={tabColors.muted} />
            <Text style={styles.stateTitle}>Could not load groups</Text>
            <Text style={styles.stateText}>
              {getApiErrorMessage(error, 'Something went wrong.')}
            </Text>
            <Pressable onPress={() => void refetch()} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : groups.length ? (
          <View style={styles.list}>
            {groups.map((group, index) => {
              const isAdmin = group.role === 'admin';

              return (
                <Link
                  key={group.id}
                  href={{ pathname: '/groups/[groupid]', params: { groupid: group.id } }}
                  asChild
                  onPress={tapHaptic}
                >
                  <Pressable style={styles.groupCard}>
                    <View style={[styles.groupIcon, index % 3 === 1 && styles.iconAlt]}>
                      <Ionicons name="people-outline" size={23} color={tabColors.accent} />
                    </View>

                    <View style={styles.groupInfo}>
                      <Text numberOfLines={1} style={styles.groupName}>
                        {group.name}
                      </Text>
                      <Text numberOfLines={1} style={styles.groupDescription}>
                        {group.description?.trim() || 'No description'}
                      </Text>
                      <View style={styles.metaRow}>
                        <View style={[styles.roleDot, isAdmin && styles.adminDot]} />
                        <Text style={styles.roleText}>
                          {isAdmin ? 'Admin' : 'Member'}
                        </Text>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={19} color="#82968B" />
                  </Pressable>
                </Link>
              );
            })}
          </View>
        ) : (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="people-outline" size={32} color={tabColors.accent} />
            </View>
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptyDescription}>
              Create a group for your next trip, flat, or dinner. Your shared expenses will appear here.
            </Text>
            <Link href="/groups/create" asChild onPress={tapHaptic}>
              <Pressable style={styles.emptyButton}>
                <Text style={styles.emptyButtonText}>Create your first group</Text>
                <Ionicons name="arrow-forward" size={17} color="#142017" />
              </Pressable>
            </Link>
          </View>
        )}
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    color: tabColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryAction: {
    flex: 1,
    minHeight: 52,
    paddingVertical: 12,
    borderRadius: 15,
    backgroundColor: tabColors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    color: '#142017',
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryAction: {
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 15,
    backgroundColor: '#203329',
    borderWidth: 1,
    borderColor: '#365247',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryText: {
    color: tabColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginTop: 16,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: tabColors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionMeta: {
    color: tabColors.muted,
    fontSize: 12,
  },
  list: {
    gap: 10,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#192720',
    borderRadius: 17,
    padding: 14,
    borderWidth: 1,
    borderColor: '#293D32',
  },
  groupIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#294334',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAlt: {
    backgroundColor: '#303D32',
  },
  groupInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  groupName: {
    color: tabColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  groupDescription: {
    color: tabColors.muted,
    fontSize: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#91A59A',
  },
  adminDot: {
    backgroundColor: tabColors.accent,
  },
  roleText: {
    color: '#91A59A',
    fontSize: 11,
    fontWeight: '600',
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 34,
    borderRadius: 22,
    backgroundColor: '#192720',
    borderWidth: 1,
    borderColor: '#293D32',
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: '#294334',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: tabColors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  emptyDescription: {
    color: tabColors.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 280,
  },
  emptyButton: {
    backgroundColor: tabColors.accent,
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  emptyButtonText: {
    color: '#142017',
    fontWeight: '800',
    fontSize: 13,
  },
  state: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
    backgroundColor: '#192720',
    borderRadius: 18,
  },
  stateTitle: {
    color: tabColors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  stateText: {
    color: tabColors.muted,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
  },
  retry: {
    padding: 10,
  },
  retryText: {
    color: tabColors.accent,
    fontWeight: '700',
  },
});
