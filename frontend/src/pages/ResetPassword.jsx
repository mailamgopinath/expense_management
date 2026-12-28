
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/Auth.css";

function ResetPassword() {

    const { token } = useParams();
    const navigate = useNavigate();

    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await api.post(
                `/auth/reset-password/${token}`,
                { password }
            );

            setMessage(response.data.message);

            navigate("/login");

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Password reset failed"
            );
        }
    };

    return (
        <div>
            <h2>Reset Password</h2>

            <form onSubmit={handleSubmit}>

                <input
                    type="password"
                    placeholder="Enter New Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength="8"
                    required
                />

                <br /><br />

                <button type="submit">
                    Reset Password
                </button>

            </form>

            <p>{message}</p>
        </div>
    );
}

export default ResetPassword;
