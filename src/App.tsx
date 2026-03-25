import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import CourseCatalog from "./pages/courses/CourseCatalog";
import CourseDetail from "./pages/courses/CourseDetail";
import CartPage from "./pages/cart/CartPage";
import Checkout from "./pages/cart/Checkout";
import DashboardLayout from "./pages/dashboard/DashboardLayout";
import DashboardOverview from "./pages/dashboard/DashboardOverview";
import MyCourses from "./pages/dashboard/MyCourses";
import MyEbooks from "./pages/dashboard/MyEbooks";
import WalletPage from "./pages/dashboard/WalletPage";
import SettingsPage from "./pages/dashboard/SettingsPage";
import QuizzesPage from "./pages/dashboard/QuizzesPage";
import AssignmentsPage from "./pages/dashboard/AssignmentsPage";
import CertificatesPage from "./pages/dashboard/CertificatesPage";
import ReferralsPage from "./pages/dashboard/ReferralsPage";
import InvoicesPage from "./pages/dashboard/InvoicesPage";
import InstructorLayout from "./pages/instructor/InstructorLayout";
import InstructorDashboard from "./pages/instructor/InstructorDashboard";
import InstructorCourses from "./pages/instructor/InstructorCourses";
import CourseBuilder from "./pages/instructor/CourseBuilder";
import InstructorQuizzes from "./pages/instructor/InstructorQuizzes";
import InstructorAssignments from "./pages/instructor/InstructorAssignments";
import RevenueDashboard from "./pages/instructor/RevenueDashboard";
import InstructorStudents from "./pages/instructor/InstructorStudents";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminHeroSlides from "./pages/admin/AdminHeroSlides";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminActivity from "./pages/admin/AdminActivity";
import AdminCoupons from "./pages/admin/AdminCoupons";
import LessonPlayer from "./pages/learn/LessonPlayer";
import QuizPlayer from "./pages/quiz/QuizPlayer";
import AssignmentSubmit from "./pages/assignment/AssignmentSubmit";
import EbookCatalog from "./pages/ebooks/EbookCatalog";
import EbookDetail from "./pages/ebooks/EbookDetail";
import PaymentSuccess from "./pages/payment/PaymentSuccess";
import PaymentCancel from "./pages/payment/PaymentCancel";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/courses" element={<CourseCatalog />} />
            <Route path="/courses/:slug" element={<CourseDetail />} />
            <Route path="/ebooks" element={<EbookCatalog />} />
            <Route path="/ebooks/:slug" element={<EbookDetail />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/payment/success" element={<PaymentSuccess />} />
            <Route path="/payment/cancel" element={<PaymentCancel />} />
            <Route path="/auth/login" element={<Login />} />
            <Route path="/auth/register" element={<Register />} />
            <Route path="/auth/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/profile" element={<Navigate to="/dashboard" replace />} />
            {/* Student Dashboard */}
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="courses" element={<MyCourses />} />
              <Route path="ebooks" element={<MyEbooks />} />
              <Route path="quizzes" element={<QuizzesPage />} />
              <Route path="assignments" element={<AssignmentsPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="referrals" element={<ReferralsPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            {/* Instructor Portal */}
            <Route path="/instructor" element={<InstructorLayout />}>
              <Route index element={<InstructorDashboard />} />
              <Route path="courses" element={<InstructorCourses />} />
              <Route path="courses/new" element={<CourseBuilder />} />
              <Route path="courses/:courseId" element={<CourseBuilder />} />
              <Route path="quizzes" element={<InstructorQuizzes />} />
              <Route path="assignments" element={<InstructorAssignments />} />
              <Route path="revenue" element={<RevenueDashboard />} />
              <Route path="students" element={<InstructorStudents />} />
            </Route>
            {/* Admin Panel */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="hero-slides" element={<AdminHeroSlides />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="activity" element={<AdminActivity />} />
            </Route>
            <Route path="/learn/:courseSlug/:lessonId" element={<LessonPlayer />} />
            <Route path="/quiz/:quizId" element={<QuizPlayer />} />
            <Route path="/assignment/:assignmentId" element={<AssignmentSubmit />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
