export interface PublicMember { displayName: string }

const rawMembers: string = import.meta.env.PUBLIC_MEMBERS ?? '';
const candidateMembers = rawMembers.split(';').map((value) => value.trim()).filter(Boolean);
const approvedFormat = candidateMembers.every((value) => /^.{1,40}\s[A-ZÀ-ÖØ-Ý]\.?\s—\s.{1,20}$/u.test(value));

/** Names stay hidden unless explicit authorization has been configured. */
export const publicMembers: PublicMember[] =
  import.meta.env.PUBLIC_SHOW_MEMBERS === 'true' && approvedFormat
    ? candidateMembers.map((displayName) => ({ displayName }))
    : [];
