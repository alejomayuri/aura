import React, { useState, useRef } from "react";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import { GalleryItem } from "@/app/components/AdminFormsComponents/typeImage/GalleryItem";
import DeleteButton from "../ui/DeleteButton";
import DragIcon from "../ui/DragIcon";

const LAYOUT_OPTIONS = [
  {
    id: "column",
    name: "Columna",
    icon: (
      <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <rect x="3" y="1" width="18" height="10" rx="1" strokeWidth="1" />
        <rect x="3" y="13" width="18" height="10" rx="1" strokeWidth="1" />
      </svg>
    ),
  },
  {
    id: "row",
    name: "Fila",
    icon: (
      <svg className="w-16 h-9" fill="none" viewBox="0 0 44 24" stroke="currentColor">
        <rect x="1.5" y="7" width="12" height="12" rx="1" strokeWidth="1" />
        <rect x="16" y="7" width="12" height="12" rx="1" strokeWidth="1" />
        <rect x="30.5" y="7" width="12" height="12" rx="1" strokeWidth="1" />
      </svg>
    ),
  },
  {
    id: "carousel",
    name: "Carrusel",
    icon: (
      <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <rect x="3" y="1" width="18" height="15" rx="1" strokeWidth="1" />
        <line x1="2" y1="21" x2="22" y2="21" strokeWidth="1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "grid",
    name: "Grid",
    icon: (
      <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <rect x="3" y="3" width="10" height="10" rx="1.5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="14" y="3" width="7" height="6" rx="1.5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="14" y="10.5" width="7" height="10.5" rx="1.5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="3" y="14" width="10" height="7" rx="1.5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function GalleryCard({
  gal,
  handleSaveGalleriesOrder,
  handleUpdateGalleryTitle,
  handleToggleGalleryActive,
  handleDeleteGallery,
  handleReorderItems,
  handleSaveItemsOrder,
  handleToggleItemActive,
  handleDeleteItem,
  handleUpdateItemTitle,
  handleSelectLayout,
  setModalGalleryId,
  setModalTempFile,
  setModalTempPreview,
  deleteGalleryUid,
  setDeleteGalleryUid,
  deleteItemTarget,
  setDeleteItemTarget,
  savingItemId,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingTitle, setEditingTitle] = useState(gal.title);
  const [activeTab, setActiveTab] = useState("images");

  const isSubmittingTitleRef = useRef(false);

  const isGalleryActive = gal.isActive !== false;
  const isGalleryDeleteOpen = deleteGalleryUid === gal.id;
  const currentLayout = gal.layout || "grid";

  const onTitleSubmit = async () => {
    if (!isEditing || isSubmittingTitleRef.current) return;
    isSubmittingTitleRef.current = true;
    setIsEditing(false);

    const trimmedTitle = editingTitle.trim();
    try {
      if (trimmedTitle && trimmedTitle !== gal.title) {
        await handleUpdateGalleryTitle(gal.id, trimmedTitle);
      } else {
        setEditingTitle(gal.title);
      }
    } finally {
      isSubmittingTitleRef.current = false;
    }
  };

  const tabButtonClasses = (tabName) => `
    px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors cursor-pointer
    ${
      activeTab === tabName
        ? "bg-[#ededed] text-black border-b-2 border-black"
        : "text-slate-600"
    }
  `;

  return (
    <Reorder.Item
      key={gal.id}
      value={gal}
      onDragEnd={handleSaveGalleriesOrder}
      className="list-none relative"
    >
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="bg-white border border-slate-300 rounded-xl cursor-grab active:cursor-grabbing shadow-sm overflow-hidden"
      >
        <div className="p-4 space-y-4">
          {/* Cabecera de la galería */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <div className="flex items-center gap-2.5 flex-1 overflow-hidden">
              <DragIcon />

              <div className="flex-1 overflow-hidden">
                {isEditing ? (
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={onTitleSubmit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        onTitleSubmit();
                      }
                      if (e.key === "Escape") {
                        setEditingTitle(gal.title);
                        setIsEditing(false);
                      }
                    }}
                    autoFocus
                    className="w-full bg-white border-none outline-none focus:outline-none focus:ring-0 px-0 py-0 text-base font-medium text-slate-900 shadow-none rounded-none"
                  />
                ) : (
                  <div
                    onClick={() => {
                      isSubmittingTitleRef.current = false;
                      setEditingTitle(gal.title);
                      setIsEditing(true);
                    }}
                    className="group cursor-pointer flex items-center gap-1.5"
                  >
                    <h3 className="text-base font-medium text-slate-950 tracking-wide group-hover:text-purple-700 transition-colors truncate">
                      {gal.title}
                    </h3>
                    <svg
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-700 transition-colors shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>

            {/* Acciones */}
            <div
              className={`flex items-center gap-3 shrink-0 transition-opacity duration-200 ${
                isHovered || isGalleryDeleteOpen
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setModalGalleryId(gal.id);
                  if (typeof setModalTempFile === "function") setModalTempFile(null);
                  if (typeof setModalTempPreview === "function") setModalTempPreview(null);
                  setDeleteGalleryUid(null);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer shadow-sm bg-black text-white hover:bg-slate-800"
              >
                + Añadir Imagen
              </button>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGalleryActive}
                  onChange={() =>
                    handleToggleGalleryActive(gal.id, isGalleryActive)
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600" />
              </label>

              <DeleteButton
                isOpen={isGalleryDeleteOpen}
                onClick={() =>
                  setDeleteGalleryUid(isGalleryDeleteOpen ? null : gal.id)
                }
              />
            </div>
          </div>

          <AnimatePresence>
            {isGalleryDeleteOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden bg-rose-50/50 border border-rose-100 rounded-xl p-4 space-y-3"
              >
                <span className="text-xs font-semibold text-rose-900 block">
                  ¿Eliminar esta galería completa?
                </span>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteGalleryUid(null)}
                    className="bg-white text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGallery(gal.id)}
                    className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Sí, eliminar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="border-b border-slate-100">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={tabButtonClasses("images")}
                onClick={() => setActiveTab("images")}
              >
                Imágenes
              </button>
              <button
                type="button"
                className={tabButtonClasses("layouts")}
                onClick={() => setActiveTab("layouts")}
              >
                Layouts
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "images" && (
              <motion.div
                key="images_view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {gal.items && gal.items.length > 0 ? (
                  <Reorder.Group
                    axis="y"
                    values={gal.items}
                    onReorder={(newOrder) => handleReorderItems(gal.id, newOrder)}
                    className="space-y-2 pt-1"
                  >
                    {gal.items.map((item) => {
                      const isItemDeleteOpen =
                        deleteItemTarget?.galleryId === gal.id &&
                        deleteItemTarget?.itemId === item.id;
                      const isItemActive = item.isActive !== false;
                      const isThisItemSaving = savingItemId === item.id;

                      return (
                        <GalleryItem
                          key={item.id}
                          item={item}
                          galleryId={gal.id}
                          isItemActive={isItemActive}
                          isItemDeleteOpen={isItemDeleteOpen}
                          isThisItemSaving={isThisItemSaving}
                          handleSaveItemsOrder={handleSaveItemsOrder}
                          handleToggleItemActive={handleToggleItemActive}
                          setDeleteItemTarget={setDeleteItemTarget}
                          handleDeleteItem={handleDeleteItem}
                          handleUpdateItemTitle={handleUpdateItemTitle}
                        />
                      );
                    })}
                  </Reorder.Group>
                ) : (
                  <p className="text-xs text-slate-400 italic text-center py-3">
                    No hay imágenes en esta galería todavía.
                  </p>
                )}
              </motion.div>
            )}

            {activeTab === "layouts" && (
              <motion.div
                key="layouts_view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="pt-2"
              >
                <div className="grid grid-cols-4 gap-3">
                  {LAYOUT_OPTIONS.map((option) => {
                    const isSelected = currentLayout === option.id;

                    return (
                      <div
                        key={option.id}
                        onClick={() =>
                          handleSelectLayout && handleSelectLayout(gal.id, option.id)
                        }
                        className={`border-2 rounded-xl p-3 flex flex-col items-center gap-2.5 cursor-pointer transition-all text-center group ${
                          isSelected
                            ? "border-black text-black"
                            : "border-slate-200 text-slate-500"
                        }`}
                      >
                        <div className="h-11 w-full flex items-center justify-center transition-colors overflow-hidden">
                          {option.icon}
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            isSelected
                              ? "text-black font-semibold"
                              : "text-slate-800 group-hover:text-black"
                          }`}
                        >
                          {option.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Reorder.Item>
  );
}