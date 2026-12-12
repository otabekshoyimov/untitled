import * as u from "@sdxc/u";
import { clientEntry, on, type Handle } from "remix/component";

interface LocationPickerProps {
  initialLocation?: string;
  mapUrl?: string;
}

interface MapLibreMap {
  getCenter(): { lat: number; lng: number };
  getZoom(): number;
  flyTo(options: { center?: [number, number]; zoom?: number }): void;
  getStyle(): {
    layers?: Array<{
      id: string;
      type: string;
      "source-layer"?: string;
    }>;
  };
  getLayer(id: string): unknown;
  setLight(light: {
    anchor?: "map" | "viewport";
    color?: string;
    intensity?: number;
    position?: [number, number, number];
  }): void;
  setPaintProperty(layerId: string, name: string, value: unknown): void;
  addLayer(layer: Record<string, unknown>, beforeId?: string): void;
  on(event: string, listener: () => void): void;
  resize(): void;
  remove(): void;
}

interface MapLibreGlobal {
  Map: new (options: {
    container: HTMLElement;
    style: string;
    center: [number, number];
    zoom: number;
    pitch?: number;
    antialias?: boolean;
    attributionControl?: boolean;
  }) => MapLibreMap;
}

const TASHKENT_CENTER: [number, number] = [69.279737, 41.311085];
const MAPLIBRE_CSS = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css";
const MAPLIBRE_JS = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js";

