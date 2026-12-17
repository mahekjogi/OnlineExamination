
import { useState, type FormEvent } from "react";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!email.trim()) {
            setMessage("Please enter your email address.");
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const response = await fetch(
                "http://127.0.0.1:5000/api/auth/forgot-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email: email.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(
                    data.message || "Unable to submit request."
                );
                return;
            }

            setMessage(
                data.message ||
                "If an account exists with this email, a reset link will be sent."
            );

        } catch (error) {
            console.error("Forgot password error:", error);
            setMessage("Unable to connect to backend.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>

                <h2 style={styles.heading}>
                    Forgot Password
                </h2>

                <p style={styles.description}>
                    Enter your registered email address
                </p>

                <form onSubmit={handleSubmit}>

                    <label style={styles.label}>
                        Email Address
                    </label>

                    <input
                        type="email"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={styles.input}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            ...styles.button,
                            opacity: loading ? 0.6 : 1,
                        }}
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>

                </form>

                {message && (
                    <p style={styles.message}>
                        {message}
                    </p>
                )}

            </div>
        </div>
    );
};

const styles = {
    container: {
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f3f4f6",
        padding: "20px",
    },

    card: {
        width: "100%",
        maxWidth: "450px",
        padding: "35px",
        backgroundColor: "#ffffff",
        borderRadius: "15px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
        boxSizing: "border-box" as const,
    },

    heading: {
        textAlign: "center" as const,
        fontSize: "28px",
        marginBottom: "10px",
        color: "#1f2937",
    },

    description: {
        textAlign: "center" as const,
        color: "#777777",
        marginBottom: "25px",
        fontSize: "16px",
    },

    label: {
        display: "block",
        marginBottom: "10px",
        fontWeight: "bold",
        color: "#374151",
    },

    input: {
        width: "100%",
        boxSizing: "border-box" as const,
        padding: "14px",
        marginBottom: "20px",
        border: "1px solid #cccccc",
        borderRadius: "8px",
        fontSize: "16px",
        outline: "none",
    },

    button: {
        width: "100%",
        padding: "14px",
        backgroundColor: "#2160ed",
        color: "#ffffff",
        border: "none",
        borderRadius: "8px",
        fontSize: "16px",
        cursor: "pointer",
    },

    message: {
        textAlign: "center" as const,
        marginTop: "20px",
        color: "#2160ed",
    },
};

export default ForgotPassword;
