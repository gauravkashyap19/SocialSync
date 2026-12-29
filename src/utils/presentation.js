const tones = ['lavender', 'peach', 'mint', 'blue', 'yellow', 'rose']
export function initials(name = '') { return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'SS' }
export function toneFor(value = '') { return tones[[...value].reduce((total, character) => total + character.charCodeAt(0), 0) % tones.length] }
export function formatTime(value) { if (!value) return ''; const date = new Date(value); const today = new Date(); return date.toDateString() === today.toDateString() ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : date.toLocaleDateString([], { month: 'short', day: 'numeric' }) }
export function conversationView(conversation, myId) {
  const members = conversation.members || []
  const other = members.find((member) => String(member.user?._id || member.user?.id || member.user) !== String(myId))?.user
  const displayName = conversation.kind === 'direct' ? other?.displayName || other?.username || 'Conversation' : conversation.title
  const last = conversation.lastMessage
  return { ...conversation, displayName, other, avatar: initials(displayName), tone: toneFor(displayName), online: Boolean(other?.online), preview: last?.text || (last?.attachments?.length ? 'Shared an attachment' : 'Start a conversation'), time: formatTime(last?.createdAt || conversation.updatedAt), unread: conversation.unreadCount || 0, membersText: `${members.length} ${members.length === 1 ? 'member' : 'members'}` }
}
