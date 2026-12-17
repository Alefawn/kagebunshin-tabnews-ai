import type { Metadata } from 'next';
import { Suspense } from 'react';
import UsuariosView from '@/components/views/UsuariosView';

export const metadata: Metadata = {
  title: 'Pessoas'
};

export default function UsuariosPage() {
  return (
    <Suspense fallback={<p className="empty">Carregando...</p>}>
      <UsuariosView />
    </Suspense>
  );
}
