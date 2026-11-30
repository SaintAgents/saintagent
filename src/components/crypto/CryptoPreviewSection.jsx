import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

export default function CryptoPreviewSection({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-20 px-4 py-12">
      <Card className="mx-auto max-w-xl border-purple-600 bg-purple-800/50">
        <CardContent className="space-y-2 p-6 text-center">
          <h2 className="text-2xl font-bold text-white">{title}</h2>
          <p className="text-purple-100">{children}</p>
        </CardContent>
      </Card>
    </section>
  );
}