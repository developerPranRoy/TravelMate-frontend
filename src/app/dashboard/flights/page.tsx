'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { flightsApi } from '../../../lib/api';
import { FlightBooking } from '../../../types';
import { PageLoader } from '../../../components/ui/Loading';
import EmptyState from '../../../components/ui/EmptyState';
import Badge, { statusToBadge } from '../../../components/ui/Badge';
import { formatMoney } from '../../../lib/flightFormat';
import { Calendar, Hash, Plane, Users } from 'lucide-react';

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MyFlightsPage() {
  const [bookings, setBookings] = useState<FlightBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    flightsApi
      .getMyBookings()
      .then((res) => {
        if (!cancelled) setBookings(res.data);
      })
      .catch(() => {
        if (!cancelled) router.push('/login');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-main">My Flight Bookings</h1>
        <Link href="/flights" className="btn-primary text-sm">
          Book a flight
        </Link>
      </div>

      {loading ? (
        <PageLoader />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No flight bookings yet"
          description="Search for a flight and your bookings will show up here."
          actionLabel="Search flights"
          onAction={() => router.push('/flights')}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking.id} className="card p-4 flex flex-col sm:flex-row gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Plane className="w-5 h-5 text-primary" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-semibold text-text-main">
                    {booking.origin} → {booking.destination}
                  </h3>
                  <Badge variant={statusToBadge(booking.status)}>{booking.status}</Badge>
                </div>
                <p className="text-sm text-muted mb-2">{booking.airlineName || 'Airline'}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    {booking.bookingReference}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {booking.passengerCount} passenger
                    {booking.passengerCount > 1 ? 's' : ''}
                  </span>
                  <span className="flex items-center gap-1 sm:col-span-2">
                    <Calendar className="w-3 h-3" />
                    Departs {formatDateTime(booking.departureAt)}
                  </span>
                </div>
              </div>

              <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                <span className="font-bold text-primary">
                  {formatMoney(Number(booking.totalAmount), booking.currency)}
                </span>
                <span className="text-[11px] text-muted">Booked {formatDateTime(booking.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
