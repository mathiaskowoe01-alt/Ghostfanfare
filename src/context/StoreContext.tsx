"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { CartItem, CategoryItem, Order, Score } from "@/lib/types";
import { DEFAULT_CATEGORIES, FULL_FANFARE_PUPITRES, SCORES } from "@/lib/catalog";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "error";
}

export interface MemberUser {
  name: string;
  email: string;
  instrument: string;
  fanfare: string;
}

interface StoreContextValue {
  scores: Score[];
  categories: CategoryItem[];
  cart: CartItem[];
  favorites: string[];
  unlockedIds: string[];
  orders: Order[];
  user: MemberUser | null;
  toasts: ToastItem[];
  getScore: (idOrSlug: string) => Score | undefined;
  addToCart: (scoreId: string) => void;
  removeFromCart: (scoreId: string) => void;
  clearCart: () => void;
  isInCart: (scoreId: string) => boolean;
  isUnlocked: (scoreId: string) => boolean;
  toggleFavorite: (scoreId: string) => void;
  isFavorite: (scoreId: string) => boolean;
  completeCheckout: (
    paymentMethod: Order["paymentMethod"],
    buyerEmail: string,
    buyerName: string
  ) => Order;
  loginDemo: (custom?: Partial<MemberUser>) => void;
  logout: () => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  // Admin CRUD
  addScore: (score: Score) => void;
  updateScore: (id: string, patch: Partial<Score>) => void;
  deleteScore: (id: string) => void;
  addCategory: (category: CategoryItem) => boolean;
  updateCategory: (id: string, patch: Partial<CategoryItem>) => void;
  deleteCategory: (id: string) => boolean;
  resetCatalogDemo: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEY = "ghostfanfare_store_v2";

const SEED_ORDERS: Order[] = [
  {
    id: "GF-842190",
    date: "01 déc. 2026",
    buyerName: "Serge Dossou",
    buyerEmail: "serge.dossou@fanfare-cotonou.bj",
    items: [
      { scoreId: "jubile-des-trompettes", title: "Jubilé des Trompettes", priceFcfa: 2000 },
      { scoreId: "fanfare-soleil-royal", title: "Fanfare du Soleil Royal", priceFcfa: 2500 },
    ],
    totalFcfa: 4500,
    paymentMethod: "MTN MoMo",
    status: "Payé & Débloqué",
  },
  {
    id: "GF-839412",
    date: "29 nov. 2026",
    buyerName: "Fabrice Koné",
    buyerEmail: "f.kone@brass-abidjan.ci",
    items: [{ scoreId: "eclat-de-cuivres", title: "Éclat de Cuivres", priceFcfa: 3000 }],
    totalFcfa: 3000,
    paymentMethod: "Moov Money",
    status: "Payé & Débloqué",
  },
  {
    id: "GF-835704",
    date: "26 nov. 2026",
    buyerName: "Nadia Mba",
    buyerEmail: "nadia.mba@cuivres-lyon.fr",
    items: [
      { scoreId: "sonnerie-aux-heros", title: "Sonnerie aux Héros", priceFcfa: 1500 },
      { scoreId: "routine-aigus-sib", title: "Routine Aigus & Flexibilité Si♭", priceFcfa: 1000 },
    ],
    totalFcfa: 2500,
    paymentMethod: "Visa / Mastercard",
    status: "Payé & Débloqué",
  },
];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [scores, setScores] = useState<Score[]>(SCORES);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>(["fanfare-soleil-royal"]);
  const [unlockedIds, setUnlockedIds] = useState<string[]>(["routine-aigus-sib"]);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [user, setUser] = useState<MemberUser | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.scores) && parsed.scores.length > 0) {
          const pupitreById = new Map(FULL_FANFARE_PUPITRES.map((p) => [p.id, p]));
          const migratedScores = (parsed.scores as Score[]).map((s) => ({
            ...s,
            pupitres: s.pupitres
              .filter((p) => pupitreById.has(p.id))
              .map((p) => {
                const canonical = pupitreById.get(p.id)!;
                return {
                  ...canonical,
                  audioUrl: p.audioUrl,
                  audioFileName: p.audioFileName,
                };
              }),
          }));
          setScores(migratedScores);
        }
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          setCategories(parsed.categories);
        }
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (Array.isArray(parsed.unlockedIds)) setUnlockedIds(parsed.unlockedIds);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (parsed.user) setUser(parsed.user);
      }
    } catch {
      // Ignore storage read errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ scores, categories, cart, favorites, unlockedIds, orders, user })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [scores, categories, cart, favorites, unlockedIds, orders, user, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const getScore = useCallback(
    (idOrSlug: string) => scores.find((s) => s.id === idOrSlug || s.slug === idOrSlug),
    [scores]
  );

  const isInCart = useCallback(
    (scoreId: string) => cart.some((item) => item.scoreId === scoreId),
    [cart]
  );

  const isUnlocked = useCallback(
    (scoreId: string) => unlockedIds.includes(scoreId),
    [unlockedIds]
  );

  const isFavorite = useCallback(
    (scoreId: string) => favorites.includes(scoreId),
    [favorites]
  );

  const addToCart = useCallback(
    (scoreId: string) => {
      const score = scores.find((s) => s.id === scoreId || s.slug === scoreId);
      if (!score) return;
      if (unlockedIds.includes(score.id)) {
        pushToast({
          title: "Déjà dans votre bibliothèque",
          description: `${score.title} est déjà débloqué dans votre Espace Fanfariste.`,
          variant: "info",
        });
        return;
      }
      setCart((prev) => {
        if (prev.some((i) => i.scoreId === score.id)) {
          pushToast({
            title: "Déjà dans le panier",
            description: score.title,
            variant: "info",
          });
          return prev;
        }
        pushToast({
          title: "Ajouté au panier",
          description: `${score.title} — PDF + pistes par pupitre`,
          variant: "success",
        });
        return [...prev, { scoreId: score.id, addedAt: new Date().toISOString() }];
      });
    },
    [scores, unlockedIds, pushToast]
  );

  const removeFromCart = useCallback((scoreId: string) => {
    setCart((prev) => prev.filter((i) => i.scoreId !== scoreId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavorite = useCallback(
    (scoreId: string) => {
      const score = scores.find((s) => s.id === scoreId || s.slug === scoreId);
      setFavorites((prev) => {
        const exists = prev.includes(scoreId);
        if (score) {
          pushToast({
            title: exists ? "Retiré des favoris" : "Ajouté aux favoris",
            description: score.title,
            variant: "info",
          });
        }
        return exists ? prev.filter((id) => id !== scoreId) : [...prev, scoreId];
      });
    },
    [scores, pushToast]
  );

  const completeCheckout = useCallback(
    (paymentMethod: Order["paymentMethod"], buyerEmail: string, buyerName: string): Order => {
      const items = cart
        .map((c) => {
          const s = scores.find((sc) => sc.id === c.scoreId);
          return s ? { scoreId: s.id, title: s.title, priceFcfa: s.priceFcfa } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const totalFcfa = items.reduce((sum, item) => sum + item.priceFcfa, 0);
      const order: Order = {
        id: `GF-${Math.floor(100000 + Math.random() * 900000)}`,
        date: new Date().toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        buyerName: buyerName || "Fanfariste GhostFanfare",
        buyerEmail,
        items,
        totalFcfa,
        paymentMethod,
        status: "Payé & Débloqué",
      };

      setOrders((prev) => [order, ...prev]);
      setUnlockedIds((prev) => Array.from(new Set([...prev, ...items.map((i) => i.scoreId)])));
      setCart([]);
      if (!user) {
        setUser({
          name: buyerName || "Fanfariste GhostFanfare",
          email: buyerEmail,
          instrument: "Trompette Si♭",
          fanfare: "Fanfare Royale de Cotonou",
        });
      }

      pushToast({
        title: `Commande ${order.id} confirmée`,
        description: "Vos portées PDF et pistes par pupitre sont débloquées dans Mon Espace.",
        variant: "success",
      });

      return order;
    },
    [cart, scores, user, pushToast]
  );

  const loginDemo = useCallback(
    (custom?: Partial<MemberUser>) => {
      const nextUser: MemberUser = {
        name: custom?.name || "Marc-Olivier K.",
        email: custom?.email || "trompette@ghostfanfare.com",
        instrument: custom?.instrument || "Trompette 1 (Si♭)",
        fanfare: custom?.fanfare || "Brass Band Atlantique",
      };
      setUser(nextUser);
      pushToast({
        title: `Bienvenue, ${nextUser.name}`,
        description: "Accès instantané à vos portées et pistes studio.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const logout = useCallback(() => {
    setUser(null);
    pushToast({
      title: "Déconnexion effectuée",
      description: "À bientôt en répétition.",
      variant: "info",
    });
  }, [pushToast]);

  // =========================================================================
  // ADMIN CRUD OPERATIONS (Synced live with Boutique, Home, Detail & Cart)
  // =========================================================================
  const addScore = useCallback(
    (score: Score) => {
      setScores((prev) => [score, ...prev]);
      pushToast({
        title: "Partition publiée",
        description: `${score.title} est maintenant en ligne dans la boutique.`,
        variant: "success",
      });
    },
    [pushToast]
  );

  const updateScore = useCallback(
    (id: string, patch: Partial<Score>) => {
      setScores((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
      pushToast({
        title: "Partition mise à jour",
        description: patch.title ? `${patch.title} sauvegardée.` : "Modifications enregistrées.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteScore = useCallback(
    (id: string) => {
      const target = scores.find((s) => s.id === id);
      setScores((prev) => prev.filter((s) => s.id !== id));
      setCart((prev) => prev.filter((i) => i.scoreId !== id));
      setFavorites((prev) => prev.filter((fid) => fid !== id));
      pushToast({
        title: "Partition supprimée",
        description: target ? `${target.title} a été retirée du catalogue.` : "Retirée du catalogue.",
        variant: "info",
      });
    },
    [scores, pushToast]
  );

  const addCategory = useCallback(
    (category: CategoryItem): boolean => {
      if (categories.some((c) => c.id === category.id)) {
        pushToast({
          title: "Catégorie existante",
          description: `L'identifiant « ${category.id} » existe déjà.`,
          variant: "error",
        });
        return false;
      }
      setCategories((prev) => [...prev, category]);
      pushToast({
        title: "Catégorie créée",
        description: `${category.label} ajoutée au répertoire.`,
        variant: "success",
      });
      return true;
    },
    [categories, pushToast]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<CategoryItem>) => {
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      if (patch.label) {
        setScores((prev) =>
          prev.map((s) => (s.category === id ? { ...s, categoryLabel: patch.label! } : s))
        );
      }
      pushToast({
        title: "Catégorie mise à jour",
        description: patch.label || id,
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteCategory = useCallback(
    (id: string): boolean => {
      const usedCount = scores.filter((s) => s.category === id).length;
      if (usedCount > 0) {
        pushToast({
          title: "Suppression impossible",
          description: `${usedCount} partition(s) utilisent encore cette catégorie.`,
          variant: "error",
        });
        return false;
      }
      if (categories.length <= 1) {
        pushToast({
          title: "Action bloquée",
          description: "Vous devez conserver au moins une catégorie active.",
          variant: "error",
        });
        return false;
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      pushToast({
        title: "Catégorie supprimée",
        variant: "info",
      });
      return true;
    },
    [scores, categories.length, pushToast]
  );

  const resetCatalogDemo = useCallback(() => {
    setScores(SCORES);
    setCategories(DEFAULT_CATEGORIES);
    setOrders(SEED_ORDERS);
    pushToast({
      title: "Données de démonstration réinitialisées",
      description: "Catalogue, catégories et commandes restaurés.",
      variant: "info",
    });
  }, [pushToast]);

  return (
    <StoreContext.Provider
      value={{
        scores,
        categories,
        cart,
        favorites,
        unlockedIds,
        orders,
        user,
        toasts,
        getScore,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        isUnlocked,
        toggleFavorite,
        isFavorite,
        completeCheckout,
        loginDemo,
        logout,
        pushToast,
        dismissToast,
        addScore,
        updateScore,
        deleteScore,
        addCategory,
        updateCategory,
        deleteCategory,
        resetCatalogDemo,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