function loadMapLibre(): Promise<MapLibreGlobal> {
  const existing = (window as unknown as { maplibregl?: MapLibreGlobal })
    .maplibregl;
  if (existing) return Promise.resolve(existing);

  if (!document.querySelector(`link[href="${MAPLIBRE_CSS}"]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = MAPLIBRE_CSS;
    document.head.appendChild(link);
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      `script[src="${MAPLIBRE_JS}"]`,
    ) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        const lib = (window as unknown as { maplibregl?: MapLibreGlobal })
          .maplibregl;
        if (lib) resolve(lib);
        else reject(new Error("MapLibre failed to load"));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = MAPLIBRE_JS;
    script.async = true;
    script.onload = () => {
      const lib = (window as unknown as { maplibregl?: MapLibreGlobal })
        .maplibregl;
      if (lib) resolve(lib);
      else reject(new Error("MapLibre failed to load"));
    };
    script.onerror = () => reject(new Error("MapLibre script failed"));
    document.head.appendChild(script);
  });
}

function formatNominatimAddress(data: {
  address?: Record<string, string>;
  display_name?: string;
}): string {
  const a = data.address;
  if (a) {
    const streetWithHouse = [
      a.road || a.pedestrian || a.footway,
      a.house_number,
    ]
      .filter(Boolean)
      .join(", ");
    const parts = [
      a.city || a.town || a.village || a.state,
      a.city_district || a.suburb || a.neighbourhood || a.quarter,
      streetWithHouse || a.building || a.amenity,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(", ");
  }
  return data.display_name ?? "";
}

function formatPhotonAddress(data: {
  features?: Array<{ properties?: Record<string, string> }>;
}): string {
  const p = data.features?.[0]?.properties;
  if (!p) return "";
  const streetWithHouse = [p.street || p.name, p.housenumber]
    .filter(Boolean)
    .join(", ");
  const parts = [p.city || p.state, p.district, streetWithHouse].filter(
    Boolean,
  );
  return parts.join(", ");
}

export const LocationPicker = clientEntry(
  import.meta.url,
  function LocationPicker(handle: Handle<LocationPickerProps>) {
    let locationText = handle.props.initialLocation ?? "";
    let lat = TASHKENT_CENTER[1];
    let lng = TASHKENT_CENTER[0];
    let hasPicked = Boolean(locationText);
    let showMap = false;
    let mapReady = false;
    let isDragging = false;
    let locating = false;
    let resolving = false;
    let mapInstance: MapLibreMap | null = null;
    let geocodeTimer: ReturnType<typeof setTimeout> | null = null;
    let geocodeController: AbortController | null = null;

    const cleanupMap = () => {
      if (geocodeTimer) clearTimeout(geocodeTimer);
      if (geocodeController) geocodeController.abort();
      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }
      mapReady = false;
    };

    const reverseGeocode = (nextLat: number, nextLng: number) => {
      if (geocodeTimer) clearTimeout(geocodeTimer);
      geocodeTimer = setTimeout(async () => {
        if (geocodeController) geocodeController.abort();
        const controller = new AbortController();
        geocodeController = controller;
        resolving = true;
        handle.update();
        try {
          let formatted = "";

          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nextLat.toFixed(6)}&lon=${nextLng.toFixed(6)}&zoom=18&addressdetails=1&accept-language=uz,ru`,
              { signal: controller.signal },
            );
            if (res.ok) {
              const data = (await res.json()) as {
                address?: Record<string, string>;
                display_name?: string;
              };
              formatted = formatNominatimAddress(data);
            }
          } catch {
            // Fall through to Photon
          }

          if (!formatted && !controller.signal.aborted) {
            const photonRes = await fetch(
              `https://photon.komoot.io/reverse?lat=${nextLat.toFixed(6)}&lon=${nextLng.toFixed(6)}`,
              { signal: controller.signal },
            );
            if (photonRes.ok) {
              const photonData = (await photonRes.json()) as {
                features?: Array<{ properties?: Record<string, string> }>;
              };
              formatted = formatPhotonAddress(photonData);
            }
          }

          if (!controller.signal.aborted) {
            locationText =
              formatted || `${nextLat.toFixed(5)}, ${nextLng.toFixed(5)}`;
          }
        } catch {
          if (!controller.signal.aborted) {
            locationText = `${nextLat.toFixed(5)}, ${nextLng.toFixed(5)}`;
          }
        } finally {
          if (geocodeController === controller) {
            resolving = false;
            handle.update();
          }
        }
      }, 300);
    };

    const mountMap = async () => {
      const container = document.getElementById("fullscreen-map-canvas");
      if (!container || mapInstance) return;

      try {
        const maplibregl = await loadMapLibre();
        if (!showMap) return;

        const map = new maplibregl.Map({
          container,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: [lng, lat],
          zoom: 16,
          pitch: 12,
          antialias: true,
          attributionControl: false,
        });
        mapInstance = map;
        mapReady = true;
        handle.update();

        map.on("load", () => {
          // Soft, bright 2GIS-style lighting so building sides stay warm cream instead of dark gray
          map.setLight({
            anchor: "viewport",
            color: "#fffdf8",
            intensity: 0.2,
            position: [1.15, 210, 50],
          });

          const layers = map.getStyle().layers ?? [];
          let firstBuildingLayerId: string | undefined;

          for (const layer of layers) {
            if (layer.type === "background") {
              map.setPaintProperty(layer.id, "background-color", "#f6f5f0");
            } else if (
              layer.type === "fill" &&
              (layer["source-layer"] === "water" || layer.id.includes("water"))
            ) {
              map.setPaintProperty(layer.id, "fill-color", "#8cd3ff");
            } else if (
              layer.type === "line" &&
              (layer["source-layer"] === "waterway" ||
                layer.id.includes("waterway"))
            ) {
              map.setPaintProperty(layer.id, "line-color", "#8cd3ff");
            } else if (
              layer.type === "fill" &&
              (layer["source-layer"] === "park" ||
                layer["source-layer"] === "landcover" ||
                layer.id.includes("grass") ||
                layer.id.includes("wood") ||
                layer.id.includes("park"))
            ) {
              map.setPaintProperty(layer.id, "fill-color", "#cdeeb6");
            } else if (
              layer.type === "fill" &&
              layer["source-layer"] === "building"
            ) {
              if (!firstBuildingLayerId) firstBuildingLayerId = layer.id;
              map.setPaintProperty(layer.id, "fill-color", "#f7f4e8");
              map.setPaintProperty(layer.id, "fill-outline-color", "#e4dfd2");
            } else if (
              layer.type === "fill-extrusion" &&
              layer["source-layer"] === "building"
            ) {
              if (!firstBuildingLayerId) firstBuildingLayerId = layer.id;
              map.setPaintProperty(layer.id, "fill-extrusion-color", "#f7f4e8");
              map.setPaintProperty(layer.id, "fill-extrusion-opacity", 0.96);
              map.setPaintProperty(
                layer.id,
                "fill-extrusion-vertical-gradient",
                true,
              );
              map.setPaintProperty(layer.id, "fill-extrusion-height", [
                "min",
                ["*", ["coalesce", ["get", "render_height"], 9], 0.35],
                14,
              ]);
            }
          }

          // Subtle 2GIS-style cast shadow under buildings
          if (
            firstBuildingLayerId &&
            !map.getLayer("sitekit-building-shadow")
          ) {
            map.addLayer(
              {
                id: "sitekit-building-shadow",
                type: "fill",
                source: "openmaptiles",
                "source-layer": "building",
                minzoom: 14,
                paint: {
                  "fill-color": "rgba(165, 158, 142, 0.24)",
                  "fill-translate": [4, 5],
                  "fill-translate-anchor": "viewport",
                },
              },
              firstBuildingLayerId,
            );
          }

          if (!map.getLayer("sitekit-housenumbers")) {
            map.addLayer({
              id: "sitekit-housenumbers",
              type: "symbol",
              source: "openmaptiles",
              "source-layer": "housenumber",
              minzoom: 15,
              layout: {
                "text-field": ["get", "housenumber"],
                "text-size": 12,
                "text-font": ["Noto Sans Regular"],
                "text-allow-overlap": false,
              },
              paint: {
                "text-color": "#5c5852",
                "text-halo-color": "#f7f4e8",
                "text-halo-width": 1.4,
              },
            });
          }
        });

        map.on("movestart", () => {
          isDragging = true;
          handle.update();
        });

        map.on("moveend", () => {
          isDragging = false;
          const center = map.getCenter();
          lat = center.lat;
          lng = center.lng;
          hasPicked = true;
          reverseGeocode(lat, lng);
          handle.update();
        });
      } catch {
        mapReady = false;
        handle.update();
      }
    };

    const openMap = () => {
      if (showMap) return;
      showMap = true;
      window.history.pushState(
        { map: true },
        "",
        handle.props.mapUrl ?? `${window.location.pathname}/xarita`,
      );
      handle.update();
      setTimeout(() => {
        void mountMap();
      }, 0);
    };

    const closeMap = () => {
      if (!showMap) return;
      if (window.location.pathname.endsWith("/xarita")) {
        window.history.back();
      } else {
        showMap = false;
        cleanupMap();
        handle.update();
      }
    };

    const confirmLocation = () => {
      hasPicked = true;
      if (!locationText.trim()) {
        locationText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      }
      closeMap();
    };

    const handleLocateMe = () => {
      if (!navigator.geolocation) return;
      locating = true;
      handle.update();
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          hasPicked = true;
          locating = false;
          const currentZoom = mapInstance?.getZoom() ?? 16;
          mapInstance?.flyTo({
            center: [lng, lat],
            zoom: Math.max(currentZoom, 17),
          });
          reverseGeocode(lat, lng);
          handle.update();
        },
        () => {
          locating = false;
          handle.update();
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 },
      );
    };

    handle.queueTask((signal) => {
      const onPopState = () => {
        const isMapUrl = window.location.pathname.endsWith("/xarita");
        if (showMap !== isMapUrl) {
          showMap = isMapUrl;
          if (!showMap) {
            cleanupMap();
          } else {
            setTimeout(() => {
              void mountMap();
            }, 0);
          }
          handle.update();
        }
      };

      window.addEventListener("popstate", onPopState, { signal });
      signal.addEventListener("abort", () => {
        cleanupMap();
      });
    });

    return () => (
      <div mix={[u.vstack({ gap: 2 }), u.is("full")]}>
        <input type="hidden" name="location" value={locationText} />
        <input
          type="hidden"
          name="lat"
          value={hasPicked ? lat.toFixed(6) : ""}
        />
        <input
          type="hidden"
          name="lng"
          value={hasPicked ? lng.toFixed(6) : ""}
        />

        <button
          type="button"
          mix={[
            u.appearance(),
            u.cursor("pointer"),
            u.hstack({ justify: "between", align: "center", gap: 3 }),
            u.is("full"),
            u.p(3, 3.5),
            u.rounded("14px"),
            u.border({ width: 1, color: "rgba(0, 0, 0, 0.12)" }),
            u.bg("#ffffff"),
            u.textAlign("start"),
            u.boxSizing("border-box"),
            u.active(u.scale(0.99)),
            u.transition("transform", { duration: 140 }),
            on<HTMLButtonElement>("click", openMap),
          ]}
        >
          <div mix={[u.hstack({ gap: 2.5, align: "center" }), u.minIs(0)]}>
            <svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              mix={[u.shrink(0)]}
            >
              <path
                d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Z"
                stroke="#141416"
                stroke-width="2"
              />
              <circle cx="12" cy="9" r="2.2" fill="#141416" />
            </svg>
            <span
              mix={[
                u.fontSize("15px"),
                u.fg(locationText ? "#141416" : "#8e8e93"),
              ]}
            >
              {locationText || "Xaritadan tanlash"}
            </span>
          </div>
          <svg
            width={14}
            height={14}
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            mix={[u.shrink(0)]}
          >
            <path
              d="M4.5 2.25 8.25 6 4.5 9.75"
              stroke="#8e8e93"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        {showMap ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Manzilni xaritadan tanlash"
            mix={[
              u.fixed(),
              u.inset(0),
              u.z(50),
              u.bg("#ffffff"),
              u.is("full"),
              u.bs("100dvh"),
            ]}
          >
            <div
              id="fullscreen-map-canvas"
              mix={[u.is("full"), u.bs("full")]}
            />

            {!mapReady ? (
              <div
                mix={[
                  u.absolute(),
                  u.inset(0),
                  u.center(),
                  u.fontSize("14px"),
                  u.fg("#6e6e73"),
                  u.pointerEvents("none"),
                ]}
              >
                Xarita yuklanmoqda…
              </div>
            ) : null}

            {/* Floating Top-Left Back Button */}
            <button
              type="button"
              aria-label="Orqaga"
              mix={[
                u.appearance(),
                u.cursor("pointer"),
                u.absolute(),
                u.insTop("calc(env(safe-area-inset-top, 0px) + 16px)"),
                u.insIs(4),
                u.z(10),
                u.center(),
                u.is("44px"),
                u.bs("44px"),
                u.rounded("full"),
                u.bg("rgba(255, 255, 255, 0.92)"),
                u.backdropBlur("md"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.shadow("0 4px 16px rgba(0, 0, 0, 0.14)"),
                u.active(u.scale(0.94)),
                u.transition("transform", { duration: 140 }),
                on<HTMLButtonElement>("click", closeMap),
              ]}
            >
              <svg
                width={20}
                height={20}
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12.5 4.25 6.75 10l5.75 5.75"
                  stroke="#141416"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>

            {/* Fixed Center Pin (Yandex Go / 2GIS style lift on drag) */}
            <div
              aria-hidden="true"
              mix={[
                u.absolute(),
                u.inset(0),
                u.center(),
                u.pointerEvents("none"),
              ]}
            >
              <div mix={[u.relative(), u.center()]}>
                <span
                  mix={[
                    u.absolute(),
                    u.is(isDragging ? "10px" : "8px"),
                    u.bs(isDragging ? "5px" : "4px"),
                    u.rounded("full"),
                    u.bg("rgba(0, 0, 0, 0.28)"),
                    u.translateY("4px"),
                    u.transition("all", { duration: 180 }),
                  ]}
                />
                <svg
                  width={42}
                  height={42}
                  viewBox="0 0 24 24"
                  fill="none"
                  mix={[
                    u.translateY(isDragging ? "-26px" : "-16px"),
                    u.transition("transform", { duration: 180 }),
                  ]}
                >
                  <path
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Z"
                    fill="#141416"
                    stroke="#ffffff"
                    stroke-width="1.5"
                  />
                  <circle cx="12" cy="9" r="2.6" fill="#ffffff" />
                </svg>
              </div>
            </div>

            {/* Bottom Controls: GPS Button + Address Card + Confirm */}
            <div
              mix={[
                u.absolute(),
                u.insBottom("calc(env(safe-area-inset-bottom, 0px) + 20px)"),
                u.insIs(4),
                u.insIe(4),
                u.z(10),
                u.vstack({ gap: 3, align: "end" }),
              ]}
            >
              <button
                type="button"
                aria-label="Mening joylashuvim"
                title="Mening joylashuvim"
                mix={[
                  u.appearance(),
                  u.cursor("pointer"),
                  u.center(),
                  u.is("48px"),
                  u.bs("48px"),
                  u.rounded("full"),
                  u.bg("rgba(255, 255, 255, 0.94)"),
                  u.backdropBlur("md"),
                  u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                  u.shadow("0 4px 16px rgba(0, 0, 0, 0.14)"),
                  u.active(u.scale(0.92)),
                  u.transition("transform", { duration: 140 }),
                  on<HTMLButtonElement>("click", handleLocateMe),
                ]}
              >
                <svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2v3m0 14v3M2 12h3m14 0h3"
                    stroke={locating ? "#007aff" : "#141416"}
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="4"
                    stroke={locating ? "#007aff" : "#141416"}
                    stroke-width="2"
                  />
                </svg>
              </button>

              <div
                mix={[
                  u.vstack({ gap: 3 }),
                  u.is("full"),
                  u.p(4),
                  u.rounded("22px"),
                  u.bg("rgba(255, 255, 255, 0.94)"),
                  u.backdropBlur("md"),
                  u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                  u.shadow("0 8px 28px rgba(0, 0, 0, 0.14)"),
                  u.boxSizing("border-box"),
                ]}
              >
                <span
                  mix={[
                    u.fontSize("14px"),
                    u.weight("medium"),
                    u.fg(resolving ? "#6e6e73" : "#141416"),
                  ]}
                >
                  {resolving
                    ? "Manzil aniqlanmoqda…"
                    : locationText || "Xaritani surib manzilni belgilang"}
                </span>

                <button
                  type="button"
                  mix={[
                    u.appearance(),
                    u.cursor("pointer"),
                    u.center(),
                    u.is("full"),
                    u.p(3.5, 4),
                    u.rounded("full"),
                    u.border("none"),
                    u.bg("#141416"),
                    u.fg("#ffffff"),
                    u.fontSize("16px"),
                    u.weight("semibold"),
                    u.active(u.scale(0.98)),
                    u.transition("transform", { duration: 140 }),
                    on<HTMLButtonElement>("click", confirmLocation),
                  ]}
                >
                  Tanlash
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  },
);
