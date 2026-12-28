
import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/Budget.css";

const today = new Date();

const initialForm = {
    category_id: "",
    budget_amount: "",
    budget_month: String(today.getMonth() + 1),
    budget_year: String(today.getFullYear())
};

function BudgetManagement() {
    const [budgets, setBudgets] = useState([]);
    const [categories, setCategories] = useState([]);
    const [summary, setSummary] = useState({
        totalBudget: 0,
        totalSpent: 0,
        remainingBudget: 0
    });

    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(
        String(today.getMonth() + 1)
    );
    const [selectedYear, setSelectedYear] = useState(
        String(today.getFullYear())
    );
    const [loading, setLoading] = useState(false);

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const years = Array.from(
        { length: 7 },
        (_, index) => today.getFullYear() - 3 + index
    );

    // Fetch Expense Categories
    const fetchCategories = async () => {
        try {
            const response = await api.get("/categories", {
                params: { type: "expense" }
            });

            setCategories(response.data.categories || []);
        } catch (error) {
            console.error("Category loading error:", error);
        }
    };

    // Fetch Monthly Budgets
    const fetchBudgets = async () => {
        try {
            setLoading(true);

            const response = await api.get("/budgets", {
                params: {
                    month: selectedMonth,
                    year: selectedYear
                }
            });

            setBudgets(response.data.budgets || []);

            setSummary(
                response.data.summary || {
                    totalBudget: 0,
                    totalSpent: 0,
                    remainingBudget: 0
                }
            );

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to load budgets"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    useEffect(() => {
        fetchBudgets();
    }, [selectedMonth, selectedYear]);

    // Form Input Change
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Add / Update Budget
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const data = {
                category_id: Number(form.category_id),
                budget_amount: Number(form.budget_amount),
                budget_month: Number(form.budget_month),
                budget_year: Number(form.budget_year)
            };

            if (editingId) {
                await api.put(`/budgets/${editingId}`, data);
                alert("Budget updated successfully");
            } else {
                await api.post("/budgets", data);
                alert("Budget created successfully");
            }

            setForm(initialForm);
            setEditingId(null);

            setSelectedMonth(String(data.budget_month));
            setSelectedYear(String(data.budget_year));

            // Refresh data after saving
            const response = await api.get("/budgets", {
                params: {
                    month: data.budget_month,
                    year: data.budget_year
                }
            });

            setBudgets(response.data.budgets || []);
            setSummary(response.data.summary);

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save budget"
            );
        }
    };

    // Edit Budget
    const handleEdit = (budget) => {
        setEditingId(budget.id);

        setForm({
            category_id: String(budget.category_id),
            budget_amount: String(budget.budget_amount),
            budget_month: String(budget.budget_month),
            budget_year: String(budget.budget_year)
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Delete Budget
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this budget?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/budgets/${id}`);

            alert("Budget deleted successfully");
            fetchBudgets();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete budget"
            );
        }
    };

    // Cancel Editing
    const handleCancel = () => {
        setEditingId(null);
        setForm(initialForm);
    };

    const formatCurrency = (amount) => {
        return Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });
    };

    return (
        <div className="budget-page">

            {/* Page Header */}
            <div className="budget-header">
                <div>
                    <h1>Budget Management</h1>
                    <p>Plan your monthly spending and track your budget.</p>
                </div>
            </div>

            {/* Budget Summary */}
            <div className="budget-summary">

                <div className="budget-summary-card">
                    <span>Total Budget</span>
                    <h2>{formatCurrency(summary.totalBudget)}</h2>
                </div>

                <div className="budget-summary-card">
                    <span>Total Spent</span>
                    <h2 className="spent-color">
                        {formatCurrency(summary.totalSpent)}
                    </h2>
                </div>

                <div className="budget-summary-card">
                    <span>Remaining Budget</span>
                    <h2 className={
                        summary.remainingBudget < 0
                            ? "exceeded-color"
                            : "remaining-color"
                    }>
                        {formatCurrency(summary.remainingBudget)}
                    </h2>
                </div>

            </div>

            {/* Add Budget Form */}
            <div className="budget-form-card">

                <h2>
                    {editingId ? "Edit Budget" : "Create Monthly Budget"}
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="budget-form-grid">

                        <div>
                            <label>Expense Category *</label>

                            <select
                                name="category_id"
                                value={form.category_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select Category</option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>Monthly Budget Amount (₹) *</label>

                            <input
                                type="number"
                                name="budget_amount"
                                placeholder="Enter budget amount"
                                min="0.01"
                                step="0.01"
                                value={form.budget_amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>Month *</label>

                            <select
                                name="budget_month"
                                value={form.budget_month}
                                onChange={handleChange}
                                required
                            >
                                {months.map((month, index) => (
                                    <option
                                        key={month}
                                        value={index + 1}
                                    >
                                        {month}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>Year *</label>

                            <select
                                name="budget_year"
                                value={form.budget_year}
                                onChange={handleChange}
                                required
                            >
                                {years.map((year) => (
                                    <option key={year} value={year}>
                                        {year}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                    <div className="budget-form-actions">

                        <button
                            type="submit"
                            className="budget-submit-btn"
                        >
                            {editingId ? "Update Budget" : "Create Budget"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="budget-cancel-btn"
                                onClick={handleCancel}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>
            </div>

            {/* Monthly Budget List */}
            <div className="budget-list-card">

                <div className="budget-list-header">
                    <h2>Category-wise Budget Overview</h2>

                    <div className="budget-month-filter">

                        <select
                            value={selectedMonth}
                            onChange={(e) =>
                                setSelectedMonth(e.target.value)
                            }
                        >
                            {months.map((month, index) => (
                                <option
                                    key={month}
                                    value={index + 1}
                                >
                                    {month}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedYear}
                            onChange={(e) =>
                                setSelectedYear(e.target.value)
                            }
                        >
                            {years.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>

                    </div>
                </div>

                {loading ? (
                    <p className="budget-empty">Loading budgets...</p>
                ) : budgets.length === 0 ? (
                    <p className="budget-empty">
                        No budgets found for this month.
                        Create your first monthly budget.
                    </p>
                ) : (

                    <div className="budget-list">

                        {budgets.map((budget) => {

                            const percentage = Number(budget.percentage);
                            const progressWidth = Math.min(
                                Math.max(percentage, 0),
                                100
                            );

                            return (
                                <div
                                    className="budget-item"
                                    key={budget.id}
                                >

                                    <div className="budget-item-header">

                                        <div>
                                            <h3>{budget.category_name}</h3>

                                            <span>
                                                Budget: {formatCurrency(
                                                    budget.budget_amount
                                                )}
                                            </span>
                                        </div>

                                        <div className="budget-item-actions">

                                            <button
                                                className="budget-edit-btn"
                                                onClick={() =>
                                                    handleEdit(budget)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="budget-delete-btn"
                                                onClick={() =>
                                                    handleDelete(budget.id)
                                                }
                                            >
                                                Delete
                                            </button>

                                        </div>

                                    </div>

                                    <div className="budget-progress-info">

                                        <span>
                                            Spent: {formatCurrency(
                                                budget.spent_amount
                                            )}
                                        </span>

                                        <span>
                                            {percentage.toFixed(1)}%
                                        </span>

                                    </div>

                                    <div className="budget-progress-track">

                                        <div
                                            className={`budget-progress-fill ${budget.status}`}
                                            style={{
                                                width: `${progressWidth}%`
                                            }}
                                        />

                                    </div>

                                    <div className="budget-item-footer">

                                        <span>
                                            {budget.remaining_amount >= 0
                                                ? `Remaining: ${formatCurrency(
                                                    budget.remaining_amount
                                                )}`
                                                : `Exceeded by: ${formatCurrency(
                                                    Math.abs(
                                                        budget.remaining_amount
                                                    )
                                                )}`
                                            }
                                        </span>

                                        <span
                                            className={`budget-status ${budget.status}`}
                                        >
                                            {budget.status === "exceeded"
                                                ? "Budget Exceeded"
                                                : budget.status === "warning"
                                                    ? "Near Budget Limit"
                                                    : "Within Budget"
                                            }
                                        </span>

                                    </div>

                                    {budget.status === "exceeded" && (
                                        <div className="budget-alert exceeded">
                                            Alert: You have exceeded your
                                            {budget.category_name} budget.
                                        </div>
                                    )}

                                    {budget.status === "warning" && (
                                        <div className="budget-alert warning">
                                            Warning: You have used at least
                                            80% of your budget.
                                        </div>
                                    )}

                                </div>
                            );
                        })}

                    </div>
                )}

            </div>

        </div>
    );
}

export default BudgetManagement;
