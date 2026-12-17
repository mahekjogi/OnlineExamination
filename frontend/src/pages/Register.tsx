
import { useState, type FormEvent } from "react";

function Register() {

    const [fullname, setFullname] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleRegister = async (e: FormEvent<HTMLFormElement>) => {

        e.preventDefault();

        setMessage("");
        setLoading(true);
        setSuccess(false);

        try {

            const response = await fetch(
                "http://127.0.0.1:5000/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullname,
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                setMessage(data.message);
                setSuccess(true);

                setFullname("");
                setEmail("");
                setPassword("");

            } else {

                setMessage(data.message || "Registration failed");

            }

        } catch {

            setMessage("Server is not responding. Please try again.");

        } finally {

            setLoading(false);

        }
    };

    return (

        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-10">

            <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg">

                <div className="text-center mb-8">

                    <h2 className="text-3xl font-bold text-blue-600">
                        Create Account
                    </h2>

                    <p className="text-gray-500 mt-2">
                        Register to start your examination journey
                    </p>

                </div>

                <form onSubmit={handleRegister} className="space-y-5">

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Full Name
                        </label>

                        <input
                            type="text"
                            placeholder="Enter your full name"
                            value={fullname}
                            onChange={(e) => setFullname(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Email Address
                        </label>

                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Password
                        </label>

                        <input
                            type="password"
                            placeholder="Create password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            minLength={8}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition duration-200 disabled:opacity-50"
                    >
                        {loading ? "Registering..." : "Register"}
                    </button>

                </form>

                {message && (
                    <p className={`mt-5 text-center text-sm font-medium ${
                        success ? "text-green-600" : "text-red-600"
                    }`}>
                        {message}
                    </p>
                )}

                <p className="text-center text-sm text-gray-600 mt-6">
                    Already have an account?
                    <a href="/login" className="text-blue-600 font-semibold ml-1 hover:underline">
                        Login
                    </a>
                </p>

            </div>

        </div>

    );
}

export default Register;
