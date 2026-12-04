"use client";

import React from "react";

function isDirectVideoFile(url = "") {
  return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url);
}

function resolveEmbedSrc(video) {
  if (video?.url) return video.url;
  const raw = video?.originalUrl || "";
  if (!raw) return "";

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    );
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    if (host.includes("youtube.com") && parsed.pathname.startsWith("/shorts/")) {
      const id = parsed.pathname.replace("/shorts/", "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : raw;
    }

    if (host === "youtu.be") {
      const id = parsed.pathname.replace("/", "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : raw;
    }

    if (host.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : raw;
    }

    if (host.includes("vimeo.com")) {
      const segments = parsed.pathname.split("/").filter(Boolean);
      const id = segments[segments.length - 1];
      return id ? `https://player.vimeo.com/video/${id}` : raw;
    }

    return raw;
  } catch {
    return raw;
  }
}

export default function VideoPreview({
  page,
  videos,
  portfolioData,
  home = false,
  isHome = false,
  primaryColor,
  blockColor,
  textColor,
  styles,
  emptyMessage = "No hay videos agregados aún.",
  className = "",
}) {
  const isHomeView = Boolean(home || isHome);
  const sourceList = Array.isArray(videos)
    ? videos
    : Array.isArray(page?.items)
    ? page.items
    : [];

  const visibleVideos = sourceList.filter((video) => {
    if (!video || video.isActive === false) return false;
    if (isHomeView) return Boolean(video.isFeatured);
    return true;
  });

  if (visibleVideos.length === 0) {
    if (isHomeView) return null;
    return (
      <p className="text-xs text-center italic opacity-50 py-6">
        {emptyMessage}
      </p>
    );
  }

  const templateCardStyle =
    styles?.imageCard || styles?.card || "rounded-2xl bg-white";
  const templateShadowStyle = styles?.shadow || "shadow-xs";
  const mainColor =
    primaryColor || portfolioData?.colors?.primaryColor || undefined;

  return (
    <div className={`space-y-4 ${className}`}>
      {visibleVideos.map((video) => {
        const isVertical = video.format === "vertical";
        const isTikTok = video.platform === "tiktok";
        const directSource = video.originalUrl || video.url || "";
        const isDirectFile =
          video.platform === "custom" || isDirectVideoFile(directSource);
        const embedSrc = resolveEmbedSrc(video);

        return (
          <article
            key={video.id}
            style={{
              backgroundColor: blockColor || mainColor || undefined,
              color: textColor || undefined,
            }}
            className={`overflow-hidden transition-all duration-200 ${templateCardStyle} ${templateShadowStyle} ${
              isVertical ? "w-full max-w-[280px] mx-auto" : "w-full"
            }`}
          >
            <div
              style={{
                backgroundColor: mainColor || undefined,
              }}
              className={`relative w-full overflow-hidden ${
                mainColor ? "" : "bg-black"
              } ${isVertical ? "aspect-[9/16]" : "aspect-video"}`}
            >
              {isDirectFile ? (
                <video
                  src={directSource}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              ) : (
                <iframe
                  src={embedSrc}
                  title={video.title || "Video"}
                  frameBorder="0"
                  scrolling="no"
                  className={`w-full h-full border-0 outline-none ${
                    isTikTok ? "scale-[1.015] origin-center" : ""
                  }`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                />
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}