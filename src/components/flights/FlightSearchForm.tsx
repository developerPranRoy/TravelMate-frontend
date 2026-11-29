'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AirportInput from './AirportInput';
import Button from '../ui/Button';
import { Airport } from '../../types';
import { ArrowLeftRight, CalendarDays, Users } from 'lucide-react';

const CABIN_CLASSES = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
];

interface FlightSearchFormProps {
  defaultOrigin?: string;
  defaultDestination?: string;
  defaultDepartureDate?: string;
  defaultReturnDate?: string;
  defaultPassengers?: number;
  defaultCabinClass?: string;
}

/** Local calendar date, so "today" doesn't drift to yesterday in UTC+6. */
function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const dateInputClass =
  'w-full border border-border bg-white rounded-sm px-3 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-primary/30 focus:border-primary';

export default function FlightSearchForm({
  defaultOrigin = '',
  defaultDestination = '',
  defaultDepartureDate = '',
  defaultReturnDate = '',
  defaultPassengers = 1,
  defaultCabinClass = 'economy',
}: FlightSearchFormProps) {
  const router = useRouter();
  const [tripType, setTripType] = useState<'oneway' | 'return'>(
    defaultReturnDate ? 'return' : 'oneway'
  );
  const [origin, setOrigin] = useState(defaultOrigin);
  const [destination, setDestination] = useState(defaultDestination);
  const [departureDate, setDepartureDate] = useState(defaultDepartureDate);
  const [returnDate, setReturnDate] = useState(defaultReturnDate);
  const [passengers, setPassengers] = useState(defaultPassengers);
  const [cabinClass, setCabinClass] = useState(defaultCabinClass);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const minDate = todayLocal();

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};
    if (origin.length !== 3) nextErrors.origin = 'Choose a departure airport';
    if (destination.length !== 3) nextErrors.destination = 'Choose a destination';
    else if (destination === origin) nextErrors.destination = 'Destination must differ from origin';
    if (!departureDate) nextErrors.departureDate = 'Choose a departure date';
    if (tripType === 'return') {
      if (!returnDate) nextErrors.returnDate = 'Choose a return date';
      else if (departureDate && returnDate < departureDate) {
        nextErrors.returnDate = 'Return must be on or after departure';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const params = new URLSearchParams({
      origin,
      destination,
      departureDate,
      passengers: String(passengers),
      cabinClass,
    });
    if (tripType === 'return' && returnDate) params.set('returnDate', returnDate);

    router.push(`/flights?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Trip type */}
      <div className="flex items-center gap-2">
        {(['oneway', 'return'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTripType(type)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              tripType === type
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {type === 'oneway' ? 'One way' : 'Return'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <AirportInput
            label="From"
            value={origin}
            onSelect={(airport: Airport) => {
              setOrigin(airport.iataCode);
              setErrors((prev) => ({ ...prev, origin: '' }));
            }}
            placeholder="Dhaka"
            error={errors.origin}
          />
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="hidden lg:flex absolute -right-5 top-8 w-7 h-7 items-center justify-center bg-white border border-border rounded-full text-muted hover:text-primary hover:border-primary transition-colors z-10"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <AirportInput
          label="To"
          value={destination}
          onSelect={(airport: Airport) => {
            setDestination(airport.iataCode);
            setErrors((prev) => ({ ...prev, destination: '' }));
          }}
          placeholder="Cox's Bazar"
          error={errors.destination}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="departure-date" className="text-sm font-medium text-text-main">
            Departure
          </label>
          <div className="relative">
            <CalendarDays className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="departure-date"
              type="date"
              min={minDate}
              value={departureDate}
              onChange={(event) => setDepartureDate(event.target.value)}
              className={`${dateInputClass} pl-9 ${errors.departureDate ? 'border-danger bg-red-50' : ''}`}
            />
          </div>
          {errors.departureDate && <p className="text-xs text-danger">{errors.departureDate}</p>}
        </div>

        {tripType === 'return' ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="return-date" className="text-sm font-medium text-text-main">
              Return
            </label>
            <div className="relative">
              <CalendarDays className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="return-date"
                type="date"
                min={departureDate || minDate}
                value={returnDate}
                onChange={(event) => setReturnDate(event.target.value)}
                className={`${dateInputClass} pl-9 ${errors.returnDate ? 'border-danger bg-red-50' : ''}`}
              />
            </div>
            {errors.returnDate && <p className="text-xs text-danger">{errors.returnDate}</p>}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor="passengers" className="text-sm font-medium text-text-main">
              Passengers
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="passengers"
                value={passengers}
                onChange={(event) => setPassengers(Number(event.target.value))}
                className={`${dateInputClass} pl-9`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                  <option key={count} value={count}>
                    {count} adult{count > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        {tripType === 'return' && (
          <div className="flex flex-col gap-1">
            <label htmlFor="passengers-return" className="text-sm font-medium text-text-main">
              Passengers
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="passengers-return"
                value={passengers}
                onChange={(event) => setPassengers(Number(event.target.value))}
                className={`${dateInputClass} pl-9`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                  <option key={count} value={count}>
                    {count} adult{count > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="cabin-class" className="text-sm font-medium text-text-main">
            Cabin
          </label>
          <select
            id="cabin-class"
            value={cabinClass}
            onChange={(event) => setCabinClass(event.target.value)}
            className={dateInputClass}
          >
            {CABIN_CLASSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-2 lg:justify-self-end lg:w-48">
          <Button type="submit" size="lg" className="w-full">
            Search flights
          </Button>
        </div>
      </div>
    </form>
  );
}
