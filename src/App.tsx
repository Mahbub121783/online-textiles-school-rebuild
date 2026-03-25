import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/components/ThemeProvider";
import Index from "./pages/Index";

// Lazy-loaded routes
const NotFound = lazy(() => import("./pages/NotFound"));
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const CourseCatalog = lazy(() => import("./pages/courses/CourseCatalog"));
const CourseDetail = lazy(() => import("./pages/courses/CourseDetail"));
const CartPage = lazy(() => import("./pages/cart/CartPage"));
const Checkout = lazy(() => import("./pages/cart/Checkout"));
const DashboardLayout = lazy(() => import("./pages/dashboard/DashboardLayout"));
const DashboardOverview = lazy(() => import("./pages/dashboard/DashboardOverview"));
const MyCourses = lazy(() => import("./pages/dashboard/MyCourses"));
const MyEbooks = lazy(() => import("./pages/dashboard/MyEbooks"));
const WalletPage = lazy(() => import("./pages/dashboard/WalletPage"));
const SettingsPage = lazy(() => import("./pages/dashboard/SettingsPage"));
const QuizzesPage = lazy(() => import("./pages/dashboard/QuizzesPage"));
const AssignmentsPage = lazy(() => import("./pages/dashboard/AssignmentsPage"));
const CertificatesPage = lazy(() => import("./pages/dashboard/CertificatesPage"));
const ReferralsPage = lazy(() => import("./pages/dashboard/ReferralsPage"));
const InvoicesPage = lazy(() => import("./pages/dashboard/InvoicesPage"));
const InstructorLayout = lazy(() => import("./pages/instructor/InstructorLayout"));
const InstructorDashboard = lazy(() => import("./pages/instructor/InstructorDashboard"));
const InstructorCourses = lazy(() => import("./pages/instructor/InstructorCourses"));
const CourseBuilder = lazy(() => import("./pages/instructor/CourseBuilder"));
const InstructorQuizzes = lazy(() => import("./pages/instructor/InstructorQuizzes"));
const InstructorAssignments = lazy(() => import("./pages/instructor/InstructorAssignments"));
const RevenueDashboard = lazy(() => import("./pages/instructor/RevenueDashboard"));
const InstructorStudents = lazy(() => import("./pages/instructor/InstructorStudents"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminCourses = lazy(() => import("./pages/admin/AdminCourses"));
const AdminHeroSlides = lazy(() => import("./pages/admin/AdminHeroSlides"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminActivity = lazy(() => import("./pages/admin/AdminActivity"));
const AdminCoupons = lazy(() => import("./pages/admin/AdminCoupons"));
const LessonPlayer = lazy(() => import("./pages/learn/LessonPlayer"));
const QuizPlayer = lazy(() => import("./pages/quiz/QuizPlayer"));
const AssignmentSubmit = lazy(() => import("./pages/assignment/AssignmentSubmit"));
const EbookCatalog = lazy(() => import("./pages/ebooks/EbookCatalog"));
const EbookDetail = lazy(() => import("./pages/ebooks/EbookDetail"));
const PaymentSuccess = lazy(() => import("./pages/payment/PaymentSuccess"));
const PaymentCancel = lazy(() => import("./pages/payment/PaymentCancel"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-pulse text-muted-foreground font-heading">Loading...</div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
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
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
