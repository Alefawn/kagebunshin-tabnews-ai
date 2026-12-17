import type { Metadata } from 'next';
import EstruturaView from '@/components/views/EstruturaView';

export const metadata: Metadata = {
  title: 'Estrutura'
};

export default function EstruturaPage() {
  return <EstruturaView />;
}
