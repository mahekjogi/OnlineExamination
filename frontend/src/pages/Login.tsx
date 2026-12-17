
import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const { refreshPermissions } = useAuth();

    const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                "http://127.0.0.1:5000/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email.trim().toLowerCase(),
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Login failed");
                return;
            }

            if (!data.access_token || !data.user) {
                setMessage("Invalid login response from server.");
                return;
            }

            const rawRole = data.user.role;

            const role = (
                typeof rawRole === "string"
                    ? rawRole
                    : rawRole?.name || ""
            ).toLowerCase();

            if (!["admin", "teacher", "student"].includes(role)) {
                setMessage("Invalid user role received from server.");
                return;
            }

            localStorage.setItem("access_token", data.access_token);

            localStorage.setItem(
                "user",
                JSON.stringify({
                    ...data.user,
                    role
                })
            );

            const permissionsLoaded = await refreshPermissions();

            if (!permissionsLoaded) {
                localStorage.removeItem("access_token");
                localStorage.removeItem("user");

                setMessage(
                    "Unable to load permissions. Please try logging in again."
                );

                return;
            }

            // All roles use the same dashboard.
            navigate("/dashboard", { replace: true });

        } catch (error) {
            console.error("Login error:", error);

            setMessage(
                "Server is not responding. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

                <h1 className="mb-2 text-center text-3xl font-bold text-gray-800">
                    Welcome Back
                </h1>

                <p className="mb-6 text-center text-gray-500">
                    Login to your account
                </p>

                <form onSubmit={handleLogin} className="space-y-5">

                    <div>
                        <label className="mb-2 block font-medium text-gray-700">
                            Email
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-2 block font-medium text-gray-700">
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            required
                        />
                    </div>

                    {message && (
                        <p className="text-center text-sm text-red-600">
                            {message}
                        </p>
                    )}

                    <Link
                        to="/forgot-password"
                        className="text-blue-600 hover:underline"
                    >
                        Forgot Password?
                    </Link>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>
            </div>
        </div>
    );
}

export default Login;
