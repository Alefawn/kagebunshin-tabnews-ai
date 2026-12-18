import type { Metadata } from 'next';
import { Suspense } from 'react';
import MissoesView from '@/components/views/MissoesView';

export const metadata: Metadata = {
  title: 'Kanban'
};

export default function KanbanPage() {
  return (
    <Suspense fallback={null}>
      <MissoesView />
    </Suspense>
  );
}
