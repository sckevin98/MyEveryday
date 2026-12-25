# Friends leaderboard

**Why.** The user wants to compete with friends on iOS and Android. Private and non-commercial.

**Score.** Damage dealt to the weekly boss in percent of its HP, without equipment, also beyond 100 %.
Boss HP follow each player's own last weeks, so more habits or an older account give no advantage: who
beats their own usual week wins. XP would favour whoever creates the most habits.

**What leaves the device.** Nickname, rank, level, and for this and last week the score and whether the
boss was beaten. Nothing else, and nothing at all without joining. IP addresses only feed the rate limit.

**Joining.** Someone creates a group and shares an 8-character code. No e-mail, no password: the device
gets a random token, the server keeps only its hash. The token is part of the backup, so a new phone
keeps the membership. On iOS a link opens in Safari, which has other storage than the installed app, so
the invitation always spells out the code.

**Server.** `server/`: one Cloudflare Worker with a D1 database, free plan. A group has at most 30 members.
The creator can remove members; if they leave, the longest member takes over; an empty group is deleted.
Scores are trusted as sent: habits are self-reported, so checking them on a server would prove nothing.

**Approaches considered.** Supabase (free projects pause when idle) and sharing scores as files or links
(no server, but nobody would do it every week).

**Later.** Group boss, reminders through web push.
