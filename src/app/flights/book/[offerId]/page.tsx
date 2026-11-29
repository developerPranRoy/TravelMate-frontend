'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { flightsApi } from '../../../../lib/api';
import {
  FlightOfferDetails,
  FlightOrder,
  FlightBooking,
  PassengerDetails,
} from '../../../../types';
import { useAuth } from '../../../../context/AuthContext';
import { PageLoader } from '../../../../components/ui/Loading';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import {
  formatDate,
  formatDuration,
  formatMoney,
  formatTime,
  stopsLabel,
} from '../../../../lib/flightFormat';
import { AlertCircle, CheckCircle2, Plane } from 'lucide-react';

const TITLES: { value: PassengerDetails['title']; label: string }[] = [
  { value: 'mr', label: 'Mr' },
  { value: 'ms', label: 'Ms' },
  { value: 'mrs', label: 'Mrs' },
  { value: 'miss', label: 'Miss' },
  { value: 'dr', label: 'Dr' },
];

function validate(passengers: PassengerDetails[]): string | null {
  for (let index = 0; index < passengers.length; index += 1) {
    const passenger = passengers[index];
    const who = passengers.length > 1 ? `Passenger ${index + 1}: ` : '';
    if (!passenger.givenName.trim()) return `${who}first name is required`;
    if (!passenger.familyName.trim()) return `${who}last name is required`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(passenger.bornOn)) return `${who}date of birth is required`;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(passenger.email)) return `${who}email looks invalid`;
    if (!/^\+[1-9]\d{6,14}$/.test(passenger.phoneNumber)) {
      return `${who}phone must be international format, e.g. +8801711000000`;
    }
  }
  return null;
}

