import { Send } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Card } from "@/components/ui/card";
import { useAuthStore } from "@/stores/useAuthStore";
import { useGroupStore } from "@/stores/useGroupStore";
import { colors, radius, type } from "@/theme/tokens";

export function GroupChatSection({ groupId }: { groupId: string }) {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const messages = useGroupStore((s) => s.messages);
  const sendingMessage = useGroupStore((s) => s.sendingMessage);
  const hasMoreMessages = useGroupStore((s) => s.hasMoreMessages);
  const loadingMoreMessages = useGroupStore((s) => s.loadingMoreMessages);
  const sendMessage = useGroupStore((s) => s.sendMessage);
  const loadMoreMessages = useGroupStore((s) => s.loadMoreMessages);

  const [text, setText] = useState("");

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || sendingMessage) return;
    setText("");
    const ok = await sendMessage(groupId, trimmed);
    if (!ok) setText(trimmed);
  };

  return (
    <Card style={local.card}>
      <View style={local.headerRow}>
        <Text style={local.title}>Trò chuyện nhóm</Text>
        {hasMoreMessages && (
          <Pressable
            disabled={loadingMoreMessages}
            onPress={() => void loadMoreMessages(groupId)}
          >
            <Text style={local.loadMore}>
              {loadingMoreMessages ? "Đang tải..." : "Tải tin nhắn cũ"}
            </Text>
          </Pressable>
        )}
      </View>

      {messages.length === 0 ? (
        <Text style={local.empty}>Chưa có tin nhắn nào. Hãy bắt đầu trò chuyện!</Text>
      ) : (
        <View style={local.msgList}>
          {messages.map((m) => {
            if (m.systemMessage) {
              return (
                <View key={m.id} style={local.systemMsg}>
                  <Text style={local.systemMsgText}>{m.content}</Text>
                </View>
              );
            }
            const isMine = m.senderUserId === currentUserId;
            return (
              <View
                key={m.id}
                style={[local.bubbleWrap, isMine ? local.bubbleRight : local.bubbleLeft]}
              >
                {!isMine && (
                  <Text style={local.sender}>{m.senderDisplayName}</Text>
                )}
                <View
                  style={[
                    local.bubble,
                    isMine ? local.bubbleMine : local.bubbleOther,
                  ]}
                >
                  <Text style={isMine ? local.bubbleTextMine : local.bubbleTextOther}>
                    {m.content}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={local.inputRow}>
        <TextInput
          style={local.input}
          placeholder="Nhập tin nhắn..."
          placeholderTextColor={colors.outline}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => void handleSend()}
          returnKeyType="send"
        />
        <Pressable
          disabled={sendingMessage || !text.trim()}
          onPress={() => void handleSend()}
          style={[
            local.sendBtn,
            (!text.trim() || sendingMessage) && { opacity: 0.5 },
          ]}
        >
          {sendingMessage ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Send size={16} color={colors.onPrimary} />
          )}
        </Pressable>
      </View>
    </Card>
  );
}

const local = StyleSheet.create({
  card: {
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  loadMore: {
    ...type.labelSm,
    color: colors.primary,
  },
  empty: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingVertical: 16,
  },
  msgList: {
    gap: 8,
  },
  systemMsg: {
    alignSelf: "center",
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  systemMsgText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
  bubbleWrap: {
    maxWidth: "82%",
    gap: 2,
  },
  bubbleLeft: {
    alignSelf: "flex-start",
  },
  bubbleRight: {
    alignSelf: "flex-end",
  },
  sender: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
    marginLeft: 4,
  },
  bubble: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.DEFAULT,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
  },
  bubbleOther: {
    backgroundColor: colors.background,
  },
  bubbleTextMine: {
    ...type.bodyMd,
    color: colors.onPrimary,
  },
  bubbleTextOther: {
    ...type.bodyMd,
    color: colors.onSurface,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  input: {
    flex: 1,
    minHeight: 42,
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    paddingHorizontal: 12,
    ...type.bodyMd,
    color: colors.onSurface,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
