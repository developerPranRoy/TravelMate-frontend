'use client';

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, MapPin, Phone, Star } from 'lucide-react';
import { placesApi } from '../../lib/api';
import { Place, PlaceType } from '../../types';

const STAY_TYPES: PlaceType[] = [
  'hotel',
  'motel',
  'resort',
  'guest_house',
  'hostel',
  'apartment',
  'chalet',
  'camp_site',
  'caravan_site',
];
const DO_TYPES: PlaceType[] = ['attraction', 'museum', 'gallery', 'viewpoint', 'zoo', 'theme_park'];

const TYPE_LABELS: Record<PlaceType, string> = {
  hotel: 'Hotel',
  motel: 'Motel',
  resort: 'Resort',
  guest_house: 'Guest house',
  hostel: 'Hostel',
  apartment: 'Apartment',
  chalet: 'Chalet',
  camp_site: 'Campsite',
  caravan_site: 'Caravan site',
  attraction: 'Attraction',
  museum: 'Museum',
  gallery: 'Gallery',
  viewpoint: 'Viewpoint',
  zoo: 'Zoo',
  theme_park: 'Theme park',
};

type Group = 'stay' | 'do';

function safeHttpUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function osmUrl(place: Place) {
  return `https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=17/${place.latitude}/${place.longitude}`;
}

export default function DestinationPlaces({ destinationId }: { destinationId: string }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState<Group>('stay');
  const [type, setType] = useState<PlaceType | 'all'>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    placesApi
      .list(destinationId)
      .then((res) => {
        if (!cancelled) setPlaces(res.data);
      })
      .catch(() => {
        if (!cancelled) setPlaces([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [destinationId]);

  const inGroup = useMemo(() => {
    const types = group === 'stay' ? STAY_TYPES : DO_TYPES;
    return places.filter((place) => types.includes(place.type));
  }, [places, group]);

  // Only offer filters for types that actually have entries.
  const availableTypes = useMemo(() => {
    const types = group === 'stay' ? STAY_TYPES : DO_TYPES;
    return types.filter((candidate) => inGroup.some((place) => place.type === candidate));
  }, [inGroup, group]);

  const visible = type === 'all' ? inGroup : inGroup.filter((place) => place.type === type);

  const switchGroup = (next: Group) => {
    setGroup(next);
    setType('all');
  };

  if (loading) {
    return (
      <div className="card p-6 text-sm text-muted">Loading hotels and attractions…</div>
    );
  }

  if (places.length === 0) {
    return null;
  }

  return (
    <section className="mb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="text-2xl font-bold">Nearby places</h2>
          <p className="text-sm text-muted mt-1">
            Hotels, guest houses and sights near the centre, from OpenStreetMap.
          </p>
        </div>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-sm">
          <button
            type="button"
            onClick={() => switchGroup('stay')}
            className={`px-3 py-1.5 text-sm rounded-sm transition-colors ${
              group === 'stay' ? 'bg-white text-text-main shadow-sm' : 'text-muted hover:text-text-main'
            }`}
          >
            Where to stay
          </button>
          <button
            type="button"
            onClick={() => switchGroup('do')}
            className={`px-3 py-1.5 text-sm rounded-sm transition-colors ${
              group === 'do' ? 'bg-white text-text-main shadow-sm' : 'text-muted hover:text-text-main'
            }`}
          >
            Things to do
          </button>
        </div>
      </div>

      {inGroup.length === 0 ? (
        <div className="card p-6 text-sm text-muted">
          {group === 'stay'
            ? 'No hotels or guest houses are mapped here yet.'
            : 'No attractions or museums are mapped here yet.'}{' '}
          OpenStreetMap coverage varies by area.
        </div>
      ) : (
        <>
          {availableTypes.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                type="button"
                onClick={() => setType('all')}
                className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                  type === 'all'
                    ? 'border-primary text-primary bg-primary/5'
                    : 'border-border text-muted hover:border-primary/40'
                }`}
              >
                All ({inGroup.length})
              </button>
              {availableTypes.map((candidate) => {
                const count = inGroup.filter((place) => place.type === candidate).length;
                return (
                  <button
                    key={candidate}
                    type="button"
                    onClick={() => setType(candidate)}
                    className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                      type === candidate
                        ? 'border-primary text-primary bg-primary/5'
                        : 'border-border text-muted hover:border-primary/40'
                    }`}
                  >
                    {TYPE_LABELS[candidate]} ({count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((place) => {
              const website = safeHttpUrl(place.website);
              const phone = place.phone?.replace(/\s+/g, '');

              return (
                <article key={place.id} className="card p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-text-main leading-snug">{place.name}</h3>
                    {place.stars ? (
                      <span className="flex items-center gap-0.5 text-xs text-muted shrink-0">
                        <Star className="w-3 h-3" />
                        {place.stars}
                      </span>
                    ) : null}
                  </div>

                  <span className="text-xs text-muted">{TYPE_LABELS[place.type]}</span>

                  {place.address && (
                    <p className="text-xs text-muted flex items-start gap-1">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>{place.address}</span>
                    </p>
                  )}

                  {phone && (
                    <p className="text-xs text-muted flex items-center gap-1">
                      <Phone className="w-3 h-3 shrink-0" />
                      <a href={`tel:${phone}`} className="hover:text-primary">
                        {place.phone}
                      </a>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs mt-auto pt-1">
                    {website && (
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" /> Website
                      </a>
                    )}
                    <a
                      href={osmUrl(place)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted hover:text-primary"
                    >
                      <MapPin className="w-3 h-3" /> View on map
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <p className="text-xs text-muted mt-4">
        Place data ©{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-primary"
        >
          OpenStreetMap contributors
        </a>
        , available under the Open Database License. Listings are shown as mapped, not as bookings.
      </p>
    </section>
  );
}
