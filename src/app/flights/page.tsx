'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { flightsApi } from '../../lib/api';
import { FlightOffer } from '../../types';
import FlightSearchForm from '../../components/flights/FlightSearchForm';
import FlightOfferCard from '../../components/flights/FlightOfferCard';
import { PageLoader } from '../../components/ui/Loading';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate } from '../../lib/flightFormat';
import { AlertCircle, PlaneTakeoff } from 'lucide-react';

function FlightsContent() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const origin = searchParams.get('origin') || '';
  const destination = searchParams.get('destination') || '';
  const departureDate = searchParams.get('departureDate') || '';
  const returnDate = searchParams.get('returnDate') || '';
  const passengers = Number(searchParams.get('passengers') || '1');
  const cabinClass = searchParams.get('cabinClass') || 'economy';

  const hasSearch = Boolean(origin && destination && departureDate);

  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasSearch) {
      setOffers([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    flightsApi
      .search({
        origin,
        destination,
        departureDate,
        returnDate: returnDate || undefined,
        passengers,
        cabinClass: cabinClass as 'economy',
      })
      .then((res) => {
        if (!cancelled) setOffers(res.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setOffers([]);
          setError(err instanceof Error ? err.message : 'Could not load flights');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // The serialised query is the single source of truth for what to search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString, hasSearch]);

  return (
    <div>
      <div className="bg-primary text-white py-10">
        <div className="container-app">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <PlaneTakeoff className="w-7 h-7" />
            Find a flight
          </h1>
          <p className="text-white/80 mt-1">
            Live fares searched through Duffel, booked right here.
          </p>
        </div>
      </div>

      <div className="container-app py-8">
        <div className="card p-5 sm:p-6 mb-8">
          <FlightSearchForm
            key={queryString}
            defaultOrigin={origin}
            defaultDestination={destination}
            defaultDepartureDate={departureDate}
            defaultReturnDate={returnDate}
            defaultPassengers={passengers}
            defaultCabinClass={cabinClass}
          />
        </div>

        {loading && <PageLoader />}

        {!loading && error && (
          <div className="card p-4 border-danger/30 bg-red-50 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-text-main">Could not search flights</p>
              <p className="text-sm text-muted">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && hasSearch && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="text-lg font-semibold text-text-main">
                {origin} → {destination}
                {returnDate ? ` → ${origin}` : ''}
              </h2>
              <p className="text-sm text-muted">
                {formatDate(departureDate)}
                {returnDate ? ` – ${formatDate(returnDate)}` : ''} · {passengers} adult
                {passengers > 1 ? 's' : ''} · {offers.length} result
                {offers.length === 1 ? '' : 's'}
              </p>
            </div>

            {offers.length === 0 ? (
              <EmptyState
                title="No flights found"
                description="This route or date has no fares available. While the account is on a Duffel test token, only a limited set of routes return results — try DAC → CXB or LHR → JFK."
              />
            ) : (
              <div className="space-y-4">
                {offers.map((offer) => (
                  <FlightOfferCard key={offer.id} offer={offer} />
                ))}
              </div>
            )}
          </>
        )}

        {!loading && !hasSearch && (
          <EmptyState
            title="Where to?"
            description="Pick an origin, a destination and a date above to see fares."
          />
        )}
      </div>
    </div>
  );
}

export default function FlightsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <FlightsContent />
    </Suspense>
  );
}
