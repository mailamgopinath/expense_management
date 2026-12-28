
import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/Expense.css";

const initialForm = {
    title: "",
    category: "Food",
    amount: "",
    expense_date: new Date().toLocaleDateString("en-CA"),
    payment_method: "Cash",
    description: ""
};

function ExpenseManagement() {
    const [expenses, setExpenses] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [loading, setLoading] = useState(false);

    const [categoryNames, setCategoryNames] = useState([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await api.get("/categories", {
                    params: { type: "expense" }
                });

                setCategoryNames(
                    response.data.categories.map((item) => item.name)
                );
            } catch (error) {
                console.error("Fetch categories:", error);
            }
        };

        fetchCategories();
    }, []);

    // Keep the form's current value selectable, even if it is an older category
    const categories = [...new Set([...categoryNames, form.category])];

    const paymentMethods = [
        "Cash",
        "UPI",
        "Credit Card",
        "Debit Card",
        "Net Banking"
    ];

    const fetchExpenses = async () => {
        try {
            setLoading(true);

            const params = {};

            if (search.trim()) params.search = search.trim();
            if (category) params.category = category;
            if (paymentMethod) params.payment_method = paymentMethod;
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;

            const response = await api.get("/expenses", { params });

            setExpenses(response.data.expenses || []);
        } catch (error) {
            alert(error.response?.data?.message || "Unable to load expenses");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpenses();
    }, [search, category, paymentMethod, startDate, endDate]);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingId) {
                await api.put(`/expenses/${editingId}`, form);
                alert("Expense updated successfully");
            } else {
                await api.post("/expenses", form);
                alert("Expense added successfully");
            }

            setForm(initialForm);
            setEditingId(null);
            fetchExpenses();

        } catch (error) {
            alert(error.response?.data?.message || "Something went wrong");
        }
    };

    const handleEdit = (expense) => {
        setEditingId(expense.id);

        setForm({
            title: expense.title,
            category: expense.category,
            amount: expense.amount,
            expense_date: String(expense.expense_date).slice(0, 10),
            payment_method: expense.payment_method,
            description: expense.description || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this expense?"
        );

        if (!confirmDelete) return;

        try {
            await api.delete(`/expenses/${id}`);
            alert("Expense deleted successfully");
            fetchExpenses();
        } catch (error) {
            alert(error.response?.data?.message || "Unable to delete expense");
        }
    };

    const handleCancel = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const totalExpense = expenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0
    );

    return (
        <div className="expense-page">
            <div className="expense-header">
                <div>
                    <h1>Expense Management</h1>
                    <p>Track and manage your daily expenses.</p>
                </div>

                <div className="expense-total">
                    <span>Total Expenses</span>
                    <h2>
                        {totalExpense.toLocaleString("en-IN", {
                            style: "currency",
                            currency: "INR"
                        })}
                    </h2>
                </div>
            </div>

            <div className="expense-form-card">
                <h2>{editingId ? "Edit Expense" : "Add New Expense"}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="expense-form-grid">
                        <div className="expense-field">
                            <label>Expense Title *</label>
                            <input
                                type="text"
                                name="title"
                                placeholder="Example: Breakfast"
                                value={form.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="expense-field">
                            <label>Category *</label>
                            <select
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                required
                            >
                                {categories.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="expense-field">
                            <label>Amount (₹) *</label>
                            <input
                                type="number"
                                name="amount"
                                placeholder="Enter amount"
                                min="0.01"
                                step="0.01"
                                value={form.amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="expense-field">
                            <label>Expense Date *</label>
                            <input
                                type="date"
                                name="expense_date"
                                value={form.expense_date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="expense-field">
                            <label>Payment Method *</label>
                            <select
                                name="payment_method"
                                value={form.payment_method}
                                onChange={handleChange}
                                required
                            >
                                {paymentMethods.map((method) => (
                                    <option key={method} value={method}>
                                        {method}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="expense-field">
                            <label>Description</label>
                            <input
                                type="text"
                                name="description"
                                placeholder="Optional description"
                                value={form.description}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="expense-form-actions">
                        <button type="submit" className="expense-submit-btn">
                            {editingId ? "Update Expense" : "Add Expense"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="expense-cancel-btn"
                                onClick={handleCancel}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="expense-history-card">
                <h2>Expense History</h2>

                <div className="expense-filters">
                    <input
                        type="text"
                        placeholder="Search expense..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option value="">All Categories</option>
                        {categories.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                        <option value="">All Payment Methods</option>
                        {paymentMethods.map((method) => (
                            <option key={method} value={method}>
                                {method}
                            </option>
                        ))}
                    </select>

                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        aria-label="Start date"
                    />

                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        aria-label="End date"
                    />
                </div>

                <div className="expense-table-wrapper">
                    <table className="expense-table">
                        <thead>
                            <tr>
                                <th>Expense</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Date</th>
                                <th>Payment</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6">Loading expenses...</td>
                                </tr>
                            ) : expenses.length === 0 ? (
                                <tr>
                                    <td colSpan="6">No expenses found</td>
                                </tr>
                            ) : (
                                expenses.map((expense) => (
                                    <tr key={expense.id}>
                                        <td>
                                            <strong>{expense.title}</strong>
                                            <small>{expense.description}</small>
                                        </td>
                                        <td>{expense.category}</td>
                                        <td className="expense-amount">
                                            ₹{Number(expense.amount).toLocaleString("en-IN")}
                                        </td>
                                        <td>
                                            {String(expense.expense_date).slice(0, 10)}
                                        </td>
                                        <td>{expense.payment_method}</td>
                                        <td>
                                            <button
                                                className="expense-edit-btn"
                                                onClick={() => handleEdit(expense)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="expense-delete-btn"
                                                onClick={() => handleDelete(expense.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default ExpenseManagement;
