'use client';

import { useAuth } from '@/context/AuthContext';
import Spinner from '@/components/ui/Spinner';
import QuoteRequestPage from '@/views/account/QuoteRequestPage';

/**
 * Public entry for /quotes/request.
 * Guests get a no-login RFQ form that creates a lead for follow-up;
 * signed-in users keep the existing account quote workflow.
 */
export default function QuoteRequestEntry() {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <QuoteRequestPage guestMode={!isAuthenticated()} />;
}
