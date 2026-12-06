import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";
import { StoreProvider } from "@/components/store-provider";
import EntryPage from "@/app/page";
import LoginPage from "@/app/login/page";
import DashboardPage from "@/app/dashboard/page";
import BriefsPage from "@/app/briefs/page";
import BriefDetailPage from "@/app/briefs/[id]/page";
import ProjectsPage from "@/app/projects/page";
import ProjectDetailPage from "@/app/projects/[id]/page";
import PortfolioPage from "@/app/portfolio/page";
import OpportunitiesPage from "@/app/opportunities/page";
import PartnerDeskPage from "@/app/partner/page";
import "@/app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<EntryPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/briefs" element={<BriefsPage />} />
            <Route path="/briefs/:id" element={<BriefDetailPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/opportunities" element={<OpportunitiesPage />} />
            <Route path="/client-representative" element={<PartnerDeskPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
);
