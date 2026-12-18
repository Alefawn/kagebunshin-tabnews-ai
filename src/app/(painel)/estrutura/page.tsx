import type { Metadata } from 'next';
import { Suspense } from 'react';
import EstruturaView from '@/components/views/EstruturaView';

export const metadata: Metadata = {
  title: 'Estrutura'
};

export default function EstruturaPage() {
  return (
    <Suspense fallback={null}>
      <EstruturaView />
    </Suspense>
  );
}
