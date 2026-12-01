"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

function isAdminRoute() {
  if (typeof window === "undefined") return false;
  return window.location.pathname.includes("/admin");
}

export default function ImageLightbox({ image, fallbackAlt = "Detalle", onClose }) {
  const pathname = usePathname();
  const isAdmin = Boolean(pathname?.includes("/admin")) || isAdminRoute();

  if (typeof document === "undefined" || !image || isAdmin) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{ zIndex: 9999 }}
      className="fixed inset-0 w-screen h-screen bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Cerrar imagen"
        className="fixed top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-xl cursor-pointer transition-colors"
      >
        ✕
      </button>

      <img
        src={image.url}
        alt={image.title || fallbackAlt}
        onClick={(e) => e.stopPropagation()}
        className="max-w-full max-h-[90vh] w-auto h-auto object-contain rounded-lg shadow-2xl"
      />
    </div>,
    document.body
  );
}