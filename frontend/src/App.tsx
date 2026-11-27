import { lazy, Suspense } from "react";
import { LoadingSpinner } from "./components/ui/LoadingSpinner";
import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { HomePage } from "./pages/HomePage";
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const ReportIssuePage = lazy(() =>
  import("./pages/ReportIssuePage").then((m) => ({
    default: m.ReportIssuePage,
  })),
);
const MapPage = lazy(() =>
  import("./pages/MapPage").then((m) => ({ default: m.MapPage })),
);
const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import("./pages/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })),
);
const ReportDetailsPage = lazy(() =>
  import("./pages/ReportDetailsPage").then((m) => ({
    default: m.ReportDetailsPage,
  })),
);
import { NotFoundPage } from "./pages/NotFoundPage";
export default function App() {
  return (
    <Suspense fallback={<LoadingSpinner label="Opening your workspace…" />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route element={<AppLayout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="report" element={<ReportIssuePage />} />
          <Route path="map" element={<MapPage />} />
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="reports/:id" element={<ReportDetailsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
