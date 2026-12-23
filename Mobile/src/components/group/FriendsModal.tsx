import { Check, Search, UserMinus, UserPlus, Users, X } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useFriendStore } from "@/stores/useFriendStore";
import { sheetStyles as sheet } from "@/styles/sheet.styles";
import { colors, radius, type } from "@/theme/tokens";

type FriendTab = "friends" | "requests" | "search";

export function FriendsModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const friends = useFriendStore((s) => s.friends);
  const incomingRequests = useFriendStore((s) => s.incomingRequests);
  const outgoingRequests = useFriendStore((s) => s.outgoingRequests);
  const searchResults = useFriendStore((s) => s.searchResults);
  const loading = useFriendStore((s) => s.loading);
  const searching = useFriendStore((s) => s.searching);
  const submitting = useFriendStore((s) => s.submitting);
  const searchUsers = useFriendStore((s) => s.searchUsers);
  const sendRequest = useFriendStore((s) => s.sendRequest);
  const acceptRequest = useFriendStore((s) => s.acceptRequest);
  const rejectRequest = useFriendStore((s) => s.rejectRequest);
  const cancelSentRequest = useFriendStore((s) => s.cancelSentRequest);
  const unfriend = useFriendStore((s) => s.unfriend);

  const [tab, setTab] = useState<FriendTab>("friends");
  const [keyword, setKeyword] = useState("");

  const handleSearch = () => {
    void searchUsers(keyword);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheet.modalRoot}>
        <Pressable style={sheet.modalBackdrop} onPress={onClose} />
        <View style={[sheet.sheet, { maxHeight: "86%" }]}>
          <View style={[sheet.sheetHeader, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Users size={20} color={colors.primary} />
              <Text style={sheet.sheetTitle}>Bạn bè</Text>
            </View>
            <Pressable hitSlop={8} onPress={onClose}>
              <X size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={local.tabRow}>
            <Pressable
              onPress={() => setTab("friends")}
              style={[local.tabBtn, tab === "friends" && local.tabBtnActive]}
            >
              <Text style={[local.tabText, tab === "friends" && local.tabTextActive]}>
                Bạn bè ({friends.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("requests")}
              style={[local.tabBtn, tab === "requests" && local.tabBtnActive]}
            >
              <Text style={[local.tabText, tab === "requests" && local.tabTextActive]}>
                Lời mời ({incomingRequests.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("search")}
              style={[local.tabBtn, tab === "search" && local.tabBtnActive]}
            >
              <Text style={[local.tabText, tab === "search" && local.tabTextActive]}>
                Tìm bạn
              </Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {tab === "friends" && (
              <View style={local.list}>
                {loading && friends.length === 0 ? (
                  <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
                ) : friends.length === 0 ? (
                  <Text style={local.emptyText}>
                    Chưa có bạn bè nào. Chuyển sang mục &quot;Tìm bạn&quot; để kết nối nhé!
                  </Text>
                ) : (
                  friends.map((f) => (
                    <View key={f.userId} style={local.rowCard}>
                      <View style={local.avatar}>
                        <Text style={local.avatarText}>
                          {(f.displayName || f.username || "?").slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={local.name}>{f.displayName}</Text>
                        <Text style={local.sub}>@{f.username}</Text>
                      </View>
                      <Pressable
                        disabled={submitting}
                        onPress={() => void unfriend(f.userId)}
                        style={local.iconBtnDanger}
                      >
                        <UserMinus size={16} color={colors.error} />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === "requests" && (
              <View style={local.list}>
                <Text style={local.sectionLabel}>Lời mời nhận được ({incomingRequests.length})</Text>
                {incomingRequests.length === 0 ? (
                  <Text style={local.emptyText}>Không có lời mời kết bạn nào.</Text>
                ) : (
                  incomingRequests.map((req) => (
                    <View key={req.id} style={local.rowCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={local.name}>{req.displayName}</Text>
                        <Text style={local.sub}>@{req.username}</Text>
                      </View>
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Pressable
                          disabled={submitting}
                          onPress={() => void acceptRequest(req.id)}
                          style={local.btnApprove}
                        >
                          <Check size={16} color={colors.onPrimary} />
                        </Pressable>
                        <Pressable
                          disabled={submitting}
                          onPress={() => void rejectRequest(req.id)}
                          style={local.iconBtnDanger}
                        >
                          <X size={16} color={colors.error} />
                        </Pressable>
                      </View>
                    </View>
                  ))
                )}

                <Text style={[local.sectionLabel, { marginTop: 12 }]}>
                  Đã gửi ({outgoingRequests.length})
                </Text>
                {outgoingRequests.length === 0 ? (
                  <Text style={local.emptyText}>Chưa gửi lời mời nào.</Text>
                ) : (
                  outgoingRequests.map((req) => (
                    <View key={req.id} style={local.rowCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={local.name}>{req.displayName}</Text>
                        <Text style={local.sub}>@{req.username} · Đang chờ</Text>
                      </View>
                      <Pressable
                        disabled={submitting}
                        onPress={() => void cancelSentRequest(req.id)}
                        style={local.btnSecondarySmall}
                      >
                        <Text style={local.btnSecondaryText}>Hủy</Text>
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === "search" && (
              <View style={local.list}>
                <View style={local.searchBar}>
                  <TextInput
                    style={[sheet.input, { flex: 1 }]}
                    placeholder="Nhập tên hoặc username..."
                    placeholderTextColor={colors.outline}
                    value={keyword}
                    onChangeText={setKeyword}
                    onSubmitEditing={handleSearch}
                    returnKeyType="search"
                    autoCapitalize="none"
                  />
                  <Pressable onPress={handleSearch} style={local.searchBtn}>
                    <Search size={18} color={colors.onPrimary} />
                  </Pressable>
                </View>

                {searching ? (
                  <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
                ) : searchResults.length === 0 ? (
                  <Text style={local.emptyText}>
                    Nhập tên hoặc username rồi bấm tìm kiếm.
                  </Text>
                ) : (
                  searchResults.map((u) => (
                    <View key={u.id} style={local.rowCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={local.name}>{u.displayName}</Text>
                        <Text style={local.sub}>@{u.username}</Text>
                      </View>
                      {u.relationStatus === "FRIENDS" ? (
                        <Text style={local.badgeFriend}>Bạn bè</Text>
                      ) : u.relationStatus === "PENDING_SENT" ? (
                        <Text style={local.badgePending}>Đã gửi</Text>
                      ) : u.relationStatus === "PENDING_RECEIVED" ? (
                        <Text style={local.badgePending}>Chờ bạn duyệt</Text>
                      ) : (
                        <Pressable
                          disabled={submitting}
                          onPress={() => void sendRequest(u.id)}
                          style={local.btnAdd}
                        >
                          <UserPlus size={14} color={colors.onPrimary} />
                          <Text style={local.btnAddText}>Kết bạn</Text>
                        </Pressable>
                      )}
                    </View>
                  ))
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const local = StyleSheet.create({
  tabRow: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.sm,
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
  },
  tabText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: colors.primary,
  },
  list: {
    gap: 8,
    paddingVertical: 6,
  },
  sectionLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  emptyText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingVertical: 14,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: radius.DEFAULT,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },
  name: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  sub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  searchBar: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  searchBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  btnApprove: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnDanger: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  btnSecondarySmall: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  btnSecondaryText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  btnAdd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  btnAddText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  badgeFriend: {
    ...type.labelSm,
    color: colors.success,
  },
  badgePending: {
    ...type.labelSm,
    color: colors.warning,
  },
});
