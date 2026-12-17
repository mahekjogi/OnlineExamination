
import type { ReactNode } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";

import Subjects from "./pages/teacher/Subjects";
import ExamManagement from "./pages/teacher/ExamManagement";
import QuestionManagement from "./pages/teacher/QuestionManagement";

import StudentExams from "./pages/student/StudentExams";
import StudentExamQuestions from "./pages/student/StudentExamQuestions";
import MyResults from "./pages/student/MyResults";

import RoleManagement from "./pages/admin/RoleManagement";
import RolePermissionManagement from "./pages/admin/RolePermissionManagement";
import UserManagement from "./pages/admin/UserManagement";
import ResultsManagement from "./pages/admin/ResultsManagement";

import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import DashboardLayout from "./layouts/DashboardLayout";


// --------------------------------------------------
// GET ROLE NAME
// --------------------------------------------------

function getRoleName(user: any): string {
    if (!user) {
        return "";
    }

    if (typeof user.role === "string") {
        return user.role.toLowerCase();
    }

    if (typeof user.roleName === "string") {
        return user.roleName.toLowerCase();
    }

    if (
        typeof user.role === "object" &&
        user.role !== null
    ) {
        return String(user.role.name || "").toLowerCase();
    }

    return "";
}


// --------------------------------------------------
// UNAUTHORIZED PAGE
// --------------------------------------------------

function Unauthorized() {
    return (
        <div className="mt-20 text-center">
            <h1 className="text-3xl font-bold">
                403 - Access Denied
            </h1>

            <p className="mt-3">
                You do not have permission to access this page.
            </p>
        </div>
    );
}


// --------------------------------------------------
// ROLE-ONLY ROUTE
// --------------------------------------------------

interface RoleOnlyProps {
    allowedRoles: string[];
    children: ReactNode;
}

function RoleOnly({
    allowedRoles,
    children
}: RoleOnlyProps) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="p-6 text-center text-gray-600">
                Loading...
            </div>
        );
    }

    const roleName = getRoleName(user);

    if (!allowedRoles.includes(roleName)) {
        return <Unauthorized />;
    }

    return <>{children}</>;
}


// --------------------------------------------------
// EXAMS PAGE
// --------------------------------------------------

function ExamsPage() {
    const { user } = useAuth();

    const roleName = getRoleName(user);

    if (roleName === "student") {
        return <StudentExams />;
    }

    return <ExamManagement />;
}


// --------------------------------------------------
// APP
// --------------------------------------------------

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>

                <Routes>

                    {/* ROOT */}

                    <Route
                        path="/"
                        element={
                            <Navigate
                                to="/dashboard"
                                replace
                            />
                        }
                    />


                    {/* GUEST ROUTES */}

                    <Route
                        path="/login"
                        element={
                            <GuestRoute>
                                <Login />
                            </GuestRoute>
                        }
                    />

                    <Route
                        path="/register"
                        element={
                            <GuestRoute>
                                <Register />
                            </GuestRoute>
                        }
                    />

                    <Route
                        path="/forgot-password"
                        element={<ForgotPassword />}
                    />

                    <Route
                        path="/reset-password"
                        element={<ResetPassword />}
                    />


                    {/* PROTECTED DASHBOARD LAYOUT */}

                    <Route
                        element={
                            <ProtectedRoute>
                                <DashboardLayout />
                            </ProtectedRoute>
                        }
                    >

                        {/* DASHBOARD */}

                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute
                                    permission="dashboard.view"
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />


                        {/* SUBJECTS */}

                        <Route
                            path="/subjects"
                            element={
                                <ProtectedRoute
                                    permission="subjects.view"
                                >
                                    <Subjects />
                                </ProtectedRoute>
                            }
                        />


                        {/* EXAMS */}

                        <Route
                            path="/exams"
                            element={
                                <ProtectedRoute
                                    permission="exams.view"
                                >
                                    <ExamsPage />
                                </ProtectedRoute>
                            }
                        />


                        {/* QUESTIONS MANAGEMENT */}

                        <Route
                            path="/questions"
                            element={
                                <ProtectedRoute
                                    permission="questions.view"
                                >
                                    <QuestionManagement />
                                </ProtectedRoute>
                            }
                        />


                        {/* STUDENT EXAM QUESTIONS */}

                        <Route
                            path="/student/exams/:examId/questions"
                            element={
                                <ProtectedRoute
                                    permission="exams.view"
                                >
                                    <RoleOnly allowedRoles={["student"]}>
                                        <StudentExamQuestions />
                                    </RoleOnly>
                                </ProtectedRoute>
                            }
                        />


                        {/* STUDENT RESULTS */}

                        <Route
                            path="/student/my-results"
                            element={
                                <ProtectedRoute
                                    permission="results.view"
                                >
                                    <RoleOnly allowedRoles={["student"]}>
                                        <MyResults />
                                    </RoleOnly>
                                </ProtectedRoute>
                            }
                        />


                        {/* ROLE MANAGEMENT */}

                        <Route
                            path="/admin/roles"
                            element={
                                <ProtectedRoute
                                    permission="roles.view"
                                >
                                    <RoleManagement />
                                </ProtectedRoute>
                            }
                        />


                        {/* ROLE PERMISSIONS */}

                        <Route
                            path="/admin/role-permissions"
                            element={
                                <ProtectedRoute
                                    permission="permissions.view"
                                >
                                    <RolePermissionManagement />
                                </ProtectedRoute>
                            }
                        />


                        {/* USER MANAGEMENT */}

                        <Route
                            path="/admin/users"
                            element={
                                <ProtectedRoute
                                    permission="users.view"
                                >
                                    <UserManagement />
                                </ProtectedRoute>
                            }
                        />


                        {/* RESULTS MANAGEMENT */}

                        <Route
                            path="/admin/results"
                            element={
                                <ProtectedRoute
                                    permission="results.view"
                                >
                                    <RoleOnly
                                        allowedRoles={["admin", "teacher"]}
                                    >
                                        <ResultsManagement />
                                    </RoleOnly>
                                </ProtectedRoute>
                            }
                        />

                    </Route>


                    {/* UNAUTHORIZED */}

                    <Route
                        path="/unauthorized"
                        element={<Unauthorized />}
                    />


                    {/* NOT FOUND */}

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/dashboard"
                                replace
                            />
                        }
                    />

                </Routes>

            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
