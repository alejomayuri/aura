import { useState, useRef, useEffect } from "react";
import { Reorder } from "framer-motion";
import DragIcon from "@/app/components/AdminFormsComponents/ui/DragIcon";

export default function Social({
  linkItem,
  iconUrl,
  stableLinks,
  portfolioData,
  setPortfolioData,
  isConfirmingDelete,
  setDeleteConfirmUid,
  onDragEndSave,
  onSave,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef(null);
  const initialUrlRef = useRef(linkItem.url ?? "");
  const isFinishingRef = useRef(false);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      initialUrlRef.current = linkItem.url ?? "";
      inputRef.current.focus();
      const length = inputRef.current.value.length;
      inputRef.current.setSelectionRange(length, length);
    }
  }, [isEditing]);

  const handleFinishEditing = async () => {
    if (isFinishingRef.current) return;
    isFinishingRef.current = true;

    setIsEditing(false);

    const currentUrl = linkItem.url ?? "";
    if (currentUrl === initialUrlRef.current) {
      isFinishingRef.current = false;
      return;
    }

    initialUrlRef.current = currentUrl;

    if (onSave) {
      try {
        await onSave(portfolioData);
      } catch (error) {
        console.error("Error al guardar la URL en la base de datos:", error);
      } finally {
        isFinishingRef.current = false;
      }
    } else {
      isFinishingRef.current = false;
    }
  };

  const handleToggleEnable = async (e) => {
    const isChecked = e.target.checked;

    const updatedLinks = stableLinks.map((l) =>
      l.uid === linkItem.uid ? { ...l, enabled: isChecked } : l
    );

    const updatedData = { ...portfolioData, socialLinks: updatedLinks };

    setPortfolioData(updatedData);

    if (onSave) {
      try {
        await onSave(updatedData);
      } catch (error) {
        console.error(
          "Error al guardar el estado del switch en la base de datos:",
          error
        );
      }
    }
  };

  const ConfirmAndRemove = async () => {
    const updatedLinks = stableLinks.filter((l) => l.uid !== linkItem.uid);
    const updatedData = { ...portfolioData, socialLinks: updatedLinks };
    setPortfolioData(updatedData);

    if (onSave) {
      try {
        await onSave(updatedData);
      } catch (error) {
        console.error("Error al eliminar el enlace en la base de datos:", error);
      }
    }
    setDeleteConfirmUid(null);
  };

  const sharedClasses =
    "w-full bg-transparent border-none text-sm text-slate-900 focus:outline-none py-1 truncate";

  return (
    <Reorder.Item
      key={linkItem.uid}
      value={linkItem}
      onDragEnd={() => {
        if (typeof onDragEndSave === "function") {
          onDragEndSave();
        }
      }}
      whileDrag={{
        boxShadow:
          "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
        zIndex: 50,
      }}
      className="flex items-center gap-3 bg-white rounded-xl px-3.5 py-3 shadow-sm border border-slate-300 cursor-grab active:cursor-grabbing relative select-none"
    >
      <DragIcon />

      <div className="w-9 h-9 flex items-center justify-center pointer-events-none">
        <img
          src={iconUrl}
          alt="Ícono red social"
          className="w-5 h-5 text-slate-900"
        />
      </div>

      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={linkItem.url}
          onChange={(e) => {
            const updatedLinks = stableLinks.map((l) =>
              l.uid === linkItem.uid ? { ...l, url: e.target.value } : l
            );
            setPortfolioData({ ...portfolioData, socialLinks: updatedLinks });
          }}
          onBlur={handleFinishEditing}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          className={`${sharedClasses} cursor-pointer rounded px-1 transition-colors`}
        />
      ) : (
        <p
          onClick={() => setIsEditing(true)}
          className={`${sharedClasses} cursor-pointer rounded px-1 transition-colors`}
          title="Haz clic para editar"
        >
          {linkItem.url || (
            <span className="text-slate-400 italic">Escribe una URL...</span>
          )}
        </p>
      )}

      <label className="relative inline-flex items-center cursor-pointer shrink-0">
        <input
          type="checkbox"
          checked={linkItem.enabled ?? true}
          onChange={handleToggleEnable}
          className="sr-only peer"
        />
        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-700"></div>
      </label>

      {isConfirmingDelete ? (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={ConfirmAndRemove}
            className="bg-black hover:bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg transition font-medium cursor-pointer"
          >
            Remover
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirmUid(null)}
            className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-900 text-xs px-3 py-1.5 rounded-lg transition font-medium cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setDeleteConfirmUid(linkItem.uid)}
          className="text-slate-400 hover:text-rose-600 p-1.5 transition cursor-pointer shrink-0"
          title="Eliminar link"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      )}
    </Reorder.Item>
  );
}