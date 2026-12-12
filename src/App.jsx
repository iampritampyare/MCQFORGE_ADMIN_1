import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ToastContainer } from "./components/common/Toast";
import { AdminLayout } from "./layouts/AdminLayout";
import { LoginPage } from "./pages/LoginPage";
import { SignUpPage } from "./pages/SignUpPage";
import { DashboardPage } from "./pages/DashboardPage";
import { SubjectsPage } from "./pages/SubjectsPage";
import { SubSubjectsPage } from "./pages/SubSubjectsPage";
import { ChaptersPage } from "./pages/ChaptersPage";
import { QuestionsPage } from "./pages/QuestionsPage";
import { CsvImportPage } from "./pages/CsvImportPage";

function ProtectedRoute({ children }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function App() {
  return (
    <Router>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/signup-admino-1234-56799-104" element={<SignUpPage />} />

        {/* Protected Admin Console */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="subjects" element={<SubjectsPage />} />
          <Route path="sub-subjects" element={<SubSubjectsPage />} />
          <Route path="chapters" element={<ChaptersPage />} />
          <Route path="questions" element={<QuestionsPage />} />
          <Route path="csv-import" element={<CsvImportPage />} />
          {/* Backward-compatible route alias from original ADMIN */}
          <Route path="class" element={<CsvImportPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
