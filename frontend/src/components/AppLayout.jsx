import { useEffect, useState } from "react";
import {
    Link,
    NavLink,
    Outlet,
    useLocation,
    useNavigate
} from "react-router-dom";
import api from "../services/api";
import "../styles/AppLayout.css";

const pageDetails = {
    "/dashboard": {
        title: "Dashboard",
        subtitle: "Welcome back"
    },
    "/income": {
        title: "Income Management",
        subtitle: "Manage and track your income sources"
    },
    "/expenses": {
        title: "Expense Management",
        subtitle: "Track and manage your daily expenses"
    },
    "/recurring-expenses": {
        title: "Recurring Expenses",
        subtitle: "Manage your regular bills and subscriptions"
    },
    "/bills": {
        title: "Bill Payment Reminder",
        subtitle: "Track due dates and pay your bills on time"
    },
    "/wallets": {
        title: "Wallet Management",
        subtitle: "Manage your cash, bank, UPI and credit cards"
    },
    "/budget": {
        title: "Budget Management",
        subtitle: "Plan your monthly spending"
    },
    "/savings": {
        title: "Savings",
        subtitle: "Set goals and track your savings"
    },
    "/categories": {
        title: "Category Management",
        subtitle: "Manage your income and expense categories"
    }
};

const menuItems = [
    { to: "/dashboard", icon: "▦", label: "Dashboard" },
    { to: "/income", icon: "↗", label: "Income Management" },
    { to: "/expenses", icon: "↘", label: "Expense Management" },
    { to: "/recurring-expenses", icon: "↻", label: "Recurring Expenses" },
    { to: "/bills", icon: "◷", label: "Bill Reminders" },
    { to: "/wallets", icon: "▣", label: "Wallets" },
    { to: "/budget", icon: "◈", label: "Budget Management" },
    { to: "/savings", icon: "◎", label: "Savings" },
    { to: "/categories", icon: "▤", label: "Categories" }
];

function AppLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [profileError, setProfileError] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await api.get("/auth/profile");
                setUser(response.data.user);
            } catch (error) {
                if (error.response?.status === 401) {
                    navigate("/login", { replace: true });
                    return;
                }

                setProfileError(
                    error.response?.data?.message ||
                    "Unable to load your profile"
                );
            }
        };

        fetchProfile();
    }, [navigate]);

    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = async () => {
        try {
            await api.post("/auth/logout");
            navigate("/login", { replace: true });
        } catch (error) {
            setProfileError(
                error.response?.data?.message ||
                "Unable to logout"
            );
        }
    };

    const details = pageDetails[location.pathname] || {
        title: "MoneyTrack",
        subtitle: "Expense management"
    };

    if (profileError) {
        return (
            <div className="app-layout-error">
                <h1>Unable to load MoneyTrack</h1>
                <p>{profileError}</p>
                <button type="button" onClick={() => window.location.reload()}>
                    Try again
                </button>
            </div>
        );
    }

    if (!user) {
        return <div className="app-layout-loading">Loading...</div>;
    }

    return (
        <div className="app-layout">
            <aside className={`app-sidebar ${menuOpen ? "open" : ""}`}>
                <Link to="/dashboard" className="app-sidebar-brand">
                    <div className="app-brand-icon">₹</div>
                    <h2>MoneyTrack</h2>
                </Link>

                <nav className="app-sidebar-menu" aria-label="Main navigation">
                    <p className="app-menu-heading">MAIN MENU</p>

                    {menuItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) =>
                                `app-menu-item ${isActive ? "active" : ""}`
                            }
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="app-sidebar-account">
                    <p className="app-menu-heading">ACCOUNT</p>
                    <button
                        type="button"
                        className="app-menu-item app-logout"
                        onClick={handleLogout}
                    >
                        <span>⇥</span>
                        Logout
                    </button>
                </div>
            </aside>

            {menuOpen && (
                <button
                    type="button"
                    className="app-sidebar-overlay"
                    aria-label="Close navigation"
                    onClick={() => setMenuOpen(false)}
                />
            )}

            <header className="app-topbar">
                <button
                    type="button"
                    className="app-menu-toggle"
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    ☰
                </button>

                <div className="app-page-heading">
                    <h1>{details.title}</h1>
                    <p>
                        {location.pathname === "/dashboard"
                            ? `${details.subtitle}, ${user.name}!`
                            : details.subtitle}
                    </p>
                </div>

                <div className="app-user-profile">
                    <div className="app-user-avatar">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h4>{user.name}</h4>
                        <p>{user.email}</p>
                    </div>
                </div>
            </header>

            <main className="app-main">
                <Outlet context={{ user }} />
            </main>
        </div>
    );
}

export default AppLayout;
