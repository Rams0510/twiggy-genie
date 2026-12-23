export const CITY_COORDS: Record<
  string,
  { lat: number; lng: number; defaultAddress: string }
> = {
  bengaluru: {
    lat: 12.9716,
    lng: 77.5946,
    defaultAddress: "MG Road, Bengaluru",
  },
  mumbai: {
    lat: 19.076,
    lng: 72.8777,
    defaultAddress: "Bandra West, Mumbai",
  },
  delhi: {
    lat: 28.6139,
    lng: 77.209,
    defaultAddress: "Connaught Place, New Delhi",
  },
  hyderabad: {
    lat: 17.385,
    lng: 78.4867,
    defaultAddress: "Banjara Hills, Hyderabad",
  },
  chennai: {
    lat: 13.0827,
    lng: 80.2707,
    defaultAddress: "T Nagar, Chennai",
  },
  pune: {
    lat: 18.5204,
    lng: 73.8567,
    defaultAddress: "Koregaon Park, Pune",
  },
};

export function getCityDefaults(city: string) {
  const key = city.trim().toLowerCase();
  return (
    CITY_COORDS[key] ?? {
      lat: 12.9716,
      lng: 77.5946,
      defaultAddress: `${city}, India`,
    }
  );
}
