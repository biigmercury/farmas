"use client";

import { useState } from "react";
import { Button, Card, Tag } from "@/components/ui";
import { GeoError, getPosition } from "@/lib/geo";
import { ApiError } from "@/lib/api";
import type { VetVM } from "@/lib/types";
import { findVets, type VetSearchResult } from "@/services/vets";

/** A Google Maps search for vets around a point. Built here too, so it still works when our server cannot answer. */
export function mapsUrlFor(pos: { lat: number; lng: number }): string {
  return `https://www.google.com/maps/search/veterinary+clinic/@${pos.lat.toFixed(5)},${pos.lng.toFixed(5)},13z`;
}

/** The main way to find a vet when we have no clinic list: opens Google Maps (the Maps app on a phone) at the farmer's spot. */
export function GoogleMapsButton({ href, className = "" }: { href: string; className?: string }) {
  return (
    <div className={className}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="label inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-forest bg-forest px-5 py-2 text-lime transition-colors hover:bg-forest-2"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        Open Google Maps: vets near you
      </a>
      <p className="mt-2 text-sm text-forest/70">
        Google Maps will show clinics around you. Tap one to call it or get directions.
      </p>
    </div>
  );
}

/** Tappable vet clinics: call, get directions, or search wider on Google Maps. */
export function VetCards({ vets, searchUrl }: { vets: VetVM[]; searchUrl?: string | null }) {
  return (
    <div className="mt-3 space-y-2">
      {vets.map((v) => (
        <div key={`${v.name}-${v.distanceKm}`} className="rounded-xl bg-lime p-3 text-forest">
          <div className="flex items-start justify-between gap-3">
            <p className="font-bold">{v.name}</p>
            <span className="label shrink-0">{v.distanceKm} km</span>
          </div>
          {v.address && <p className="mt-1 text-sm">{v.address}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href={v.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-flex min-h-11 items-center rounded-full border border-forest bg-white px-4"
            >
              Directions
            </a>
            {v.phone && (
              <a
                href={`tel:${v.phone.replace(/[^\d+]/g, "")}`}
                className="label inline-flex min-h-11 items-center rounded-full border border-forest bg-white px-4"
              >
                Call {v.phone}
              </a>
            )}
          </div>
        </div>
      ))}
      {searchUrl && (
        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="label inline-flex min-h-11 items-center rounded-full border border-forest px-4"
        >
          Search more on Google Maps
        </a>
      )}
    </div>
  );
}

/** "Find vets near me": asks the phone for its location once, then lists the closest clinics. */
export function NearbyVets() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<VetSearchResult | null>(null);
  // Set once the phone has told us where it is, so Google Maps stays one tap away even if our server fails.
  const [mapsUrl, setMapsUrl] = useState("");

  async function search() {
    setBusy(true);
    setError("");
    setMapsUrl("");
    try {
      const pos = await getPosition();
      setMapsUrl(mapsUrlFor(pos));
      setResult(await findVets(pos));
    } catch (e) {
      setResult(null);
      setError(
        e instanceof GeoError || e instanceof ApiError ? e.message : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="!p-6">
      <p className="label mb-3"><Tag>Need a vet?</Tag></p>
      <p className="text-forest/80">Find vet clinics close to where you are right now.</p>
      <Button type="button" variant="forest" onClick={() => void search()} disabled={busy} className="mt-4 w-full">
        {busy ? "Looking…" : "Find vets near me"}
      </Button>
      <p className="mt-2 text-sm text-forest/70">
        Your phone will ask to share your location. It is used only for this search and is not saved.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm font-bold text-critical">
          {error}
        </p>
      )}
      {/* Our server failed, but we know where the phone is: Google Maps still works. */}
      {error && mapsUrl && <GoogleMapsButton href={mapsUrl} className="mt-3" />}
      {result && result.vets.length === 0 && (
        <>
          <p className="mt-3 text-sm">
            {result.lookupFailed
              ? "Our clinic list is not available right now."
              : "We found no listed clinic near you."}{" "}
            Google Maps can still show vets around you.
          </p>
          <GoogleMapsButton href={result.searchUrl || mapsUrl} className="mt-3" />
        </>
      )}
      {result && result.vets.length > 0 && <VetCards vets={result.vets} searchUrl={result.searchUrl} />}
    </Card>
  );
}
