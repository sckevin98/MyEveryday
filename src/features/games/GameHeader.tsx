import { useNavigate } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';

export function GameHeader({ title, detail }: { title: string; detail?: string }) {
  const navigate = useNavigate();
  return (
    <HStack align="center" gap={2}>
      <IconButton label="Zurück zu den Spielen" variant="ghost" icon={<ChevronLeft size={20} />} onClick={() => navigate('/games')} />
      <div className="card-title"><Heading level={1}>{title}</Heading></div>
      {detail && <Text type="supporting" size="sm">{detail}</Text>}
    </HStack>
  );
}
