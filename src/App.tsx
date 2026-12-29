import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Header";
import PageTransition from "./components/PageTransition";
import Footer from "./components/Footer";
import AssistantWidget from "./components/AssistantWidget";
import ContactDock from "./components/ContactDock";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import VehicleDetail from "./pages/VehicleDetail";
import Showroom from "./pages/Showroom";
import Compare from "./pages/Compare";
import About from "./pages/About";
import Contact from "./pages/Contact";
import AdminLayout from "./admin/AdminLayout";
import Login from "./admin/Login";
import ProtectedRoute from "./admin/ProtectedRoute";
const Dashboard = lazy(() => import("./admin/Dashboard"));
const VehiclesAdmin = lazy(() => import("./admin/Vehicles"));
const VehicleForm = lazy(() => import("./admin/VehicleForm"));
const SettingsAdmin = lazy(() => import("./admin/Settings"));
const UsersAdmin = lazy(() => import("./admin/Users"));
const FaqsAdmin = lazy(() => import("./admin/Faqs"));
const LeadsAdmin = lazy(() => import("./admin/Leads"));

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <PageTransition key={location.pathname}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/vehicules" element={<Catalog />} />
        <Route path="/vehicules/:slug" element={<VehicleDetail />} />
        <Route path="/comparateur" element={<Compare />} />
        <Route path="/showroom" element={<Showroom />} />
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

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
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
              <div className="h-[68px] sm:hidden" aria-hidden="true" />
              <ContactDock />
              <AssistantWidget />
            </div>
          }
        />
        <Route path="/admin/login" element={<Login />} />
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
        </Route>
      </Routes>
    </BrowserRouter>
  );
}