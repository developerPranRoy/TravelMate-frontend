import Link from 'next/link';
import { FlightOffer } from '../../types';
import { formatDate, formatDuration, formatMoney, formatTime, stopsLabel } from '../../lib/flightFormat';
import { ArrowRight, Plane } from 'lucide-react';

interface FlightOfferCardProps {
  offer: FlightOffer;
}

export default function FlightOfferCard({ offer }: FlightOfferCardProps) {
  return (
    <div className="card p-4 flex flex-col lg:flex-row lg:items-center gap-4">
      {/* Airline */}
      <div className="flex items-center gap-3 lg:w-44 lg:flex-shrink-0">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
          {offer.airline.iataCode || <Plane className="w-4 h-4" />}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-sm text-text-main truncate">{offer.airline.name}</p>
          <p className="text-xs text-muted capitalize">
            {(offer.cabinClass || 'economy').replace('_', ' ')}
          </p>
        </div>
      </div>

      {/* Slices */}
      <div className="flex-1 space-y-4 min-w-0">
        {offer.slices.map((slice, index) => {
          const first = slice.segments[0];
          const last = slice.segments[slice.segments.length - 1];
          if (!first || !last) return null;
          return (
            <div key={index} className="flex items-center gap-3">
              <div className="w-14 flex-shrink-0">
                <p className="font-semibold text-sm">{formatTime(first.departingAt)}</p>
                <p className="text-xs text-muted">{first.origin}</p>
              </div>

              <div className="flex-1 flex flex-col items-center min-w-0">
                <p className="text-[11px] text-muted whitespace-nowrap">
                  {offer.slices.length > 1 ? `${index === 0 ? 'Outbound' : 'Return'} · ` : ''}
                  {formatDuration(slice.duration)}
                </p>
                <div className="w-full flex items-center gap-1 my-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                  <span className="flex-1 h-px bg-border" />
                  <ArrowRight className="w-3 h-3 text-primary flex-shrink-0" />
                </div>
                <p className="text-[11px] text-muted">{stopsLabel(slice.segments.length)}</p>
              </div>

              <div className="w-14 flex-shrink-0 text-right">
                <p className="font-semibold text-sm">{formatTime(last.arrivingAt)}</p>
                <p className="text-xs text-muted">{last.destination}</p>
              </div>

              <div className="hidden sm:block w-24 flex-shrink-0 text-right">
                <p className="text-xs text-muted">{formatDate(first.departingAt)}</p>
                {first.flightNumber && (
                  <p className="text-[11px] text-muted">{first.flightNumber}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Price */}
      <div className="lg:w-40 lg:flex-shrink-0 lg:text-right border-t lg:border-t-0 lg:border-l border-border pt-3 lg:pt-0 lg:pl-4">
        <p className="text-xl font-bold text-primary">
          {formatMoney(offer.totalAmount, offer.currency)}
        </p>
        <p className="text-xs text-muted mb-2">total price</p>
        <Link
          href={`/flights/book/${offer.id}`}
          className="btn-primary text-sm inline-block w-full text-center"
        >
          Select
        </Link>
      </div>
    </div>
  );
}
