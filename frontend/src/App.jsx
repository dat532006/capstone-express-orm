import { Navigate, Route, Routes, useLocation } from "react-router";
import { useAuth } from "./auth/auth-context.js";
import { Layout } from "./components/Layout.jsx";
import { ErrorMessage, Spinner } from "./components/Status.jsx";
import { CreateImagePage } from "./pages/CreateImagePage.jsx";
import { EditProfilePage } from "./pages/EditProfilePage.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { ImageDetailPage } from "./pages/ImageDetailPage.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { SearchPage } from "./pages/SearchPage.jsx";

export function App() {
  const { status, notice, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") return <Spinner />;
  if (status === "error") return <ErrorMessage message={notice} onRetry={retry} />;

  if (status === "guest") {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LandingPage form="login" />} />
        <Route path="/register" element={<LandingPage form="register" />} />
        <Route path="*" element={<Navigate to="/login" state={{ from: location }} replace />} />
      </Routes>
    );
  }

  // Đăng nhập xong thì quay lại trang người dùng định mở trước đó.
  const backToPage = <Navigate to={location.state?.from ?? "/"} replace />;
  return (
    <Routes>
      <Route path="/login" element={backToPage} />
      <Route path="/register" element={backToPage} />
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/images/:hinhId" element={<ImageDetailPage />} />
        <Route path="/create" element={<CreateImagePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/edit" element={<EditProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
