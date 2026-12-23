export type FriendshipRelationStatus =
  | "NONE"
  | "PENDING_SENT"
  | "PENDING_RECEIVED"
  | "FRIENDS";

export interface UserSearchResult {
  id: string;
  username: string;
  displayName: string;
  relationStatus: FriendshipRelationStatus;
  avatarUrl?: string | null;
  friendshipId?: string | null;
}

export interface FriendRequestItem {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
}

export interface FriendSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}
