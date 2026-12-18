import type { Metadata } from 'next';
import { Suspense } from 'react';
import WikiView from '@/components/views/WikiView';

export const metadata: Metadata = {
  title: 'Wiki'
};

export default function WikiPage() {
  return (
    <Suspense fallback={null}>
      <WikiView />
    </Suspense>
  );
}
