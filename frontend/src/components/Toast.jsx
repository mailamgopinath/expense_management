import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Toast.css";
function Toast({ text, duration = 4000 }) {

    const location = useLocation();
    const navigate = useNavigate();
    const [message, setMessage] = useState(text || location.state?.success || "");
    useEffect(() => {
        if (!text && location.state?.success) {
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [text, location, navigate]);
    useEffect(() => {
        if (!message) return;

        const timer = setTimeout(() => setMessage(""), duration);

        return () => clearTimeout(timer);
    }, [message, duration]);
    if (!message) return null;
    return createPortal(
        <div
            className="toast"
            role="status"
            style={{ "--toast-time": `${duration}ms` }}
        >
            <span className="toast-icon" aria-hidden="true">✓</span>
            <div>
                <strong>Success</strong>
                <p>{message}</p>
            </div>
            <button
                type="button"
                className="toast-close"
                aria-label="Close message"
                onClick={() => setMessage("")}
            >
                ×
            </button>
        </div>,
        document.body
    );
}
export default Toast;
