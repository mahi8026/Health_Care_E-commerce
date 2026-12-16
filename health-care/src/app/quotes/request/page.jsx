import { Suspense } from 'react';
import QuoteRequestEntry from '@/views/account/QuoteRequestEntry';

export const metadata = {
  title: 'Request a Quotation',
  description:
    'Send your medical equipment, laboratory reagent or clinical consumable requirement for review and a written quotation.',
  robots: { index: false, follow: true },
};

export default function RequestQuotePage() {
  return (
    <Suspense>
      <QuoteRequestEntry />
    </Suspense>
  );
}
