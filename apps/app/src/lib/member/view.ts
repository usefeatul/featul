import type { Invite, Member, Role } from "@/types/team";
import type { MemberStats } from "@/lib/team";

/** The table's groups, in the order they read. The owner sits with the admins. */
export const MEMBER_GROUPS = ["admin", "member", "viewer", "invited"] as const;

export type MemberGroup = (typeof MEMBER_GROUPS)[number];

export const MEMBER_GROUP_LABELS: Record<MemberGroup, string> = {
  admin: "Admins",
  member: "Members",
  viewer: "Viewers",
  invited: "Invited",
};

export const ROLE_LABELS: Record<Role, string> = { admin: "Admin", member: "Member", viewer: "Viewer" };

export const ROLES: Role[] = ["admin", "member", "viewer"];

export const MEMBER_SORT_LABELS = {
  joined: "Oldest first",
  newest: "Newest first",
  name: "Name",
  requests: "Most requests",
} as const;

export type MemberSort = keyof typeof MEMBER_SORT_LABELS;

export type MemberView = { group?: MemberGroup; sort: MemberSort };

export function parseMemberView(params: { role?: string; sort?: string }): MemberView {
  const group = MEMBER_GROUPS.find((value) => value === params.role);
  const sort = params.sort && params.sort in MEMBER_SORT_LABELS ? (params.sort as MemberSort) : "joined";
  return { group, sort };
}

export function memberGroupOf(member: Pick<Member, "role" | "isOwner">): Exclude<MemberGroup, "invited"> {
  return member.isOwner ? "admin" : member.role;
}

export function memberName(member: Pick<Member, "name" | "email">) {
  return member.name?.trim() || member.email?.split("@")[0] || "Member";
}

// The owner's row may carry no date: they were there from the start.
const joinedTime = (member: Member) => (member.joinedAt ? new Date(member.joinedAt).getTime() : 0);

/** Members in table order: by group, then by the chosen sort. */
export function orderMembers(members: Member[], view: MemberView, counts: Record<string, MemberStats>): Member[] {
  const compare: Record<MemberSort, (a: Member, b: Member) => number> = {
    joined: (a, b) => Number(b.isOwner ?? false) - Number(a.isOwner ?? false) || joinedTime(a) - joinedTime(b),
    newest: (a, b) => joinedTime(b) - joinedTime(a),
    name: (a, b) => memberName(a).localeCompare(memberName(b)),
    requests: (a, b) => (counts[b.userId]?.posts ?? 0) - (counts[a.userId]?.posts ?? 0),
  };
  return members
    .filter((member) => !view.group || memberGroupOf(member) === view.group)
    .sort(
      (a, b) =>
        MEMBER_GROUPS.indexOf(memberGroupOf(a)) - MEMBER_GROUPS.indexOf(memberGroupOf(b)) ||
        compare[view.sort](a, b),
    );
}

export function visibleInvites(invites: Invite[], view: MemberView) {
  return view.group && view.group !== "invited" ? [] : invites;
}

/** "1 of 3 in Members", for the member at `index` of the ordered list. */
export function memberPosition(ordered: Member[], index: number): string | undefined {
  const member = ordered[index];
  if (!member) return undefined;
  const group = memberGroupOf(member);
  const inGroup = ordered.filter((other) => memberGroupOf(other) === group);
  return `${inGroup.indexOf(member) + 1} of ${inGroup.length} in ${MEMBER_GROUP_LABELS[group]}`;
}
