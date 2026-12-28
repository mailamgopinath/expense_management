
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import api from "../services/api";
import "../styles/Dashboard.css";

function Dashboard() {
    const navigate = useNavigate();
    const { user } = useOutletContext();

    const [incomes, setIncomes] = useState([]);
    const [totalIncome, setTotalIncome] = useState(0);
    const [totalExpense, setTotalExpense] = useState(0);
    const [loading, setLoading] = useState(true);

    // FETCH DASHBOARD DATA
    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const [incomeResponse, expenseResponse] = await Promise.all([
                    api.get("/incomes"),
                    api.get("/expenses")
                ]);

                setTotalExpense(
                    Number(expenseResponse.data.totalExpense) || 0
                );

                setIncomes(incomeResponse.data.incomes || []);

                setTotalIncome(
                    Number(incomeResponse.data.totalIncome) || 0
                );

            } catch (error) {
                console.error("Dashboard error:", error);

                if (error.response?.status === 401) {
                    navigate("/login", { replace: true });
                }

            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [navigate]);

    // FORMAT CURRENCY
    const formatCurrency = (amount) => {
        return Number(amount).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });
    };

    // FORMAT DATE
    const formatDate = (date) => {
        const dateString = typeof date === "string"
            ? date.slice(0, 10)
            : new Date(date).toLocaleDateString("en-CA");

        const [year, month, day] = dateString.split("-");

        return `${day}-${month}-${year}`;
    };

    const balance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0
        ? `${((balance / totalIncome) * 100).toFixed(1)}%`
        : "--";

    if (loading) {
        return (
            <div className="dashboard-loading">
                Loading Dashboard...
            </div>
        );
    }

    return (
        <div className="dashboard-content">
                {/* SUMMARY CARDS */}

                <section className="dashboard-stats">

                    <div className="stat-card income-stat">

                        <div className="stat-top">
                            <span>Total Income</span>
                            <div className="stat-icon">↗</div>
                        </div>

                        <h2>{formatCurrency(totalIncome)}</h2>

                        <p>All recorded income</p>

                    </div>


                    <div className="stat-card expense-stat">

                        <div className="stat-top">
                            <span>Total Expenses</span>
                            <div className="stat-icon">↘</div>
                        </div>

                        <h2>{formatCurrency(totalExpense)}</h2>

                        <p>All recorded expenses</p>

                    </div>


                    <div className="stat-card balance-stat">

                        <div className="stat-top">
                            <span>Available Balance</span>
                            <div className="stat-icon">₹</div>
                        </div>

                        <h2>{formatCurrency(balance)}</h2>

                        <p>Income minus expenses</p>

                    </div>


                    <div className="stat-card savings-stat">

                        <div className="stat-top">
                            <span>Savings Rate</span>
                            <div className="stat-icon">%</div>
                        </div>

                        <h2>{savingsRate}</h2>

                        <p>Share of income not spent</p>

                    </div>

                </section>


                {/* QUICK ACTIONS */}

                <section className="dashboard-section">

                    <div className="section-heading">
                        <h2>Quick Actions</h2>
                        <p>Manage your finances easily</p>
                    </div>

                    <div className="quick-actions">

                        <Link to="/income" className="quick-action income-action">
                            <div className="quick-icon">+</div>
                            <div>
                                <h3>Add Income</h3>
                                <p>Record your income</p>
                            </div>
                        </Link>

                        <Link to="/expenses" className="quick-action expense-action">
                            <div className="quick-icon">−</div>
                            <div>
                                <h3>Add Expense</h3>
                                <p>Track your spending</p>
                            </div>
                        </Link>

                        <Link to="/budget" className="quick-action budget-action">
                            <div className="quick-icon">₹</div>
                            <div>
                                <h3>Set Budget</h3>
                                <p>Manage your budget</p>
                            </div>
                        </Link>

                    </div>

                </section>


                {/* INCOME SUMMARY */}

                <section className="dashboard-section">

                    <div className="section-heading">
                        <div>
                            <h2>Income Overview</h2>
                            <p>Your recorded income sources</p>
                        </div>

                        <Link to="/income" className="view-all">
                            View All
                        </Link>
                    </div>

                    <div className="income-overview-card">

                        <div className="overview-total">
                            <div>
                                <p>Total Recorded Income</p>
                                <h2>{formatCurrency(totalIncome)}</h2>
                            </div>

                            <div className="overview-icon">
                                ↗
                            </div>
                        </div>

                        <div className="income-list">

                            {incomes.length > 0 ? (

                                incomes.slice(0, 5).map((income) => (

                                    <div
                                        className="income-list-item"
                                        key={income.id}
                                    >

                                        <div className="income-info">

                                            <div className="income-item-icon">
                                                ₹
                                            </div>

                                            <div>
                                                <h4>{income.source}</h4>
                                                <p>{income.category}</p>
                                            </div>

                                        </div>

                                        <div className="income-details">
                                            <h4>
                                                + {formatCurrency(income.amount)}
                                            </h4>

                                            <p>
                                                {formatDate(income.income_date)}
                                            </p>
                                        </div>

                                    </div>

                                ))

                            ) : (

                                <div className="empty-income">
                                    <h3>No Income Records</h3>
                                    <p>Start by adding your first income.</p>

                                    <Link to="/income">
                                        Add Income
                                    </Link>
                                </div>

                            )}

                        </div>

                    </div>

                </section>


                {/* FOOTER */}

                <footer className="dashboard-footer">
                    <p>
                        © 2026 MoneyTrack. Smart Expense Management.
                    </p>
                </footer>

        </div>
    );
}

export default Dashboard;