export default function BookFlightPage() {
  const params = useParams<{ offerId: string }>();
  const offerId = params.offerId;
  const { user, loading: authLoading } = useAuth();

  const [offer, setOffer] = useState<FlightOfferDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passengers, setPassengers] = useState<PassengerDetails[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ order: FlightOrder; booking: FlightBooking } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    flightsApi
      .getOffer(offerId)
      .then((res) => {
        if (!cancelled) setOffer(res.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Offer not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [offerId]);

  // Seed one form block per passenger Duffel expects, prefilled for the account holder.
  useEffect(() => {
    if (!offer) return;
    const [given, ...rest] = (user?.name || '').split(' ');
    setPassengers(
      offer.passengerIds.map((_, index) => ({
        title: 'mr' as const,
        givenName: index === 0 ? given || '' : '',
        familyName: index === 0 ? rest.join(' ') : '',
        bornOn: '',
        gender: 'm' as const,
        email: user?.email || '',
        phoneNumber: '',
      }))
    );
  }, [offer, user]);

  const updatePassenger = (index: number, field: keyof PassengerDetails, value: string) => {
    setPassengers((prev) =>
      prev.map((passenger, position) =>
        position === index ? { ...passenger, [field]: value } : passenger
      )
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!offer) return;

    const problem = validate(passengers);
    if (problem) {
      toast.error(problem);
      return;
    }

    setSubmitting(true);
    try {
      const res = await flightsApi.createOrder({ offerId: offer.id, passengers });
      setConfirmed(res.data);
      toast.success('Flight booked');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) return <PageLoader />;

  if (error) {
    return (
      <div className="container-app py-16">
        <div className="card p-8 text-center max-w-lg mx-auto">
          <AlertCircle className="w-10 h-10 text-danger mx-auto mb-3" />
          <h1 className="text-xl font-bold text-text-main mb-2">This fare is no longer available</h1>
          <p className="text-sm text-muted mb-6">{error}</p>
          <Link href="/flights" className="btn-primary inline-block">
            Search again
          </Link>
        </div>
      </div>
    );
  }

  if (!offer) return null;

  if (confirmed) {
    const { order, booking } = confirmed;
    return (
      <div className="container-app py-16">
        <div className="card p-8 max-w-2xl mx-auto text-center">
          <CheckCircle2 className="w-14 h-14 text-green-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-text-main mb-1">Booking confirmed</h1>
          <p className="text-muted mb-6">
            Reference <span className="font-mono font-semibold text-text-main">{order.bookingReference}</span>
          </p>

          <div className="bg-gray-50 rounded-sm p-4 text-left space-y-2 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Route</span>
              <span className="font-medium">
                {booking.origin} → {booking.destination}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Airline</span>
              <span className="font-medium">{order.airline.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Passengers</span>
              <span className="font-medium">{order.passengerCount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Total</span>
              <span className="font-bold text-primary">
                {formatMoney(order.totalAmount, order.currency)}
              </span>
            </div>
          </div>

          {!order.liveMode && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-sm p-3 mb-6 text-left">
              <strong>Test mode.</strong> This booking was created against Duffel&apos;s test
              environment. It is a simulated reservation — no real ticket was issued and no money
              was charged.
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard/flights" className="btn-primary text-center">
              View my flight bookings
            </Link>
            <Link href="/flights" className="btn-outline text-center">
              Search another flight
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const firstSlice = offer.slices[0];

  return (
    <div className="container-app py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Passenger form */}
        <div className="lg:col-span-2">
          <h1 className="text-2xl font-bold text-text-main mb-1">Passenger details</h1>
          <p className="text-muted text-sm mb-6">
            Names must match the traveller&apos;s passport or photo ID.
          </p>

          {!user ? (
            <div className="card p-6 text-center">
              <p className="text-text-main font-medium mb-1">Sign in to complete this booking</p>
              <p className="text-sm text-muted mb-4">
                Your bookings are stored in your account so you can find them later.
              </p>
              <Link href={`/login?redirect=/flights/book/${offer.id}`} className="btn-primary inline-block">
                Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {passengers.map((passenger, index) => (
                <div key={index} className="card p-5">
                  <h2 className="font-semibold text-text-main mb-4">
                    Passenger {index + 1}
                    {passengers.length > 1 ? ` of ${passengers.length}` : ''}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label htmlFor={`title-${index}`} className="text-sm font-medium text-text-main">
                        Title
                      </label>
                      <select
                        id={`title-${index}`}
                        value={passenger.title}
                        onChange={(event) => updatePassenger(index, 'title', event.target.value)}
                        className="border border-border bg-white rounded-sm px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      >
                        {TITLES.map((title) => (
                          <option key={title.value} value={title.value}>
                            {title.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor={`gender-${index}`} className="text-sm font-medium text-text-main">
                        Gender
                      </label>
                      <select
                        id={`gender-${index}`}
                        value={passenger.gender}
                        onChange={(event) => updatePassenger(index, 'gender', event.target.value)}
                        className="border border-border bg-white rounded-sm px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      >
                        <option value="m">Male</option>
                        <option value="f">Female</option>
                      </select>
                    </div>

                    <Input
                      label="First name"
                      value={passenger.givenName}
                      onChange={(event) => updatePassenger(index, 'givenName', event.target.value)}
                      placeholder="As printed on ID"
                      required
                    />
                    <Input
                      label="Last name"
                      value={passenger.familyName}
                      onChange={(event) => updatePassenger(index, 'familyName', event.target.value)}
                      placeholder="As printed on ID"
                      required
                    />
                    <Input
                      label="Date of birth"
                      type="date"
                      value={passenger.bornOn}
                      onChange={(event) => updatePassenger(index, 'bornOn', event.target.value)}
                      required
                    />
                    <Input
                      label="Email"
                      type="email"
                      value={passenger.email}
                      onChange={(event) => updatePassenger(index, 'email', event.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                    <Input
                      label="Phone"
                      type="tel"
                      value={passenger.phoneNumber}
                      onChange={(event) => updatePassenger(index, 'phoneNumber', event.target.value)}
                      placeholder="+8801711000000"
                      helperText="International format, starting with +"
                      required
                    />
                  </div>
                </div>
              ))}

              <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
                Confirm and pay {formatMoney(offer.totalAmount, offer.currency)}
              </Button>
              <p className="text-xs text-muted">
                By confirming you agree to the airline&apos;s fare rules. The price is re-checked
                with the airline before the booking is created.
              </p>
            </form>
          )}
        </div>

        {/* Itinerary summary */}
        <aside className="lg:col-span-1">
          <div className="card p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                {offer.airline.iataCode || <Plane className="w-4 h-4" />}
              </div>
              <div>
                <p className="font-semibold text-sm">{offer.airline.name}</p>
                <p className="text-xs text-muted capitalize">
                  {(offer.cabinClass || 'economy').replace('_', ' ')}
                </p>
              </div>
            </div>

            {offer.slices.map((slice, index) => {
              const first = slice.segments[0];
              const last = slice.segments[slice.segments.length - 1];
              if (!first || !last) return null;
              return (
                <div key={index} className="border-t border-border pt-3 mt-3 first:border-t-0 first:pt-0 first:mt-0">
                  <p className="text-xs text-muted mb-1">
                    {offer.slices.length > 1 ? (index === 0 ? 'Outbound' : 'Return') : 'Flight'}
                  </p>
                  <p className="text-sm font-medium">
                    {first.origin} {formatTime(first.departingAt)} → {last.destination}{' '}
                    {formatTime(last.arrivingAt)}
                  </p>
                  <p className="text-xs text-muted">
                    {formatDate(first.departingAt)} · {formatDuration(slice.duration)} ·{' '}
                    {stopsLabel(slice.segments.length)}
                  </p>
                </div>
              );
            })}

            <div className="border-t border-border mt-4 pt-4 flex items-center justify-between">
              <span className="text-sm text-muted">Total</span>
              <span className="text-xl font-bold text-primary">
                {formatMoney(offer.totalAmount, offer.currency)}
              </span>
            </div>

            {offer.priceGuaranteeExpiresAt && (
              <p className="text-xs text-muted mt-3">
                Price held until{' '}
                {new Date(offer.priceGuaranteeExpiresAt).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            )}

            {firstSlice && offer.identityDocumentsRequired && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-sm p-2 mt-3">
                This fare requires passport details. Have them ready before confirming.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
