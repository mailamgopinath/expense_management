
import React, { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/RecurringExpense.css";

const initialForm = {
    title: "",
    category: "",
    amount: "",
    frequency: "monthly",
    start_date: "",
    end_date: "",
    description: ""
};

function RecurringExpense() {
    const [expenses, setExpenses] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
    });

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const response = await api.get("/recurring-expenses");
            setExpenses(response.data);
            setError("");
        } catch (error) {
            console.error(error);
            setError("Unable to load recurring expenses.");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.title.trim() || !form.category.trim()) {
            alert("Please enter expense title and category.");
            return;
        }

        if (Number(form.amount) <= 0 || !form.amount) {
            alert("Enter a valid expense amount.");
            return;
        }

        if (!form.start_date) {
            alert("Please select a start date.");
            return;
        }

        try {
            const payload = {
                ...form,
                amount: Number(form.amount),
                end_date: form.end_date || null
            };

            if (editingId) {
                await api.put(
                    `/recurring-expenses/${editingId}`,
                    payload
                );
                alert("Recurring expense updated successfully");
            } else {
                await api.post("/recurring-expenses", payload);
                alert("Recurring expense created successfully");
            }

            setForm(initialForm);
            setEditingId(null);
            fetchExpenses();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save recurring expense"
            );
        }
    };

    const handleEdit = (expense) => {
        setEditingId(expense.id);

        setForm({
            title: expense.title,
            category: expense.category,
            amount: expense.amount,
            frequency: expense.frequency,
            start_date: String(expense.start_date).slice(0, 10),
            end_date: expense.end_date
                ? String(expense.end_date).slice(0, 10)
                : "",
            description: expense.description || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this recurring expense?")) {
            return;
        }

        try {
            await api.delete(`/recurring-expenses/${id}`);
            fetchExpenses();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete recurring expense"
            );
        }
    };

    const handleStatus = async (expense) => {
        const newStatus =
            expense.status === "active" ? "paused" : "active";

        try {
            await api.patch(
                `/recurring-expenses/${expense.id}/status`,
                { status: newStatus }
            );

            fetchExpenses();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to update status"
            );
        }
    };

    const cancelEdit = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const formatDate = (date) => {
        if (!date) return "-";

        const [year, month, day] = String(date)
            .slice(0, 10)
            .split("-");

        return `${day}-${month}-${year}`;
    };

    const totalMonthly = expenses
        .filter((item) => item.status === "active")
        .reduce((total, item) => {
            const amount = Number(item.amount);

            if (item.frequency === "monthly") return total + amount;
            if (item.frequency === "weekly") return total + amount * 52 / 12;
            if (item.frequency === "daily") return total + amount * 365 / 12;
            if (item.frequency === "yearly") return total + amount / 12;

            return total;
        }, 0);

    const activeCount = expenses.filter(
        (item) => item.status === "active"
    ).length;

    return (
        <div className="recurring-container">

            <div className="recurring-header">
                <div>
                    <h2>Recurring Expenses</h2>
                    <p>Manage your regular bills and subscriptions.</p>
                </div>
            </div>

            <div className="recurring-summary">

                <div className="recurring-summary-card">
                    <h4>Total Recurring Expenses</h4>
                    <h2>{expenses.length}</h2>
                </div>

                <div className="recurring-summary-card">
                    <h4>Active Expenses</h4>
                    <h2>{activeCount}</h2>
                </div>

                <div className="recurring-summary-card">
                    <h4>Estimated Monthly Cost</h4>
                    <h2>
                        ₹{totalMonthly.toLocaleString("en-IN", {
                            maximumFractionDigits: 2
                        })}
                    </h2>
                </div>

            </div>

            <div className="recurring-form-card">

                <h3>
                    {editingId
                        ? "Edit Recurring Expense"
                        : "Add Recurring Expense"}
                </h3>

                <form onSubmit={handleSubmit}>

                    <div className="recurring-form-grid">

                        <div>
                            <label>Expense Title *</label>
                            <input
                                type="text"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="House Rent"
                                required
                            />
                        </div>

                        <div>
                            <label>Category *</label>
                            <input
                                type="text"
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                placeholder="Housing"
                                required
                            />
                        </div>

                        <div>
                            <label>Amount (₹) *</label>
                            <input
                                type="number"
                                name="amount"
                                min="0.01"
                                step="0.01"
                                value={form.amount}
                                onChange={handleChange}
                                placeholder="8000"
                                required
                            />
                        </div>

                        <div>
                            <label>Frequency *</label>
                            <select
                                name="frequency"
                                value={form.frequency}
                                onChange={handleChange}
                            >
                                <option value="daily">Daily</option>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </div>

                        <div>
                            <label>Start Date *</label>
                            <input
                                type="date"
                                name="start_date"
                                min={today}
                                value={form.start_date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>End Date (Optional)</label>
                            <input
                                type="date"
                                name="end_date"
                                min={form.start_date || today}
                                value={form.end_date}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="recurring-full-width">
                            <label>Description</label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Enter description"
                            />
                        </div>

                    </div>

                    <div className="recurring-form-actions">
                        <button type="submit">
                            {editingId ? "Update Expense" : "Save Expense"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="cancel-btn"
                                onClick={cancelEdit}
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                </form>

            </div>

            <div className="recurring-list-card">

                <h3>Recurring Expense List</h3>

                {error && <p className="recurring-error">{error}</p>}

                {loading ? (
                    <p>Loading expenses...</p>
                ) : expenses.length === 0 ? (
                    <p>No recurring expenses found.</p>
                ) : (

                    <div className="recurring-table-wrapper">

                        <table className="recurring-table">

                            <thead>
                                <tr>
                                    <th>Expense</th>
                                    <th>Category</th>
                                    <th>Amount</th>
                                    <th>Frequency</th>
                                    <th>Next Payment</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {expenses.map((expense) => (

                                    <tr key={expense.id}>

                                        <td>{expense.title}</td>

                                        <td>{expense.category}</td>

                                        <td>
                                            ₹{Number(expense.amount).toLocaleString("en-IN")}
                                        </td>

                                        <td className="frequency-text">
                                            {expense.frequency}
                                        </td>

                                        <td>
                                            {formatDate(expense.next_payment_date)}
                                        </td>

                                        <td>
                                            <span
                                                className={`recurring-status ${expense.status}`}
                                            >
                                                {expense.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="recurring-actions">

                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(expense)}
                                                >
                                                    Edit
                                                </button>

                                                {expense.status !== "completed" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStatus(expense)}
                                                    >
                                                        {expense.status === "active"
                                                            ? "Pause"
                                                            : "Resume"}
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    className="delete-btn"
                                                    onClick={() => handleDelete(expense.id)}
                                                >
                                                    Delete
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default RecurringExpense;
