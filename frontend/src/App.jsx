import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

import ProtectedRoute from "./Routes/Protectedroutes";
import PublicRoute from "./Routes/Publicroutes";
import HomePage from "./Pages/HomePage";
import MaintenancePage from "./Pages/MaintenancePage";
import CustomCursor from "./Components/CustomCursor";
import ScrollArrow from "./Components/ScrollArrow";

// Toggle to false to reopen the public storefront
const MAINTENANCE_MODE = false;

const LoginPage = lazy(() => import("./Pages/LoginPage"));
const SignupPage = lazy(() => import("./Pages/SignupPage"));
const CreateProductsPage = lazy(() => import("./Dashboard/DashbaordPages/Createproductspage"));
const CreateCategoryPage = lazy(() => import("./Dashboard/DashbaordPages/Createcategorypage"));
const AllOrdersPage = lazy(() => import("./Dashboard/DashbaordPages/Allorderspage"));
const AllAdminsPage = lazy(() => import("./Dashboard/DashbaordPages/Alladminspage"));
const PromoCodesPage = lazy(() => import("./Dashboard/DashbaordPages/PromoCodesPage"));
const PopupManagerPage = lazy(() => import("./Dashboard/DashbaordPages/PopupManagerPage"));
const AbandonedCartsPage = lazy(() => import("./Dashboard/DashbaordPages/AbandonedCartsPage"));
const NewsletterBroadcastPage = lazy(() => import("./Dashboard/DashbaordPages/NewsletterBroadcastPage"));
const DashboardPage = lazy(() => import("./Pages/DashboardPage"));
const DashboardLayout = lazy(() => import("./Dashboard/Dashboardlayout"));
const ProductDetail = lazy(() => import("./Home/ProductDetail"));
const CategoryProducts = lazy(() => import("./Home/CategoryProducts"));
const CollectionPage = lazy(() => import("./Home/CollectionPage"));
const OccasionLookbookPage = lazy(() => import("./Home/OccasionLookbookPage"));
const TrackOrderPage = lazy(() => import("./Home/TrackOrderPage"));
const ProfilePage = lazy(() => import("./Pages/ProfilePage"));

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

function App() {
  return (
    <>
      <CustomCursor />
      <ScrollArrow />
      <Toaster position="top-right" />

      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>

          {/* Public Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />

          <Route
            path="/signup"
            element={
              <PublicRoute>
                <SignupPage />
              </PublicRoute>
            }
          />

          {/* Protected Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />

            <Route
              path="create-products"
              element={<CreateProductsPage />}
            />

            <Route
              path="all-orders"
              element={<AllOrdersPage />}
            />

            <Route
              path="create-category"
              element={<CreateCategoryPage />}
            />

            <Route
              path="all-admins"
              element={<AllAdminsPage />}
            />

            <Route
              path="promo-codes"
              element={<PromoCodesPage />}
            />

            <Route
              path="popup-manager"
              element={<PopupManagerPage />}
            />

            <Route
              path="abandoned-carts"
              element={<AbandonedCartsPage />}
            />

            <Route
              path="newsletter"
              element={<NewsletterBroadcastPage />}
            />
          </Route>

          {MAINTENANCE_MODE ? (
            <>
              <Route path="/" element={<MaintenancePage />} />
              <Route path="*" element={<MaintenancePage />} />
            </>
          ) : (
            <>
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/category/:categoryId" element={<CategoryProducts />} />
              <Route path="/discounts" element={<CollectionPage type="discounts" />} />
              <Route path="/trending" element={<CollectionPage type="trending" />} />
              <Route path="/new-arrivals" element={<CollectionPage type="new-arrivals" />} />
              <Route path="/occasion/:occasionId" element={<OccasionLookbookPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              {/* Root */}
              <Route
                path="/"
                element={<HomePage/>}
              />

              {/* Any unknown URL */}
              <Route
                path="*"
                element={<Navigate to="/" replace />}
              />
            </>
          )}

          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
}

export default App;