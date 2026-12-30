import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigate, Navigate } from "react-router-dom";
import Header from "./components/Header";
import PageTransition from "./components/PageTransition";
import AnalyticsTracker from "./components/AnalyticsTracker";
import CloudflareAnalytics from "./components/CloudflareAnalytics";
import Footer from "./components/Footer";
import AssistantWidget from "./components/AssistantWidget";
import ContactDock from "./components/ContactDock";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import VehicleDetail from "./pages/VehicleDetail";
import Compare from "./pages/Compare";
import About from "./pages/About";
import Contact from "./pages/Contact";
import AdminLayout from "./admin/AdminLayout";
import AdminLoginModal from "./admin/AdminLoginModal";
import ProtectedRoute from "./admin/ProtectedRoute";
import { ADMIN_LOGIN_EVENT } from "./lib/adminGate";
const Dashboard = lazy(() => import("./admin/Dashboard"));
const VehiclesAdmin = lazy(() => import("./admin/Vehicles"));
const VehicleForm = lazy(() => import("./admin/VehicleForm"));
const SettingsAdmin = lazy(() => import("./admin/Settings"));
const UsersAdmin = lazy(() => import("./admin/Users"));
const FaqsAdmin = lazy(() => import("./admin/Faqs"));
const LeadsAdmin = lazy(() => import("./admin/Leads"));
const StatsAdmin = lazy(() => import("./admin/Stats"));

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <PageTransition key={location.pathname}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/vehicules" element={<Catalog />} />
        <Route path="/vehicules/:slug" element={<VehicleDetail />} />
        <Route path="/comparateur" element={<Compare />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
    </PageTransition>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Fenêtre de connexion intégrée : ouverte par le double-clic sur le logo, l'appui long tactile,
 *  ou une tentative d'accès direct à /admin sans session valide. */
function AdminLoginHost() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(ADMIN_LOGIN_EVENT, onOpen);
    return () => window.removeEventListener(ADMIN_LOGIN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if ((location.state as any)?.adminLogin) {
      setOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  return <AdminLoginModal open={open} onClose={() => setOpen(false)} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AnalyticsTracker />
      <CloudflareAnalytics />
      <Routes>
        <Route
          path="/*"
          element={
            <div className="min-h-screen flex flex-col">
              <Header />
              <main className="flex-1">
                <Suspense fallback={<div className="container-x py-20 text-center text-[#252A30]/50">Chargement…</div>}>
                  <AnimatedRoutes />
                </Suspense>
              </main>
              <Footer />
              <div className="h-16 sm:hidden" aria-hidden="true" />
              <ContactDock />
              <AssistantWidget />
            </div>
          }
        />
        <Route path="/admin/login" element={<Navigate to="/" replace state={{ adminLogin: Date.now() }} />} />
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Suspense fallback={<div className="p-8">Chargement…</div>}><Dashboard /></Suspense>} />
          <Route path="vehicules" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><VehiclesAdmin /></Suspense>} />
          <Route path="vehicules/nouveau" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><VehicleForm /></Suspense>} />
          <Route path="vehicules/:id" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><VehicleForm /></Suspense>} />
          <Route path="parametres" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><SettingsAdmin /></Suspense>} />
          <Route path="utilisateurs" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><UsersAdmin /></Suspense>} />
          <Route path="demandes" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><LeadsAdmin /></Suspense>} />
          <Route path="faq" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><FaqsAdmin /></Suspense>} />
          <Route path="statistiques" element={<Suspense fallback={<div className="p-8">Chargement…</div>}><StatsAdmin /></Suspense>} />
        </Route>
      </Routes>
      <AdminLoginHost />
    </BrowserRouter>
  );
}
