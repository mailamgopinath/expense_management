
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import Toast from "../components/Toast";
import "../styles/Auth.css";

function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState("");

    // Open the dashboard 3 seconds after a successful login
    useEffect(() => {
        if (!success) return;

        const timer = setTimeout(() => navigate("/dashboard"), 3000);

        return () => clearTimeout(timer);
    }, [success, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await api.post(
                "/auth/login",
                { email, password }
            );

            setMessage("");
            setSuccess(response.data.message || "Login successful");

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Login failed"
            );
        }
    };

    return (
        <div>
            <Toast />

            {success && <Toast text={success} duration={3000} />}

            <h2>User Login</h2>

            <form onSubmit={handleSubmit}>

                <input
                    type="email"
                    placeholder="Enter Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <br /><br />

                <input
                    type="password"
                    placeholder="Enter Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                <br /><br />

                <button type="submit" disabled={Boolean(success)}>
                    {success ? "Opening dashboard..." : "Login"}
                </button>

            </form>

            <p>{message}</p>

            <Link to="/forgot-password">
                Forgot Password?
            </Link>

            <br /><br />

            <Link to="/register">
                Create New Account
            </Link>

        </div>
    );
}

export default Login;
