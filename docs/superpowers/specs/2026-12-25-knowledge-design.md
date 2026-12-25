# Knowledge feed

## Goal

Short useful ideas to swipe through one at a time, as in Deepstash, but without a subscription, offline and
with an end that does something: a tip can go straight into the planner.

## Approaches

- **Own cards in the repo (chosen):** 300 texts written for this app. Free, offline, no licence question; new cards need an update.
- Wikipedia as a source: endless, but trivia instead of advice. Kept as a later idea.
- Cards from a live AI: endless, but costs per use, needs a server and nobody checks the facts.

## Content

Eight topics with 37 or 38 cards each. A card has a title, two to four sentences, a source line and mostly something to try.
Ideas are retold in own words and credited ("nach ..."). Disputed findings are left out or say so. No individual medical or financial advice.

## Feed

- One card per screen with scroll snap. Every topic borrows the background of another area.
- Order is fixed for one visit: unseen cards shuffled by date with alternating topics, then the ones read longest ago.
- A card counts as read after three seconds on screen, once per day.
- Saved cards come back after 3, 10 and 30 days, as every third card while some are due. After that they stay in the collection.
- Hiding a card can be undone right away or for all hidden cards in the topic dialog.

## XP

Five read cards give 10 XP for Geist once per day (`XP.cardsRead`). Reading on gives nothing, so endless scrolling does not pay off.
A tip done from the planner counts as a normal task.

## Storage

One `meta` row (`knowledge.state`): last read day per card, saved cards, hidden cards, switched off topics, cards per day.
It is part of the backup and needs no new database version.
