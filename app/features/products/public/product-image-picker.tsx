import * as u from "@sdxc/u";
import { clientEntry, on, type Handle } from "remix/component";

interface ProductImagePickerProps {
  formId: string;
  initialImages?: Array<{ id: string; url: string }>;
  galleryUrl?: string;
}

interface ImageSlot {
  id: number;
  existingId?: string;
  file?: File;
  url: string | null;
  progress: number;
  loading: boolean;
}

const PREVIEW_LIMIT = 4;

export const ProductImagePicker = clientEntry(
  import.meta.url,
  function ProductImagePicker(handle: Handle<ProductImagePickerProps>) {
    let nextSlotId = 1;
    let slots: ImageSlot[] = (handle.props.initialImages ?? []).map((img) => ({
      id: nextSlotId++,
      existingId: img.id,
      url: img.url,
      progress: 100,
      loading: false,
    }));
    let removedImageIds: string[] = [];
    let activeIndex = 0;
    let showAllGallery = false;
    let selectMode = false;
    let selectedIds = new Set<number>();
    let activeReaders: FileReader[] = [];

    const syncInputFiles = () => {
      const input = document.getElementById(
        "product-images",
      ) as HTMLInputElement | null;
      if (!input || typeof DataTransfer === "undefined") return;
      const dt = new DataTransfer();
      for (const slot of slots) {
        if (slot.file) {
          dt.items.add(slot.file);
        }
      }
      input.files = dt.files;
    };

    const deleteSelected = () => {
      if (selectedIds.size === 0) return;
      for (const slot of slots) {
        if (selectedIds.has(slot.id) && slot.existingId) {
          removedImageIds.push(slot.existingId);
        }
      }
      slots = slots.filter((slot) => !selectedIds.has(slot.id));
      selectedIds = new Set();
      selectMode = false;
      if (activeIndex >= slots.length) {
        activeIndex = Math.max(0, slots.length - 1);
      }
      syncInputFiles();
      if (slots.length === 0) {
        closeGallery();
      } else {
        handle.update();
      }
    };

    handle.queueTask((signal) => {
      const onPopState = () => {
        const isGalleryUrl = window.location.pathname.endsWith("/rasmlar");
        if (showAllGallery !== isGalleryUrl) {
          showAllGallery = isGalleryUrl;
          handle.update();
        }
      };

      window.addEventListener("popstate", onPopState, { signal });
    });

    const openGallery = () => {
      if (showAllGallery) return;
      showAllGallery = true;
      window.history.pushState(
        { gallery: true },
        "",
        handle.props.galleryUrl ?? "/mahsulotlar/yangi/rasmlar",
      );
      handle.update();
    };

    const closeGallery = () => {
      if (!showAllGallery) return;
      if (window.location.pathname.endsWith("/rasmlar")) {
        window.history.back();
      } else {
        showAllGallery = false;
        handle.update();
      }
    };

    const abortReaders = () => {
      for (const reader of activeReaders) {
        reader.abort();
      }
      activeReaders = [];
    };

    const handleFileChange = (event: Event) => {
      const input = event.currentTarget as HTMLInputElement;
      const files = input.files;
      if (!files || files.length === 0) return;

      abortReaders();

      const picked = Array.from(files);
      const keptExisting = slots.filter((slot) => Boolean(slot.existingId));
      const newSlots: ImageSlot[] = picked.map((file) => ({
        id: nextSlotId++,
        file,
        url: null,
        progress: 0,
        loading: true,
      }));
      slots = [...keptExisting, ...newSlots];
      activeIndex = keptExisting.length;
      showAllGallery = false;
      selectMode = false;
      selectedIds = new Set();
      handle.update();

      newSlots.forEach((slotRef, idx) => {
        const file = picked[idx];
        if (!file) return;
        const reader = new FileReader();
        activeReaders.push(reader);

        reader.onprogress = (e) => {
          if (e.lengthComputable && e.total > 0) {
            slotRef.progress = Math.min(
              99,
              Math.round((e.loaded / e.total) * 100),
            );
            handle.update();
          }
        };

        reader.onload = () => {
          slotRef.url =
            typeof reader.result === "string" ? reader.result : null;
          slotRef.progress = 100;
          slotRef.loading = false;
          handle.update();
        };

        reader.onerror = () => {
          slotRef.loading = false;
          slotRef.progress = 0;
          handle.update();
        };

        reader.readAsDataURL(file);
      });
    };

    const mainCircumference = 2 * Math.PI * 38;
    const thumbCircumference = 2 * Math.PI * 20;

    return () => {
      const { formId } = handle.props;
      const activeSlot = slots[activeIndex] ?? slots[0];
      const anyLoading = slots.some((slot) => slot.loading);
      const avgProgress =
        slots.length > 0
          ? Math.round(
              slots.reduce((sum, slot) => sum + slot.progress, 0) /
                slots.length,
            )
          : 0;

      const pillLabel = anyLoading
        ? `Yuklanmoqda… ${avgProgress}%`
        : slots.length > 1
          ? `${slots.length} ta rasm`
          : slots.length === 1
            ? "Rasmni o‘zgartirish"
            : "Rasm qo‘shish";

      const mainOffset =
        mainCircumference * (1 - (activeSlot?.progress ?? 0) / 100);
      const visiblePreviews = slots.slice(0, PREVIEW_LIMIT);
      const hasMore = slots.length > PREVIEW_LIMIT;

      return (
        <div mix={[u.vstack({ gap: 3, align: "center" }), u.is("full")]}>
          {removedImageIds.map((removedId) => (
            <input
              key={removedId}
              type="hidden"
              name="removeImageIds"
              value={removedId}
              form={formId}
            />
          ))}
          <label
            for="product-images"
            mix={[
              u.relative(),
              u.vstack({ align: "center" }),
              u.is("full"),
              u.cursor("pointer"),
              u.userSelect("none"),
              u.active(u.scale(0.96)),
              u.transition("transform", { duration: 140 }),
            ]}
          >
            <input
              id="product-images"
              type="file"
              name="images"
              accept="image/*"
              multiple
              form={formId}
              mix={[
                u.absolute(),
                u.is("1px"),
                u.bs("1px"),
                u.opacity(0),
                u.overflow("hidden"),
                u.pointerEvents("none"),
                on<HTMLInputElement>("change", handleFileChange),
              ]}
            />

            <div
              mix={[
                u.relative(),
                u.center(),
                u.is("84px"),
                u.bs("84px"),
                u.rounded("16px"),
                u.overflow("hidden"),
                u.bg({
                  image: "linear-gradient(180deg, #dcdce1 0%, #c7c7cc 100%)",
                }),
                u.shadow("inset 0 1px 0 rgba(255, 255, 255, 0.75)"),
              ]}
            >
              {activeSlot?.url ? (
                <img
                  src={activeSlot.url}
                  alt="Tanlangan mahsulot rasmi"
                  mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                />
              ) : (
                <svg
                  width={40}
                  height={40}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="4.5"
                    width="18"
                    height="15"
                    rx="3.5"
                    fill="#ffffff"
                  />
                  <circle cx="8.75" cy="9.5" r="1.6" fill="#c7c7cc" />
                  <path
                    d="M5.5 17.2 10.2 12.2a1.2 1.2 0 0 1 1.75 0l2.15 2.25 1.45-1.55a1.2 1.2 0 0 1 1.75 0L19.5 15.3v1.9a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-.8-1.8Z"
                    fill="#c7c7cc"
                  />
                </svg>
              )}

              {activeSlot?.loading ? (
                <div
                  mix={[
                    u.absolute(),
                    u.inset(0),
                    u.center(),
                    u.bg("rgba(20, 20, 22, 0.42)"),
                    u.backdropBlur("sm"),
                  ]}
                >
                  <svg
                    width={84}
                    height={84}
                    viewBox="0 0 84 84"
                    fill="none"
                    aria-hidden="true"
                    mix={[u.rotate("-90deg")]}
                  >
                    <circle
                      cx="42"
                      cy="42"
                      r="38"
                      stroke="rgba(255, 255, 255, 0.25)"
                      stroke-width="4"
                    />
                    <circle
                      cx="42"
                      cy="42"
                      r="38"
                      stroke="#ffffff"
                      stroke-width="4"
                      stroke-linecap="round"
                      stroke-dasharray={String(mainCircumference)}
                      stroke-dashoffset={String(mainOffset)}
                    />
                  </svg>
                </div>
              ) : null}
            </div>

            <div
              mix={[
                u.relative(),
                u.z(2),
                u.mbs("-14px"),
                u.center(),
                u.p(1.5, 4),
                u.rounded("full"),
                u.bg("rgba(244, 244, 248, 0.82)"),
                u.backdropBlur("md"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.shadow(
                  "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                ),
              ]}
            >
              <span
                mix={[
                  u.fontSize("15px"),
                  u.weight("semibold"),
                  u.tracking("-0.015em"),
                  u.fg("#141416"),
                ]}
              >
                {pillLabel}
              </span>
            </div>
          </label>

          {visiblePreviews.length > 0 ? (
            <div
              mix={[
                u.hstack({ gap: 2, justify: "center", align: "center" }),
                u.is("full"),
              ]}
            >
              {visiblePreviews.map((slot, index) => {
                const isSelected = index === activeIndex;
                const thumbOffset =
                  thumbCircumference * (1 - slot.progress / 100);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    aria-label={`${index + 1}-rasmni ko‘rish`}
                    mix={[
                      u.appearance(),
                      u.p(0),
                      u.cursor("pointer"),
                      u.relative(),
                      u.center(),
                      u.is("52px"),
                      u.bs("52px"),
                      u.rounded("12px"),
                      u.overflow("hidden"),
                      u.bg("#f2f2f7"),
                      u.if(isSelected, [
                        u.border({ width: 2, color: "#141416" }),
                      ]),
                      u.if(!isSelected, [
                        u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                      ]),
                      u.active(u.scale(0.94)),
                      u.transition("transform", { duration: 140 }),
                      on<HTMLButtonElement>("click", () => {
                        activeIndex = index;
                        handle.update();
                      }),
                    ]}
                  >
                    {slot.url ? (
                      <img
                        src={slot.url}
                        alt={`Rasm ${index + 1}`}
                        mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                      />
                    ) : null}

                    {slot.loading ? (
                      <div
                        mix={[
                          u.absolute(),
                          u.inset(0),
                          u.center(),
                          u.bg("rgba(20, 20, 22, 0.36)"),
                        ]}
                      >
                        <svg
                          width={46}
                          height={46}
                          viewBox="0 0 46 46"
                          fill="none"
                          aria-hidden="true"
                          mix={[u.rotate("-90deg")]}
                        >
                          <circle
                            cx="23"
                            cy="23"
                            r="20"
                            stroke="rgba(255, 255, 255, 0.25)"
                            stroke-width="3"
                          />
                          <circle
                            cx="23"
                            cy="23"
                            r="20"
                            stroke="#ffffff"
                            stroke-width="3"
                            stroke-linecap="round"
                            stroke-dasharray={String(thumbCircumference)}
                            stroke-dashoffset={String(thumbOffset)}
                          />
                        </svg>
                      </div>
                    ) : null}
                  </button>
                );
              })}

              {hasMore ? (
                <button
                  type="button"
                  aria-label="Barcha rasmlarni ko‘rish"
                  mix={[
                    u.appearance(),
                    u.p(0),
                    u.cursor("pointer"),
                    u.center(),
                    u.is("52px"),
                    u.bs("52px"),
                    u.rounded("12px"),
                    u.bg("rgba(244, 244, 248, 0.82)"),
                    u.backdropBlur("md"),
                    u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                    u.shadow(
                      "0 4px 12px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                    ),
                    u.fg("#141416"),
                    u.fontSize("18px"),
                    u.weight("semibold"),
                    u.tracking("0.06em"),
                    u.active(u.scale(0.94)),
                    u.transition("transform", { duration: 140 }),
                    on<HTMLButtonElement>("click", () => {
                      openGallery();
                    }),
                  ]}
                >
                  •••
                </button>
              ) : null}
            </div>
          ) : null}

          {showAllGallery ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Barcha rasmlar"
              mix={[
                u.fixed(),
                u.inset(0),
                u.z(50),
                u.vstack({ align: "center" }),
                u.bg("#ffffff"),
                u.overflow("auto"),
                u.boxSizing("border-box"),
              ]}
            >
              <div
                mix={[
                  u.vstack({ gap: 5 }),
                  u.is("full"),
                  u.maxIs("440px"),
                  u.pi(4),
                  u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
                  u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
                  u.boxSizing("border-box"),
                ]}
              >
                <div
                  mix={[
                    u.grid(),
                    u.gridTemplate({ columns: "auto 1fr auto" }),
                    u.place({ items: "center" }),
                    u.is("full"),
                  ]}
                >
                  <button
                    type="button"
                    aria-label="Orqaga"
                    mix={[
                      u.appearance(),
                      u.cursor("pointer"),
                      u.center(),
                      u.is("44px"),
                      u.bs("44px"),
                      u.rounded("full"),
                      u.bg("rgba(244, 244, 248, 0.82)"),
                      u.backdropBlur("md"),
                      u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                      u.shadow(
                        "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                      ),
                      u.active(u.scale(0.94)),
                      u.transition("transform", { duration: 140 }),
                      on<HTMLButtonElement>("click", () => {
                        selectMode = false;
                        selectedIds = new Set();
                        closeGallery();
                      }),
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

                  <span
                    mix={[
                      u.fontSize("16px"),
                      u.weight("semibold"),
                      u.tracking("-0.015em"),
                      u.fg("#141416"),
                    ]}
                  >
                    {selectMode && selectedIds.size > 0
                      ? `${selectedIds.size} ta tanlandi`
                      : `Barcha rasmlar (${slots.length})`}
                  </span>

                  <button
                    type="button"
                    mix={[
                      u.appearance(),
                      u.cursor("pointer"),
                      u.center(),
                      u.p(2, 3.5),
                      u.rounded("full"),
                      u.bg("rgba(244, 244, 248, 0.82)"),
                      u.backdropBlur("md"),
                      u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                      u.shadow(
                        "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                      ),
                      u.fg("#141416"),
                      u.fontSize("14px"),
                      u.weight("semibold"),
                      u.active(u.scale(0.94)),
                      u.transition("transform", { duration: 140 }),
                      on<HTMLButtonElement>("click", () => {
                        selectMode = !selectMode;
                        selectedIds = new Set();
                        handle.update();
                      }),
                    ]}
                  >
                    {selectMode ? "Bekor" : "Tanlash"}
                  </button>
                </div>

                <div
                  mix={[
                    u.grid(),
                    u.gridTemplate({ columns: "repeat(2, minmax(0, 1fr))" }),
                    u.gap(3),
                    u.is("full"),
                  ]}
                >
                  {slots.map((slot, index) => {
                    const isChecked = selectedIds.has(slot.id);
                    const isActive = !selectMode && index === activeIndex;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-label={
                          selectMode
                            ? `${index + 1}-rasmni belgilash`
                            : `${index + 1}-rasmni tanlash`
                        }
                        mix={[
                          u.appearance(),
                          u.p(0),
                          u.cursor("pointer"),
                          u.relative(),
                          u.is("full"),
                          u.aspect("square"),
                          u.rounded("16px"),
                          u.overflow("hidden"),
                          u.bg("#f2f2f7"),
                          u.if(isChecked, [
                            u.border({ width: 2, color: "#007aff" }),
                          ]),
                          u.if(isActive, [
                            u.border({ width: 2, color: "#141416" }),
                          ]),
                          u.if(!isChecked && !isActive, [
                            u.border({
                              width: 1,
                              color: "rgba(0, 0, 0, 0.08)",
                            }),
                          ]),
                          u.active(u.scale(0.97)),
                          u.transition("transform", { duration: 140 }),
                          on<HTMLButtonElement>("click", () => {
                            if (selectMode) {
                              if (selectedIds.has(slot.id)) {
                                selectedIds.delete(slot.id);
                              } else {
                                selectedIds.add(slot.id);
                              }
                              handle.update();
                            } else {
                              activeIndex = index;
                              closeGallery();
                            }
                          }),
                        ]}
                      >
                        {slot.url ? (
                          <img
                            src={slot.url}
                            alt={`Rasm ${index + 1}`}
                            mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                          />
                        ) : null}

                        {selectMode ? (
                          <span
                            aria-hidden="true"
                            mix={[
                              u.absolute(),
                              u.insBottom(2.5),
                              u.insIe(2.5),
                              u.center(),
                              u.is("24px"),
                              u.bs("24px"),
                              u.rounded("full"),
                              u.if(isChecked, [
                                u.bg("#007aff"),
                                u.border({ width: 2, color: "#ffffff" }),
                                u.shadow("0 2px 6px rgba(0, 0, 0, 0.22)"),
                              ]),
                              u.if(!isChecked, [
                                u.bg("rgba(255, 255, 255, 0.55)"),
                                u.backdropBlur("sm"),
                                u.border({
                                  width: 2,
                                  color: "rgba(255, 255, 255, 0.95)",
                                }),
                                u.shadow("0 2px 6px rgba(0, 0, 0, 0.18)"),
                              ]),
                            ]}
                          >
                            {isChecked ? (
                              <svg
                                width={13}
                                height={13}
                                viewBox="0 0 14 14"
                                fill="none"
                              >
                                <path
                                  d="M3 7.2 5.7 10 11 4.2"
                                  stroke="#ffffff"
                                  stroke-width="2.2"
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                />
                              </svg>
                            ) : null}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {selectMode && selectedIds.size > 0 ? (
                  <div
                    mix={[
                      u.fixed(),
                      u.insBottom(
                        "calc(env(safe-area-inset-bottom, 0px) + 24px)",
                      ),
                      u.insIs(0),
                      u.insIe(0),
                      u.center(),
                      u.pointerEvents("none"),
                    ]}
                  >
                    <button
                      type="button"
                      mix={[
                        u.appearance(),
                        u.pointerEvents("auto"),
                        u.cursor("pointer"),
                        u.hstack({ gap: 2, align: "center" }),
                        u.p(3, 5),
                        u.rounded("full"),
                        u.bg("rgba(255, 245, 245, 0.92)"),
                        u.backdropBlur("md"),
                        u.border({
                          width: 1,
                          color: "rgba(255, 59, 48, 0.18)",
                        }),
                        u.shadow(
                          "0 8px 24px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                        ),
                        u.fg("#ff3b30"),
                        u.fontSize("15px"),
                        u.weight("semibold"),
                        u.active(u.scale(0.95)),
                        u.transition("transform", { duration: 140 }),
                        on<HTMLButtonElement>("click", () => {
                          deleteSelected();
                        }),
                      ]}
                    >
                      <svg
                        width={17}
                        height={17}
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-1 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 6"
                          stroke="#ff3b30"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                      <span>O‘chirish ({selectedIds.size})</span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      );
    };
  },
);
