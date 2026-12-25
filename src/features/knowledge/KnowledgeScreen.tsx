import { useEffect, useRef, useState } from 'react';
import { Bookmark, CalendarPlus, EyeOff, Heart, SlidersHorizontal } from 'lucide-react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { useUndo } from '../../shared/undo';
import { todayKey } from '../habits/lib';
import { cardById, CARDS } from './cards';
import { buildFeed, type KnowledgeCard, type KnowledgeState, markRead, READ_GOAL, setHidden, toggleSaved, TOPICS } from './lib';
import { SavedDialog } from './SavedDialog';
import { TOPIC_SCENE } from './scenes';
import { planTip, updateKnowledge, useKnowledge } from './store';
import { TopicsDialog } from './TopicsDialog';

/** Shorter looks do not count as read, so racing through gives nothing. */
const READ_MS = 3000;
/** Cards are added to the page in portions. */
const PORTION = 10;

export default function KnowledgeScreen() {
  const state = useKnowledge();
  const [dialog, setDialog] = useState<'saved' | 'topics'>();
  if (!state) return null;

  const read = state.days[todayKey()] ?? 0;
  return (
    <div className="knowledge">
      <HStack justify="between" align="center" gap={2} className="knowledge-bar">
        <div className="card-title">
          <Heading level={1}>Wissen</Heading>
          <Text type="supporting" size="sm">
            {read >= READ_GOAL ? `${read} Karten heute gelesen` : `${read} von ${READ_GOAL} Karten für heute`}
          </Text>
        </div>
        <IconButton label="Gemerkte Karten" icon={<Bookmark size={18} />} onClick={() => setDialog('saved')} />
        <IconButton label="Themen wählen" icon={<SlidersHorizontal size={18} />} onClick={() => setDialog('topics')} />
      </HStack>
      {/* Another choice of topics starts a new feed. */}
      <Feed key={state.topicsOff.join()} state={state} />
      {dialog === 'saved' && <SavedDialog state={state} onClose={() => setDialog(undefined)} />}
      {dialog === 'topics' && <TopicsDialog state={state} onClose={() => setDialog(undefined)} />}
    </div>
  );
}

function Feed({ state }: { state: KnowledgeState }) {
  const feedRef = useRef<HTMLDivElement>(null);
  // Fixed for this visit: reading or saving must not reshuffle what comes next.
  const [order] = useState(() => buildFeed(CARDS, state, todayKey()));
  const [count, setCount] = useState(PORTION);
  const [activeId, setActiveId] = useState<string>();

  const ids = order.filter((id) => !state.hidden.includes(id));
  const shown = ids.slice(0, count).join();

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.id;
          if (e.isIntersecting) setActiveId(id);
        }
      },
      { root: feed, threshold: 0.5 },
    );
    for (const el of feed.querySelectorAll('[data-id]')) observer.observe(el);
    return () => observer.disconnect();
  }, [shown]);

  useEffect(() => {
    if (!activeId) return;
    const timer = setTimeout(() => {
      if (document.visibilityState === 'visible') void updateKnowledge((s) => markRead(s, activeId, todayKey()));
    }, READ_MS);
    return () => clearTimeout(timer);
  }, [activeId]);

  const onScroll = () => {
    const feed = feedRef.current!;
    if (feed.scrollTop + 4 * feed.clientHeight > feed.scrollHeight && count < ids.length) setCount(count + PORTION);
  };

  return (
    <div className="knowledge-feed" ref={feedRef} onScroll={onScroll} tabIndex={0} role="region" aria-label="Karten">
      {ids.slice(0, count).map((id) => <FeedCard key={id} card={cardById.get(id)!} isSaved={!!state.saved[id]} />)}
      {ids.length === 0 && <Text>Hier ist alles ausgeblendet. Unter „Themen wählen“ holst du Karten zurück.</Text>}
    </div>
  );
}

function FeedCard({ card, isSaved }: { card: KnowledgeCard; isSaved: boolean }) {
  const showUndo = useUndo();
  const toast = useToast();
  const { id, action } = card;

  const plan = async () => {
    const undo = await planTip(card);
    if (undo) showUndo('Steht für heute im Planer', undo);
    else toast({ body: 'Steht schon für heute im Planer', uniqueID: 'undo' });
  };
  const hide = async () => {
    await updateKnowledge((s) => setHidden(s, id, true));
    showUndo('Karte ausgeblendet', () => updateKnowledge((s) => setHidden(s, id, false)));
  };

  return (
    <article className="knowledge-card" data-id={id} style={{ backgroundImage: `var(--knowledge-shade), url("${TOPIC_SCENE[card.topic]}")` }}>
      <VStack gap={3}>
        <Text type="supporting" size="sm" weight="semibold">{TOPICS.find((t) => t.id === card.topic)!.label}</Text>
        <Heading level={2} className="knowledge-title">{card.title}</Heading>
        <p className="knowledge-text">{card.text}</p>
        {action && (
          <VStack gap={0.5} className="knowledge-action">
            <Text type="supporting" size="sm" weight="semibold">Probier es aus</Text>
            <Text>{action}</Text>
          </VStack>
        )}
        <Text type="supporting" size="sm">{card.source}</Text>
      </VStack>
      <HStack gap={2} justify="end">
        <IconButton label="Karte ausblenden" size="lg" variant="ghost" icon={<EyeOff size={22} />} onClick={() => void hide()} />
        {action && <IconButton label="In den Planer" size="lg" variant="ghost" icon={<CalendarPlus size={22} />} onClick={() => void plan()} />}
        <IconButton
          label={isSaved ? 'Nicht mehr merken' : 'Merken'}
          aria-pressed={isSaved}
          size="lg"
          variant="ghost"
          icon={<Heart size={22} fill={isSaved ? 'currentColor' : 'none'} />}
          onClick={() => void updateKnowledge((s) => toggleSaved(s, id, todayKey()))}
        />
      </HStack>
    </article>
  );
}
