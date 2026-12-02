"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  FileMusic,
  FolderKanban,
  Receipt,
  Plus,
  Search,
  Pencil,
  Trash2,
  Star,
  ExternalLink,
  RotateCcw,
  Shield,
  TrendingUp,
  Headphones,
  FileText,
  CheckCircle2,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { CategoryItem, Order, Score } from "@/lib/types";
import { formatEur, formatFcfa } from "@/lib/catalog";
import { AnimatedCounter } from "./AnimatedCounter";
import { AdminScoreModal } from "./AdminScoreModal";

type AdminTab = "overview" | "scores" | "categories" | "orders";

const PAYMENT_FILTERS: (Order["paymentMethod"] | "all")[] = [
  "all",
  "MTN MoMo",
  "Moov Money",
  "Celtiis",
  "Visa / Mastercard",
];

function slugifyCat(val: string): string {
  return val
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminDashboard() {
  const {
    scores,
    categories,
    orders,
    addScore,
    updateScore,
    deleteScore,
    addCategory,
    updateCategory,
    deleteCategory,
    resetCatalogDemo,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Scores tab state
  const [scoreQuery, setScoreQuery] = useState("");
  const [scoreCatFilter, setScoreCatFilter] = useState("all");
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [editingScore, setEditingScore] = useState<Score | null>(null);
  const [confirmDeleteScore, setConfirmDeleteScore] = useState<Score | null>(null);

  // Categories tab state
  const [catLabel, setCatLabel] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [catError, setCatError] = useState("");

  // Orders tab state
  const [orderQuery, setOrderQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<Order["paymentMethod"] | "all">("all");

  // Metrics
  const totalRevenueFcfa = useMemo(
    () => orders.reduce((sum, o) => sum + o.totalFcfa, 0),
    [orders]
  );

  const totalDownloads = useMemo(
    () => scores.reduce((sum, s) => sum + s.downloads, 0),
    [scores]
  );

  const paymentBreakdown = useMemo(() => {
    const methods: Order["paymentMethod"][] = [
      "MTN MoMo",
      "Moov Money",
      "Celtiis",
      "Visa / Mastercard",
    ];
    return methods.map((method) => {
      const matching = orders.filter((o) => o.paymentMethod === method);
      const sum = matching.reduce((acc, o) => acc + o.totalFcfa, 0);
      const pct = totalRevenueFcfa > 0 ? Math.round((sum / totalRevenueFcfa) * 100) : 0;
      return { method, count: matching.length, sum, pct };
    });
  }, [orders, totalRevenueFcfa]);

  const filteredScores = useMemo(() => {
    const q = scoreQuery.trim().toLowerCase();
    return scores.filter((s) => {
      if (scoreCatFilter !== "all" && s.category !== scoreCatFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.subtitle} ${s.composer} ${s.key} ${s.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scores, scoreQuery, scoreCatFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (paymentFilter !== "all" && o.paymentMethod !== paymentFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.buyerName || ""} ${o.buyerEmail || ""} ${o.items
          .map((i) => i.title)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderQuery, paymentFilter]);

  // Handlers
  const openCreateScore = () => {
    setEditingScore(null);
    setScoreModalOpen(true);
  };

  const openEditScore = (score: Score) => {
    setEditingScore(score);
    setScoreModalOpen(true);
  };

  const handleSaveScore = (score: Score, isEdit: boolean) => {
    if (isEdit) {
      updateScore(score.id, score);
    } else {
      addScore(score);
    }
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = catLabel.trim();
    const id = (catSlug.trim() || slugifyCat(label)).toLowerCase();
    if (label.length < 2) {
      setCatError("Indiquez un nom de catégorie (minimum 2 caractères).");
      return;
    }
    if (!id) {
      setCatError("Identifiant invalide.");
      return;
    }
    setCatError("");

    if (editingCategory) {
      updateCategory(editingCategory.id, {
        label,
        description: catDesc.trim() || `Partitions de la catégorie ${label}`,
      });
      setEditingCategory(null);
      setCatLabel("");
      setCatSlug("");
      setCatDesc("");
    } else {
      const ok = addCategory({
        id,
        label,
        description: catDesc.trim() || `Partitions & arrangements ${label}`,
      });
      if (ok) {
        setCatLabel("");
        setCatSlug("");
        setCatDesc("");
      }
    }
  };

  const startEditCategory = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setCatLabel(cat.label);
    setCatSlug(cat.id);
    setCatDesc(cat.description);
    setCatError("");
  };

  const cancelEditCategory = () => {
    setEditingCategory(null);
    setCatLabel("");
    setCatSlug("");
    setCatDesc("");
    setCatError("");
  };

  const NAV_ITEMS: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "overview", label: "Vue d'ensemble", icon: LayoutDashboard },
    { id: "scores", label: "Partitions & Audios", icon: FileMusic, badge: scores.length },
    { id: "categories", label: "Catégories", icon: FolderKanban, badge: categories.length },
    { id: "orders", label: "Commandes & Clients", icon: Receipt, badge: orders.length },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 pb-5 border-b border-[#27272A]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-sm font-bold text-[#FAFAFA]">Admin Studio</p>
            <p className="font-mono-data text-[11px] text-[#4ADE80]">● Sync Boutique Live</p>
          </div>
        </div>

        <nav className="mt-5 space-y-1.5" aria-label="Navigation Administration">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#22D3EE]/12 text-[#22D3EE] border-l-[3px] border-[#22D3EE]"
                    : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </span>
                {typeof item.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-data text-[11px] font-semibold ${
                      active
                        ? "bg-[#22D3EE]/20 text-[#22D3EE]"
                        : "bg-[#18181B] text-[#A1A1AA]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-8 space-y-2.5 pt-5 border-t border-[#27272A]">
        <Link
          href="/boutique"
          className="flex w-full items-center justify-between rounded-xl border border-[#27272A] bg-[#18181B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] transition-colors"
        >
          <span>Voir la boutique live</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={resetCatalogDemo}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#27272A] bg-transparent px-3.5 py-2 text-xs font-medium text-[#71717A] hover:border-[#3F3F46] hover:text-[#FAFAFA] transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Réinitialiser les données démo
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 md:px-10 py-8 sm:py-12">
      {/* Mobile Admin Header Bar */}
      <div className="mb-6 flex items-center justify-between rounded-2xl border border-[#27272A] bg-[#121216] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <Shield className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <span className="font-display text-sm font-bold text-[#FAFAFA]">Admin Studio</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Ouvrir le menu admin"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-[#FAFAFA]"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </button>
      </div>

      {/* Main Split Layout: Fixed-Width Sidebar (260px) + Content */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-2xl border border-[#27272A] bg-[#121216] p-5">
            {SidebarContent}
          </div>
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", stiffness: 360, damping: 34 }}
                className="fixed inset-y-0 left-0 w-[270px] border-r border-[#27272A] bg-[#09090B] p-5 shadow-2xl"
              >
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Fermer le menu admin"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#FAFAFA]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {SidebarContent}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Right Main Content */}
        <div className="min-w-0 space-y-8">
          {/* Top Context Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272A] pb-6">
            <div>
              <span className="font-mono-data text-xs uppercase tracking-[0.2em] text-[#F59E0B]">
                COCKPIT GHOSTFANFARE
              </span>
              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold text-[#FAFAFA]">
                {activeTab === "overview" && "Vue d'ensemble Studio"}
                {activeTab === "scores" && "Partitions & Pistes Audio"}
                {activeTab === "categories" && "Gestion des Catégories"}
                {activeTab === "orders" && "Commandes & Clients"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openCreateScore}
                className="btn-magnetic inline-flex h-11 items-center gap-2 rounded-xl bg-[#22D3EE] px-5 text-sm font-bold text-[#09090B] shadow-lg shadow-[#22D3EE]/20 hover:bg-[#06B6D4]"
              >
                <span className="btn-sheen" aria-hidden="true" />
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                Nouvelle partition
              </button>
            </div>
          </div>

          {/* ===============================================================
              TAB 1: OVERVIEW
              =============================================================== */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="studio-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#A1A1AA]">Revenu Total</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4ADE80]/15 text-[#4ADE80]">
                      <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono-data text-2xl font-bold text-[#FAFAFA]">
                    <AnimatedCounter value={totalRevenueFcfa} suffix=" F" />
                  </p>
                  <p className="mt-1 font-mono-data text-xs text-[#4ADE80]">
                    {formatEur(totalRevenueFcfa)} • 100% encaissé
                  </p>
                </div>

                <div className="studio-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#A1A1AA]">Partitions en ligne</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#22D3EE]">
                      <FileMusic className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono-data text-2xl font-bold text-[#FAFAFA]">
                    <AnimatedCounter value={scores.length} />
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {scores.filter((s) => s.featured).length} à la une • {totalDownloads} téléch.
                  </p>
                </div>

                <div className="studio-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#A1A1AA]">Commandes payées</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
                      <Receipt className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono-data text-2xl font-bold text-[#FAFAFA]">
                    <AnimatedCounter value={orders.length} />
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Livraison PDF &amp; MP3 automatique
                  </p>
                </div>

                <div className="studio-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#A1A1AA]">Catégories actives</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A78BFA]/15 text-[#A78BFA]">
                      <FolderKanban className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 font-mono-data text-2xl font-bold text-[#FAFAFA]">
                    <AnimatedCounter value={categories.length} />
                  </p>
                  <p className="mt-1 truncate text-xs text-[#A1A1AA]">
                    {categories.map((c) => c.label).join(", ")}
                  </p>
                </div>
              </div>

              {/* Payment Breakdown + Recent Orders */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.4fr]">
                {/* Payment Methods Card */}
                <div className="rounded-2xl border border-[#27272A] bg-[#121216] p-6">
                  <h2 className="font-display text-base font-bold text-[#FAFAFA]">
                    Répartition par moyen de paiement
                  </h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Encaissements cumulés Mobile Money &amp; Carte bancaire
                  </p>

                  <div className="mt-6 space-y-4">
                    {paymentBreakdown.map((item) => (
                      <div key={item.method}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[#FAFAFA]">{item.method}</span>
                          <span className="font-mono-data text-[#A1A1AA]">
                            {formatFcfa(item.sum)} ({item.pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#18181B]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#F59E0B] transition-all duration-500"
                            style={{ width: `${Math.max(item.pct, item.count > 0 ? 6 : 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders Card */}
                <div className="rounded-2xl border border-[#27272A] bg-[#121216] p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#FAFAFA]">
                        Dernières commandes
                      </h2>
                      <p className="mt-1 text-xs text-[#A1A1AA]">
                        Synchronisées en temps réel avec le panier client
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("orders")}
                      className="link-underline text-xs font-semibold text-[#22D3EE]"
                    >
                      Tout voir →
                    </button>
                  </div>

                  <div className="mt-5 divide-y divide-[#27272A]">
                    {orders.slice(0, 4).map((order) => (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-data text-xs font-bold text-[#22D3EE]">
                              {order.id}
                            </span>
                            <span className="text-sm font-semibold text-[#FAFAFA] truncate">
                              {order.buyerName || "Fanfariste"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#71717A] truncate">
                            {order.items.map((i) => i.title).join(" • ")}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono-data text-sm font-bold text-[#FAFAFA]">
                            {formatFcfa(order.totalFcfa)}
                          </p>
                          <p className="text-[11px] text-[#A1A1AA]">
                            {order.paymentMethod} • {order.date}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 2: SCORES & AUDIO TRACKS MANAGEMENT
              =============================================================== */}
          {activeTab === "scores" && (
            <div className="space-y-6">
              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 rounded-2xl border border-[#27272A] bg-[#121216] p-4">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={scoreQuery}
                    onChange={(e) => setScoreQuery(e.target.value)}
                    placeholder="Rechercher par titre, compositeur, tonalité..."
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] pl-10 pr-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                  />
                </div>
                <select
                  value={scoreCatFilter}
                  onChange={(e) => setScoreCatFilter(e.target.value)}
                  aria-label="Filtrer par catégorie"
                  className="rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                >
                  <option value="all">Toutes catégories ({scores.length})</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Desktop Table */}
              <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#121216]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#27272A] bg-[#18181B]/90 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                        <th className="py-3.5 pl-5 pr-3">Partition</th>
                        <th className="px-3 py-3.5">Catégorie</th>
                        <th className="px-3 py-3.5">Tonalité / BPM</th>
                        <th className="px-3 py-3.5">Fichiers</th>
                        <th className="px-3 py-3.5 text-right">Prix</th>
                        <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]/80 text-sm">
                      {filteredScores.map((score) => {
                        const customAudios = score.pupitres.filter((p) => p.audioFileName).length;
                        return (
                          <tr
                            key={score.id}
                            className="transition-colors hover:bg-[#18181B]/70"
                          >
                            <td className="py-4 pl-5 pr-3">
                              <div className="flex items-center gap-3">
                                <div
                                  className="h-10 w-10 shrink-0 rounded-xl border border-white/10"
                                  style={{
                                    background: `linear-gradient(135deg, ${score.coverPalette.primary}40, ${score.coverPalette.bgTo})`,
                                  }}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-[#FAFAFA] truncate max-w-[240px]">
                                      {score.title}
                                    </p>
                                    {score.featured && (
                                      <span className="rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F59E0B]">
                                        À la une
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[#71717A] truncate max-w-[260px]">
                                    {score.composer} • {score.difficulty}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-3 py-4">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-0.5 text-xs font-medium text-[#22D3EE]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                                {score.categoryLabel}
                              </span>
                            </td>

                            <td className="px-3 py-4 font-mono-data text-xs text-[#E4E4E7]">
                              {score.key} • {score.bpm} BPM
                            </td>

                            <td className="px-3 py-4">
                              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                                <span className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2 py-0.5 font-mono-data text-[11px]">
                                  <Headphones className="h-3 w-3 text-[#F59E0B]" />
                                  {score.pupitres.length}p
                                  {customAudios > 0 && ` (${customAudios} MP3)`}
                                </span>
                                {score.pdfFileName && (
                                  <span
                                    title={score.pdfFileName}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#4ADE80]/30 bg-[#4ADE80]/10 px-2 py-0.5 font-mono-data text-[11px] text-[#4ADE80]"
                                  >
                                    <FileText className="h-3 w-3" />
                                    PDF
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-3 py-4 text-right font-mono-data font-semibold text-[#FAFAFA]">
                              {formatFcfa(score.priceFcfa)}
                            </td>

                            <td className="py-4 pl-3 pr-5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateScore(score.id, { featured: !score.featured })
                                  }
                                  title={
                                    score.featured
                                      ? "Retirer de la Une"
                                      : "Mettre à la Une"
                                  }
                                  aria-label="Basculer À la Une"
                                  className={`rounded-lg border p-2 transition-colors ${
                                    score.featured
                                      ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                                      : "border-[#27272A] bg-[#18181B] text-[#71717A] hover:text-[#F59E0B]"
                                  }`}
                                >
                                  <Star
                                    className={`h-3.5 w-3.5 ${score.featured ? "fill-current" : ""}`}
                                  />
                                </button>

                                <Link
                                  href={`/boutique/${score.slug}`}
                                  title="Voir en boutique"
                                  aria-label={`Voir ${score.title} en boutique`}
                                  className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] transition-colors"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => openEditScore(score)}
                                  title="Modifier"
                                  aria-label={`Modifier ${score.title}`}
                                  className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteScore(score)}
                                  title="Supprimer"
                                  aria-label={`Supprimer ${score.title}`}
                                  className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:border-[#F87171]/50 hover:text-[#F87171] transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredScores.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-sm text-[#71717A]">
                            Aucune partition trouvée pour ces critères.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 3: CATEGORIES MANAGEMENT
              =============================================================== */}
          {activeTab === "categories" && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr]">
              {/* Categories List */}
              <div className="space-y-3">
                {categories.map((cat) => {
                  const count = scores.filter((s) => s.category === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="studio-card flex items-center justify-between gap-4 rounded-2xl p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-display text-base font-bold text-[#FAFAFA]">
                            {cat.label}
                          </h3>
                          <span className="rounded-md border border-[#27272A] bg-[#09090B] px-2 py-0.5 font-mono-data text-[11px] text-[#A1A1AA]">
                            {cat.id}
                          </span>
                          <span className="rounded-full bg-[#22D3EE]/12 px-2.5 py-0.5 font-mono-data text-[11px] font-semibold text-[#22D3EE]">
                            {count} partition{count > 1 ? "s" : ""}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#A1A1AA]">{cat.description}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditCategory(cat)}
                          aria-label={`Modifier ${cat.label}`}
                          className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCategory(cat.id)}
                          aria-label={`Supprimer ${cat.label}`}
                          className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:border-[#F87171]/50 hover:text-[#F87171] transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add / Edit Category Form */}
              <div className="rounded-2xl border border-[#27272A] bg-[#121216] p-6 h-fit">
                <h2 className="font-display text-base font-bold text-[#FAFAFA]">
                  {editingCategory ? `Modifier « ${editingCategory.label} »` : "Ajouter une catégorie"}
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Les catégories ajoutées apparaissent immédiatement dans les filtres de la boutique.
                </p>

                <form onSubmit={handleCategorySubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="cat-label"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                    >
                      Nom de la catégorie *
                    </label>
                    <input
                      id="cat-label"
                      type="text"
                      value={catLabel}
                      onChange={(e) => {
                        setCatLabel(e.target.value);
                        if (!editingCategory) setCatSlug(slugifyCat(e.target.value));
                      }}
                      placeholder="Ex: Marches, Louange, Fanfare Moderne..."
                      className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cat-slug"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                    >
                      Identifiant URL (slug)
                    </label>
                    <input
                      id="cat-slug"
                      type="text"
                      value={catSlug}
                      disabled={Boolean(editingCategory)}
                      onChange={(e) => setCatSlug(slugifyCat(e.target.value))}
                      placeholder="cantique"
                      className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono-data text-sm text-[#FAFAFA] disabled:opacity-50 focus:border-[#22D3EE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cat-desc"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                    >
                      Description
                    </label>
                    <textarea
                      id="cat-desc"
                      rows={2}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Courte description affichée dans le studio"
                      className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                    />
                  </div>

                  {catError && <p className="text-xs text-[#F87171]">{catError}</p>}

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      className="btn-magnetic flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2.5 text-sm font-bold text-[#09090B] hover:bg-[#06B6D4]"
                    >
                      <span className="btn-sheen" aria-hidden="true" />
                      {editingCategory ? "Enregistrer" : "Créer la catégorie"}
                    </button>
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={cancelEditCategory}
                        className="rounded-xl border border-[#3F3F46] bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-[#FAFAFA]"
                      >
                        Annuler
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 4: ORDERS & CLIENTS
              =============================================================== */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 rounded-2xl border border-[#27272A] bg-[#121216] p-4">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Rechercher par n° commande, client, email ou partition..."
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] pl-10 pr-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                  />
                </div>
                <select
                  value={paymentFilter}
                  onChange={(e) =>
                    setPaymentFilter(e.target.value as Order["paymentMethod"] | "all")
                  }
                  aria-label="Filtrer par moyen de paiement"
                  className="rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                >
                  {PAYMENT_FILTERS.map((m) => (
                    <option key={m} value={m}>
                      {m === "all" ? "Tous les paiements" : m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Orders Table */}
              <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#121216]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#27272A] bg-[#18181B]/90 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                        <th className="py-3.5 pl-5 pr-3">Commande</th>
                        <th className="px-3 py-3.5">Client</th>
                        <th className="px-3 py-3.5">Partitions</th>
                        <th className="px-3 py-3.5">Paiement</th>
                        <th className="px-3 py-3.5 text-center">Statut</th>
                        <th className="py-3.5 pl-3 pr-5 text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]/80 text-sm">
                      {filteredOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="transition-colors hover:bg-[#18181B]/70"
                        >
                          <td className="py-4 pl-5 pr-3">
                            <p className="font-mono-data text-xs font-bold text-[#22D3EE]">
                              {order.id}
                            </p>
                            <p className="text-xs text-[#71717A]">{order.date}</p>
                          </td>

                          <td className="px-3 py-4">
                            <p className="font-semibold text-[#FAFAFA]">
                              {order.buyerName || "Fanfariste GhostFanfare"}
                            </p>
                            <p className="text-xs text-[#71717A]">
                              {order.buyerEmail || "client@ghostfanfare.com"}
                            </p>
                          </td>

                          <td className="px-3 py-4">
                            <div className="space-y-0.5">
                              {order.items.map((item) => (
                                <p key={item.scoreId} className="text-xs text-[#E4E4E7]">
                                  • {item.title}
                                </p>
                              ))}
                            </div>
                          </td>

                          <td className="px-3 py-4">
                            <span className="rounded-lg border border-[#27272A] bg-[#09090B] px-2.5 py-1 font-mono-data text-[11px] text-[#E4E4E7]">
                              {order.paymentMethod}
                            </span>
                          </td>

                          <td className="px-3 py-4 text-center">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#4ADE80]/10 px-2.5 py-0.5 text-xs font-medium text-[#4ADE80]">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {order.status}
                            </span>
                          </td>

                          <td className="py-4 pl-3 pr-5 text-right font-mono-data font-bold text-[#FAFAFA]">
                            {formatFcfa(order.totalFcfa)}
                          </td>
                        </tr>
                      ))}

                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-sm text-[#71717A]">
                            Aucune commande ne correspond à votre recherche.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Score Modal */}
      <AdminScoreModal
        open={scoreModalOpen}
        editingScore={editingScore}
        categories={categories}
        onClose={() => setScoreModalOpen(false)}
        onSave={handleSaveScore}
      />

      {/* Delete Score Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteScore && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmer la suppression"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteScore(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#3F3F46] bg-[#121216] p-6 shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
                Supprimer cette partition ?
              </h3>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                <strong className="text-[#FAFAFA]">{confirmDeleteScore.title}</strong> sera
                retirée immédiatement de la boutique et du catalogue.
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteScore(null)}
                  className="rounded-xl border border-[#3F3F46] bg-[#18181B] px-4 py-2 text-sm font-semibold text-[#FAFAFA]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteScore(confirmDeleteScore.id);
                    setConfirmDeleteScore(null);
                  }}
                  className="rounded-xl bg-[#F87171] px-4 py-2 text-sm font-bold text-[#09090B] hover:bg-[#EF4444] transition-colors"
                >
                  Supprimer définitivement
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
