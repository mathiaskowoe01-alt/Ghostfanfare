"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  FileText,
  Headphones,
  Upload,
  Check,
  Sparkles,
  Music2,
  Trash2,
} from "lucide-react";
import {
  CategoryItem,
  Difficulty,
  MusicalKey,
  PupitreId,
  PupitreTrack,
  Score,
} from "@/lib/types";
import { FULL_FANFARE_PUPITRES, SCORES, formatEur } from "@/lib/catalog";

interface AdminScoreModalProps {
  open: boolean;
  editingScore: Score | null;
  categories: CategoryItem[];
  onClose: () => void;
  onSave: (score: Score, isEdit: boolean) => void;
}

const KEYS: MusicalKey[] = ["Si♭", "Mi♭", "Fa", "Ut"];
const DIFFICULTIES: Difficulty[] = ["Débutant", "Intermédiaire", "Avancé", "Virtuose"];
const TIME_SIGNATURES: Score["timeSignature"][] = ["4/4", "2/4", "6/8", "2/2"];

const PALETTES: {
  id: string;
  label: string;
  palette: Score["coverPalette"];
}[] = [
  {
    id: "cyan-brass",
    label: "Cyan & Or",
    palette: {
      primary: "#22D3EE",
      secondary: "#F59E0B",
      bgFrom: "#0E1722",
      bgTo: "#18130B",
      motif: "crest",
    },
  },
  {
    id: "rose-brass",
    label: "Rubis & Laiton",
    palette: {
      primary: "#FB7185",
      secondary: "#F59E0B",
      bgFrom: "#1C0F16",
      bgTo: "#18130B",
      motif: "rings",
    },
  },
  {
    id: "emerald-cyan",
    label: "Émeraude Studio",
    palette: {
      primary: "#4ADE80",
      secondary: "#22D3EE",
      bgFrom: "#091A14",
      bgTo: "#0C1520",
      motif: "waves",
    },
  },
  {
    id: "violet-cyan",
    label: "Néon Nocturne",
    palette: {
      primary: "#A78BFA",
      secondary: "#22D3EE",
      bgFrom: "#10101D",
      bgTo: "#09181F",
      motif: "bars",
    },
  },
];

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminScoreModal({
  open,
  editingScore,
  categories,
  onClose,
  onSave,
}: AdminScoreModalProps) {
  const defaultCategory = categories[0]?.id || "cantique";

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [arranger, setArranger] = useState("Studio GhostFanfare");
  const [category, setCategory] = useState(defaultCategory);
  const [musicalKey, setMusicalKey] = useState<MusicalKey>("Si♭");
  const [difficulty, setDifficulty] = useState<Difficulty>("Intermédiaire");
  const [timeSignature, setTimeSignature] = useState<Score["timeSignature"]>("4/4");
  const [pages, setPages] = useState("8");
  const [priceFcfa, setPriceFcfa] = useState("2000");
  const [featured, setFeatured] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [description, setDescription] = useState("");
  const [practiceTip, setPracticeTip] = useState("");
  const [pdfFileName, setPdfFileName] = useState<string>("");
  const [paletteIdx, setPaletteIdx] = useState(0);

  // Active pupitres and attached audio files
  const [activePupitreIds, setActivePupitreIds] = useState<PupitreId[]>([
    "ensemble",
    "trompette-1",
    "trompette-2",
    "trombone",
    "tuba",
  ]);
  const [audioByPupitre, setAudioByPupitre] = useState<
    Record<string, { fileName: string; url?: string }>
  >({});

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingScore) {
      setTitle(editingScore.title);
      setSubtitle(editingScore.subtitle);
      setArranger(editingScore.arranger);
      setCategory(editingScore.category);
      setMusicalKey(editingScore.key);
      setDifficulty(editingScore.difficulty);
      setTimeSignature(editingScore.timeSignature);
      setPages(String(editingScore.pages));
      setPriceFcfa(String(editingScore.priceFcfa));
      setFeatured(Boolean(editingScore.featured));
      setIsNew(Boolean(editingScore.isNew));
      setDescription(editingScore.description);
      setPracticeTip(editingScore.practiceTip);
      setPdfFileName(editingScore.pdfFileName || "");
      const matchingPalette = PALETTES.findIndex(
        (p) => p.palette.primary === editingScore.coverPalette.primary
      );
      setPaletteIdx(matchingPalette >= 0 ? matchingPalette : 0);
      setActivePupitreIds(editingScore.pupitres.map((p) => p.id));
      const audioMap: Record<string, { fileName: string; url?: string }> = {};
      editingScore.pupitres.forEach((p) => {
        if (p.audioFileName || p.audioUrl) {
          audioMap[p.id] = {
            fileName: p.audioFileName || "piste-studio.mp3",
            url: p.audioUrl,
          };
        }
      });
      setAudioByPupitre(audioMap);
    } else {
      setTitle("");
      setSubtitle("");
      setArranger("Studio GhostFanfare");
      setCategory(categories[0]?.id || "cantique");
      setMusicalKey("Si♭");
      setDifficulty("Intermédiaire");
      setTimeSignature("4/4");
      setPages("8");
      setPriceFcfa("2000");
      setFeatured(false);
      setIsNew(true);
      setDescription("");
      setPracticeTip("");
      setPdfFileName("");
      setPaletteIdx(0);
      setActivePupitreIds(["ensemble", "trompette-1", "trompette-2", "trombone", "tuba"]);
      setAudioByPupitre({});
    }
  }, [open, editingScore, categories]);

  const togglePupitre = (id: PupitreId) => {
    if (id === "ensemble") return; // Always keep Ensemble complet active
    setActivePupitreIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAudioSelect = (pupitreId: PupitreId, file: File | null) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setAudioByPupitre((prev) => ({
      ...prev,
      [pupitreId]: { fileName: file.name, url: objectUrl },
    }));
    if (!activePupitreIds.includes(pupitreId)) {
      setActivePupitreIds((prev) => [...prev, pupitreId]);
    }
  };

  const removeAudio = (pupitreId: PupitreId) => {
    setAudioByPupitre((prev) => {
      const next = { ...prev };
      delete next[pupitreId];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (title.trim().length < 3) {
      nextErrors.title = "Saisissez un titre d'au moins 3 caractères.";
    }
    if (subtitle.trim().length < 5) {
      nextErrors.subtitle = "Ajoutez un sous-titre descriptif (min. 5 caractères).";
    }
    const parsedPrice = Number(priceFcfa);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      nextErrors.priceFcfa = "Indiquez un prix valide en FCFA.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const selectedCat = categories.find((c) => c.id === category);
    const pupitres: PupitreTrack[] = FULL_FANFARE_PUPITRES.filter((p) =>
      activePupitreIds.includes(p.id)
    ).map((p) => ({
      ...p,
      audioUrl: audioByPupitre[p.id]?.url,
      audioFileName: audioByPupitre[p.id]?.fileName,
    }));

    const generatedSlug =
      editingScore?.slug || `${slugify(title.trim()) || "partition"}-${Date.now().toString(36).slice(-4)}`;

    const fallbackTemplate = SCORES[0];

    const finalScore: Score = {
      id: editingScore?.id || generatedSlug,
      slug: editingScore?.slug || generatedSlug,
      title: title.trim(),
      subtitle: subtitle.trim(),
      composer: editingScore?.composer || arranger.trim() || "Studio GhostFanfare",
      arranger: arranger.trim() || "Studio GhostFanfare",
      category,
      categoryLabel: selectedCat?.label || "Cantique",
      key: musicalKey,
      timeSignature,
      bpm: editingScore?.bpm ?? 108,
      durationSec: editingScore?.durationSec ?? 180,
      durationLabel: editingScore?.durationLabel || "3:00",
      difficulty,
      priceFcfa: parsedPrice,
      pages: Math.max(1, Number(pages) || 6),
      featured,
      isNew,
      likes: editingScore?.likes ?? 12,
      downloads: editingScore?.downloads ?? 0,
      description:
        description.trim() ||
        `Arrangement studio pour fanfare en ${musicalKey}, optimisé pour la mise en place rapide par pupitre.`,
      practiceTip:
        practiceTip.trim() ||
        "Travaillez d'abord les passages clés à vitesse 0.75x sur votre pupitre isolé avant de jouer avec l'Ensemble complet.",
      includedFiles: [
        `Conducteur général PDF haute définition (${pdfFileName || "filigrane personnalisé"})`,
        `${Math.max(1, pupitres.length - 1)} parties séparées imprimables A4`,
        `${pupitres.length} pistes audio studio par pupitre (MP3 320 kbps)`,
      ],
      pdfFileName: pdfFileName || editingScore?.pdfFileName,
      pupitres,
      coverPalette: PALETTES[paletteIdx]?.palette || fallbackTemplate.coverPalette,
      waveform: editingScore?.waveform || fallbackTemplate.waveform,
      previewNotes: editingScore?.previewNotes || fallbackTemplate.previewNotes,
      pattern: editingScore?.pattern || fallbackTemplate.pattern,
    };

    onSave(finalScore, Boolean(editingScore));
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-score-modal-title"
        >
          {/* Backdrop blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#3F3F46] bg-[#121216] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#27272A] bg-[#18181B]/70 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/12 text-[#22D3EE]">
                  <Music2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="admin-score-modal-title"
                    className="font-display text-lg font-bold text-[#FAFAFA]"
                  >
                    {editingScore ? "Modifier la partition" : "Nouvelle partition"}
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Publiée instantanément dans la boutique et le studio multi-pupitres
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fenêtre"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA] transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {/* Row 1: Title & Subtitle */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="score-title"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Titre de la partition *
                  </label>
                  <input
                    id="score-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Cantique de la Victoire"
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE] transition-colors"
                  />
                  {errors.title && <p className="mt-1 text-xs text-[#F87171]">{errors.title}</p>}
                </div>

                <div>
                  <label
                    htmlFor="score-subtitle"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Sous-titre *
                  </label>
                  <input
                    id="score-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ex: Cantique arrangé à 5 voix cuivres"
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE] transition-colors"
                  />
                  {errors.subtitle && (
                    <p className="mt-1 text-xs text-[#F87171]">{errors.subtitle}</p>
                  )}
                </div>
              </div>

              {/* Row 2: Arranger */}
              <div>
                <label
                  htmlFor="score-arranger"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                >
                  Arrangeur
                </label>
                <input
                  id="score-arranger"
                  type="text"
                  value={arranger}
                  onChange={(e) => setArranger(e.target.value)}
                  className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#22D3EE] transition-colors"
                />
              </div>

              {/* Row 3: Category, Key, Difficulty */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="score-category"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Catégorie
                  </label>
                  <select
                    id="score-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="score-key"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Tonalité
                  </label>
                  <select
                    id="score-key"
                    value={musicalKey}
                    onChange={(e) => setMusicalKey(e.target.value as MusicalKey)}
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono-data text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                  >
                    {KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="score-difficulty"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Niveau
                  </label>
                  <select
                    id="score-difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 4: Price, Time Signature, Duration, Pages */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="col-span-2 sm:col-span-2">
                  <label
                    htmlFor="score-price"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Prix (FCFA) *
                  </label>
                  <div className="relative">
                    <input
                      id="score-price"
                      type="number"
                      min={0}
                      step={500}
                      value={priceFcfa}
                      onChange={(e) => setPriceFcfa(e.target.value)}
                      className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 pr-20 font-mono-data text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono-data text-[11px] text-[#71717A]">
                      {formatEur(Number(priceFcfa) || 0)}
                    </span>
                  </div>
                  {errors.priceFcfa && (
                    <p className="mt-1 text-xs text-[#F87171]">{errors.priceFcfa}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="score-time"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Mesure
                  </label>
                  <select
                    id="score-time"
                    value={timeSignature}
                    onChange={(e) => setTimeSignature(e.target.value as Score["timeSignature"])}
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3 py-2.5 font-mono-data text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                  >
                    {TIME_SIGNATURES.map((ts) => (
                      <option key={ts} value={ts}>
                        {ts}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="score-pages"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Pages
                  </label>
                  <input
                    id="score-pages"
                    type="number"
                    min={1}
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 font-mono-data text-sm text-[#FAFAFA] focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              {/* Cover Palette & Feature Toggles */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#27272A] bg-[#09090B]/70 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                    Style de couverture
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {PALETTES.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPaletteIdx(idx)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          paletteIdx === idx
                            ? "border-[#22D3EE] bg-[#22D3EE]/12 text-[#FAFAFA]"
                            : "border-[#27272A] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: p.palette.primary }}
                        />
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-2.5">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-[#FAFAFA]">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="h-4 w-4 rounded border-[#3F3F46] bg-[#18181B] accent-[#F59E0B]"
                    />
                    <Sparkles className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                    Afficher « À la Une » sur l&apos;accueil
                  </label>
                  <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-[#FAFAFA]">
                    <input
                      type="checkbox"
                      checked={isNew}
                      onChange={(e) => setIsNew(e.target.checked)}
                      className="h-4 w-4 rounded border-[#3F3F46] bg-[#18181B] accent-[#22D3EE]"
                    />
                    Afficher le badge « Nouveau »
                  </label>
                </div>
              </div>

              {/* PDF Upload */}
              <div className="rounded-xl border border-[#27272A] bg-[#09090B]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#FAFAFA]">
                        Fichier Partition PDF (Conducteur &amp; Parties)
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {pdfFileName
                          ? `Fichier prêt : ${pdfFileName}`
                          : "Importez votre PDF gravé (.pdf) — stocké en session locale"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {pdfFileName && (
                      <button
                        type="button"
                        onClick={() => setPdfFileName("")}
                        aria-label="Retirer le PDF"
                        className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:text-[#F87171]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <label className="btn-magnetic cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {pdfFileName ? "Remplacer PDF" : "Choisir un PDF"}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setPdfFileName(file.name);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Multi-Track Audio by Pupitre */}
              <div className="rounded-xl border border-[#27272A] bg-[#09090B]/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Headphones className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#FAFAFA]">
                      Pupitres inclus &amp; Pistes Audio (.mp3 / .wav)
                    </p>
                  </div>
                  <span className="font-mono-data text-xs text-[#A1A1AA]">
                    {activePupitreIds.length} pupitres actifs
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {FULL_FANFARE_PUPITRES.map((p) => {
                    const isActive = activePupitreIds.includes(p.id);
                    const attached = audioByPupitre[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                          isActive
                            ? "border-[#3F3F46] bg-[#18181B]"
                            : "border-[#27272A]/60 bg-[#121216]/50 opacity-60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => togglePupitre(p.id)}
                          disabled={p.id === "ensemble"}
                          className="flex items-center gap-2.5 text-left min-w-0"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              isActive
                                ? "border-[#22D3EE] bg-[#22D3EE] text-[#09090B]"
                                : "border-[#3F3F46] bg-transparent"
                            }`}
                          >
                            {isActive && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: p.color }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                              {p.label}
                            </p>
                            <p className="truncate font-mono-data text-[10px] text-[#71717A]">
                              {attached ? attached.fileName : "Synthèse studio par défaut"}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {attached && (
                            <button
                              type="button"
                              onClick={() => removeAudio(p.id)}
                              aria-label={`Retirer l'audio ${p.label}`}
                              className="rounded-lg p-1.5 text-[#71717A] hover:text-[#F87171]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <label
                            title={`Importer audio pour ${p.label}`}
                            className="cursor-pointer rounded-lg border border-[#27272A] bg-[#09090B] px-2 py-1 text-[11px] font-medium text-[#A1A1AA] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] transition-colors"
                          >
                            MP3
                            <input
                              type="file"
                              accept="audio/*"
                              className="sr-only"
                              onChange={(e) =>
                                handleAudioSelect(p.id, e.target.files?.[0] || null)
                              }
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Description & Practice Tip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="score-description"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Description
                  </label>
                  <textarea
                    id="score-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Présentation de l'arrangement, ambiance, contexte..."
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="score-tip"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Conseil de répétition
                  </label>
                  <textarea
                    id="score-tip"
                    rows={3}
                    value={practiceTip}
                    onChange={(e) => setPracticeTip(e.target.value)}
                    placeholder="Ex: Travaillez à 0.75x sur le pupitre Trompette 1..."
                    className="w-full rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#22D3EE]"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-[#27272A] pt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#3F3F46] bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-[#27272A] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn-magnetic inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-6 py-2.5 text-sm font-bold text-[#09090B] shadow-lg shadow-[#22D3EE]/25 hover:bg-[#06B6D4]"
                >
                  <span className="btn-sheen" aria-hidden="true" />
                  {editingScore ? "Enregistrer les modifications" : "Publier la partition"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
