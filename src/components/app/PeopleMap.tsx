import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import { Link } from "@tanstack/react-router";
import { Phone, MessageCircle } from "lucide-react";

type Contact = {
  id: string;
  display_name: string;
  photo_url: string | null;
  lat: number | null;
  lng: number | null;
  address: string | null;
  phone: string | null;
};

function iconFor(c: Contact) {
  const inner = c.photo_url
    ? `<img src="${c.photo_url}" alt="" />`
    : `<div class="senior-marker-fallback">${c.display_name.charAt(0).toUpperCase()}</div>`;
  return L.divIcon({
    className: "",
    html: `<div class="senior-marker" style="width:64px;height:64px">${inner}</div>`,
    iconSize: [64, 64],
    iconAnchor: [32, 32],
    popupAnchor: [0, -32],
  });
}

export default function PeopleMap({
  contacts,
  home,
}: {
  contacts: Contact[];
  home: { lat: number | null; lng: number | null } | null;
}) {
  const pinned = contacts.filter((c) => c.lat != null && c.lng != null);
  const center: [number, number] =
    home?.lat && home?.lng
      ? [home.lat, home.lng]
      : pinned[0]
      ? [pinned[0].lat!, pinned[0].lng!]
      : [51.505, -0.09];

  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pinned.map((c) => (
        <Marker key={c.id} position={[c.lat!, c.lng!]} icon={iconFor(c)}>
          <Popup>
            <div className="min-w-[180px] p-1">
              <div className="text-lg font-bold">{c.display_name}</div>
              {c.address ? <div className="text-sm text-gray-600">{c.address}</div> : null}
              <div className="mt-2 flex flex-col gap-2">
                <Link
                  to="/messages/$contactId"
                  params={{ contactId: c.id }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-base font-semibold text-primary-foreground"
                >
                  <MessageCircle className="h-5 w-5" /> Message
                </Link>
                {c.phone ? (
                  <a
                    href={`tel:${c.phone}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2 text-base font-semibold text-accent-foreground"
                  >
                    <Phone className="h-5 w-5" /> Call
                  </a>
                ) : null}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}