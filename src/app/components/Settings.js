"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import Title from "./AdminFormsComponents/Title";
import {
  sendPasswordResetEmail,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  signOut,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  deleteDoc,
} from "firebase/firestore";
import { savePortfolioData } from "@/lib/db";

const RESERVED_SLUGS = [
  "admin",
  "login",
  "register",
  "signup",
  "dashboard",
  "api",
  "auth",
  "setup",
  "settings",
  "support",
  "help",
  "terms",
  "privacy",
];

function getBlockHopProps(delay = 0) {
  return {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.22, delay, ease: "easeOut" },
  };
}

export default function Settings({ user, portfolioData, setPortfolioData }) {
  const [name, setName] = useState(portfolioData?.name || "");
  const [userMessage, setUserMessage] = useState({ text: "", type: "" });
  const [savingUser, setSavingUser] = useState(false);

  const [resetMessage, setResetMessage] = useState({ text: "", type: "" });
  const [sendingReset, setSendingReset] = useState(false);

  const [slug, setSlug] = useState(portfolioData?.slug || "");
  const [slugMessage, setSlugMessage] = useState({ text: "", type: "" });
  const [savingSlug, setSavingSlug] = useState(false);
  const [upgradingPlan, setUpgradingPlan] = useState(false);
  const [planMessage, setPlanMessage] = useState({ text: "", type: "" });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const portfolioRef = useRef(portfolioData);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    portfolioRef.current = portfolioData;
  }, [portfolioData]);

  const planType = portfolioData?.plan || "gratis";

  const hasPasswordProvider = user?.providerData?.some(
    (provider) => provider.providerId === "password"
  );
  const isGoogleUser = user?.providerData?.some(
    (provider) => provider.providerId === "google.com"
  );

  // 1. Actualizar Nombre
  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (savingUser || !user?.uid) return;

    const trimmedName = name.trim();
    const currentName = (portfolioRef.current?.name || "").trim();

    if (trimmedName === currentName) {
      setName(currentName);
      return;
    }

    setUserMessage({ text: "", type: "" });
    setSavingUser(true);

    try {
      const updatedData = { ...portfolioRef.current, name: trimmedName };
      const success = await savePortfolioData(user.uid, updatedData);

      if (!isMountedRef.current) return;

      if (success) {
        portfolioRef.current = updatedData;
        setPortfolioData(updatedData);
        setName(trimmedName);
        setUserMessage({
          text: "¡Nombre actualizado con éxito!",
          type: "success",
        });
      } else {
        setUserMessage({
          text: "Error al guardar en la base de datos.",
          type: "error",
        });
      }
    } catch (error) {
      console.error(error);
      if (isMountedRef.current) {
        setUserMessage({
          text: "Error al actualizar el nombre.",
          type: "error",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setSavingUser(false);
      }
    }
  };

  // 2. Enviar correo de recuperación
  const handleSendPasswordReset = async () => {
    if (sendingReset || !user?.email) return;
    setResetMessage({ text: "", type: "" });
    setSendingReset(true);

    try {
      await sendPasswordResetEmail(auth, user.email);
      if (isMountedRef.current) {
        setResetMessage({
          text: "¡Correo enviado! Revisa tu bandeja de entrada para cambiar tu contraseña.",
          type: "success",
        });
      }
    } catch (error) {
      console.error(error);
      if (isMountedRef.current) {
        setResetMessage({
          text: "Error al enviar el correo de recuperación.",
          type: "error",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setSendingReset(false);
      }
    }
  };

  // Formatear slug mientras se escribe (sin .trim() para permitir escribir espacios -> guiones)
  const handleSlugChange = (e) => {
    const formattedSlug = e.target.value
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-_]/g, "")
      .replace(/-+/g, "-");

    setSlug(formattedSlug);
    if (slugMessage.text) setSlugMessage({ text: "", type: "" });
  };

  // 3. Actualizar Slug
  const handleSaveSlug = async (e) => {
    e.preventDefault();
    if (savingSlug || !user?.uid) return;
    setSlugMessage({ text: "", type: "" });

    const cleanSlug = slug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-_]/g, "")
      .replace(/^-+|-+$/g, "");

    if (!cleanSlug) {
      setSlugMessage({
        text: "Por favor escribe una URL para tu portfolio.",
        type: "error",
      });
      return;
    }

    if (cleanSlug.length < 3) {
      setSlugMessage({
        text: "La URL debe tener al menos 3 caracteres.",
        type: "error",
      });
      return;
    }

    if (RESERVED_SLUGS.includes(cleanSlug)) {
      setSlugMessage({
        text: "Esta palabra no puede ser utilizada como URL.",
        type: "error",
      });
      return;
    }

    const currentSlug = (portfolioRef.current?.slug || "").trim();
    if (cleanSlug === currentSlug) {
      setSlug(cleanSlug);
      return;
    }

    setSavingSlug(true);
    try {
      const portfoliosRef = collection(db, "portfolios");
      const q = query(portfoliosRef, where("slug", "==", cleanSlug));
      const querySnapshot = await getDocs(q);

      const isTaken = querySnapshot.docs.some(
        (docSnap) => docSnap.id !== user.uid
      );

      if (isTaken) {
        if (isMountedRef.current) {
          setSlugMessage({
            text: "Esta URL ya está en uso. Por favor elige otra.",
            type: "error",
          });
          setSavingSlug(false);
        }
        return;
      }

      const updatedData = { ...portfolioRef.current, slug: cleanSlug };
      const success = await savePortfolioData(user.uid, updatedData);

      if (!isMountedRef.current) return;

      if (success) {
        portfolioRef.current = updatedData;
        setPortfolioData(updatedData);
        setSlug(cleanSlug);
        setSlugMessage({
          text: "¡URL actualizada con éxito!",
          type: "success",
        });
      } else {
        setSlugMessage({
          text: "Error al guardar la URL.",
          type: "error",
        });
      }
    } catch (error) {
      console.error(error);
      if (isMountedRef.current) {
        setSlugMessage({
          text: "Ocurrió un error al verificar o guardar tu URL.",
          type: "error",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setSavingSlug(false);
      }
    }
  };

  // 4. Pasar a plan Pro
  const handleUpgradeToPro = async () => {
    if (upgradingPlan || !user?.uid || planType === "pro") return;
    setPlanMessage({ text: "", type: "" });
    setUpgradingPlan(true);

    try {
      const updatedData = { ...portfolioRef.current, plan: "pro" };
      const success = await savePortfolioData(user.uid, updatedData);

      if (!isMountedRef.current) return;

      if (success) {
        portfolioRef.current = updatedData;
        setPortfolioData(updatedData);
        setPlanMessage({
          text: "¡Felicidades! Ahora estás en el plan Pro.",
          type: "success",
        });
      } else {
        setPlanMessage({
          text: "No se pudo actualizar el plan.",
          type: "error",
        });
      }
    } catch (error) {
      console.error(error);
      if (isMountedRef.current) {
        setPlanMessage({
          text: "Hubo un error al actualizar el plan.",
          type: "error",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setUpgradingPlan(false);
      }
    }
  };

  // 5. Borrar cuenta y datos en Firestore
  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deletingAccount || !user?.uid) return;
    setDeleteError("");
    setDeletingAccount(true);

    try {
      if (hasPasswordProvider) {
        const credential = EmailAuthProvider.credential(
          user.email,
          deletePassword
        );
        await reauthenticateWithCredential(user, credential);
      } else if (isGoogleUser) {
        const provider = new GoogleAuthProvider();
        await reauthenticateWithPopup(user, provider);
      }

      const userDocRef = doc(db, "portfolios", user.uid);
      await deleteDoc(userDocRef);

      await deleteUser(user);
      await signOut(auth);
    } catch (error) {
      console.error(error);
      if (!isMountedRef.current) return;

      if (
        error.code === "auth/wrong-password" ||
        error.code === "auth/invalid-credential"
      ) {
        setDeleteError("Contraseña incorrecta.");
      } else if (error.code === "auth/popup-closed-by-user") {
        setDeleteError(
          "Se cerró la ventana de verificación de Google antes de confirmar."
        );
      } else if (error.code === "auth/requires-recent-login") {
        setDeleteError(
          "Por seguridad, cierra sesión y vuelve a iniciar antes de eliminar tu cuenta."
        );
      } else {
        setDeleteError(
          "Ocurrió un error al eliminar la cuenta. Intenta cerrar sesión y volver a entrar."
        );
      }
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-transparent border-none rounded-2xl p-6 space-y-6 text-slate-900 font-['Poppins']">
      <Title title="Configuración" />

      {/* SECCIÓN 1: USUARIO */}
      <motion.section
        {...getBlockHopProps(0)}
        className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4"
      >
        <div className="flex flex-col gap-2 justify-between">
          <h2 className="text-base font-medium text-slate-950 tracking-wide truncate">
            Usuario
          </h2>
          <p className="text-xs text-slate-500">
            Gestiona tu información personal.
          </p>
        </div>

        <div className="space-y-4 pt-2">
          <form onSubmit={handleSaveUser} className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Nombre</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (userMessage.text) setUserMessage({ text: "", type: "" });
                }}
                placeholder="Ej. Juan Pérez"
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-black"
              />
              <button
                type="submit"
                disabled={savingUser || name.trim() === (portfolioData?.name || "").trim()}
                className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                {savingUser ? "Guardando..." : "Actualizar"}
              </button>
            </div>
            {userMessage.text && (
              <p
                className={`text-xs font-medium ${
                  userMessage.type === "success"
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}
              >
                {userMessage.text}
              </p>
            )}
          </form>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 cursor-not-allowed select-none"
            />
          </div>
        </div>
      </motion.section>

      {/* SECCIÓN 2: DATA Y PRIVACIDAD */}
      <motion.section
        {...getBlockHopProps(0.05)}
        className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
      >
        <div className="flex flex-col gap-2 justify-between">
          <h2 className="text-base font-medium text-slate-950 tracking-wide truncate">
            Data y privacidad
          </h2>
          <p className="text-xs text-slate-500">
            {hasPasswordProvider
              ? "Envía un enlace a tu correo electrónico para cambiar tu contraseña de forma segura."
              : "Tu cuenta está vinculada con Google. Gestionas tu seguridad directamente desde tu cuenta de Google."}
          </p>
        </div>

        {hasPasswordProvider && (
          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleSendPasswordReset}
              disabled={sendingReset}
              className="px-4 py-2.5 bg-black hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              {sendingReset
                ? "Enviando correo..."
                : "Enviar enlace de cambio de contraseña"}
            </button>

            {resetMessage.text && (
              <p
                className={`text-xs font-medium ${
                  resetMessage.type === "success"
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}
              >
                {resetMessage.text}
              </p>
            )}
          </div>
        )}
      </motion.section>

      {/* SECCIÓN 3: GESTIÓN DE LA CUENTA */}
      <motion.section
        {...getBlockHopProps(0.1)}
        className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-6"
      >
        <div className="flex flex-col gap-2 justify-between">
          <h2 className="text-base font-medium text-slate-950 tracking-wide truncate">
            Gestión de la cuenta
          </h2>
          <p className="text-xs text-slate-500">
            Administra tu información de cuenta y preferencias.
          </p>
        </div>

        <form
          onSubmit={handleSaveSlug}
          className="space-y-3 pb-6 border-b border-slate-100"
        >
          <label className="text-sm font-medium text-slate-700">
            Nombre de usuario (Slug)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-slate-400">
                lightjaus.com/
              </span>
              <input
                required
                maxLength={30}
                value={slug}
                onChange={handleSlugChange}
                className="w-full pl-28 pr-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-black"
              />
            </div>
            <button
              type="submit"
              disabled={savingSlug || slug.trim() === (portfolioData?.slug || "").trim()}
              className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              {savingSlug ? "Guardando..." : "Actualizar"}
            </button>
          </div>
          {slugMessage.text && (
            <p
              className={`text-xs font-medium ${
                slugMessage.type === "success"
                  ? "text-emerald-600"
                  : "text-rose-600"
              }`}
            >
              {slugMessage.text}
            </p>
          )}
        </form>

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Plan actual
              </p>
              <p className="text-base font-bold text-slate-900 capitalize mt-0.5">
                {planType}
              </p>
            </div>
            {planType !== "pro" ? (
              <button
                type="button"
                onClick={handleUpgradeToPro}
                disabled={upgradingPlan}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {upgradingPlan ? "Procesando..." : "Pasarme a plan Pro 🚀"}
              </button>
            ) : (
              <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-bold">
                Plan Pro Activo ✨
              </span>
            )}
          </div>
          {planMessage.text && (
            <p
              className={`text-xs font-medium ${
                planMessage.type === "success"
                  ? "text-emerald-600"
                  : "text-rose-600"
              }`}
            >
              {planMessage.text}
            </p>
          )}
        </div>
      </motion.section>

      {/* SECCIÓN 4: BORRAR LA CUENTA */}
      <motion.section
        {...getBlockHopProps(0.15)}
        className="bg-rose-50/50 p-6 rounded-2xl border border-rose-200/60 space-y-4"
      >
        <h2 className="text-base font-bold text-rose-900">Zona de peligro</h2>
        <p className="text-xs text-rose-700/80">
          Una vez que borres tu cuenta, no hay vuelta atrás. Por favor, tenlo
          por seguro.
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Borrar cuenta
          </button>
        </div>
      </motion.section>

      {/* Modal de confirmación renderizado con Portal */}
      {showDeleteModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 w-screen h-screen bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 font-['Poppins']">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200">
              <h3 className="text-lg font-bold text-rose-900">
                ¿Estás completamente seguro?
              </h3>
              <p className="text-sm text-slate-600">
                {hasPasswordProvider
                  ? "Esta acción eliminará permanentemente tu portfolio, páginas y datos de Firebase. Ingresa tu contraseña actual para confirmar:"
                  : "Esta acción eliminará permanentemente tu portfolio, páginas y datos de Firebase. Se abrirá una ventana de Google para confirmar tu identidad:"}
              </p>

              <form onSubmit={handleDeleteAccount} className="space-y-4">
                {hasPasswordProvider && (
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Tu contraseña actual"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-rose-500"
                  />
                )}

                {deleteError && (
                  <p className="text-xs font-medium text-rose-600">
                    {deleteError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeletePassword("");
                      setDeleteError("");
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={deletingAccount}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {deletingAccount
                      ? "Eliminando..."
                      : hasPasswordProvider
                      ? "Sí, borrar cuenta"
                      : "Confirmar con Google y borrar"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}