import type { Metadata } from 'next';
import { Suspense } from 'react';
import ScriptsView from '@/components/views/ScriptsView';

export const metadata: Metadata = {
  title: 'Scripts'
};

export default function ScriptsPage() {
  return (
    <Suspense fallback={null}>
      <ScriptsView />
    </Suspense>
  );
}
