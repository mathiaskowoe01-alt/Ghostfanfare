import React from "react";
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Studio — Gestion du Catalogue",
  description:
    "Cockpit d'administration GhostFanfare : gérez vos partitions PDF, pistes audio par pupitre, catégories et commandes clients.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
