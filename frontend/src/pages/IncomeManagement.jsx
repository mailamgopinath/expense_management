
import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/Income.css";

function IncomeManagement() {

    const [incomes, setIncomes] = useState([]);
    const [totalIncome, setTotalIncome] = useState(0);

    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        source: "",
        category: "",
        amount: "",
        income_date: new Date().toLocaleDateString("en-CA"),
        description: ""
    });

    const [filters, setFilters] = useState({
        startDate: "",
        endDate: "",
        category: ""
    });

    const [message, setMessage] = useState("");

    const [categoryNames, setCategoryNames] = useState([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await api.get("/categories", {
                    params: { type: "income" }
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

    // Also keep categories already used by saved income records selectable
    const categories = [...new Set([
        ...categoryNames,
        ...incomes.map((income) => income.category),
        formData.category
    ])].filter(Boolean);

    // FETCH INCOME
    const fetchIncomes = async (appliedFilters = filters) => {
        try {
            const response = await api.get("/incomes", {
                params: appliedFilters
            });

            setIncomes(response.data.incomes);
            setTotalIncome(response.data.totalIncome);

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch income"
            );
        }
    };

    useEffect(() => {
        fetchIncomes();
    }, []);

    // HANDLE INPUT CHANGE
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // ADD / UPDATE INCOME
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {

            if (editingId) {

                await api.put(
                    `/incomes/${editingId}`,
                    formData
                );

                setMessage("Income updated successfully");

            } else {

                await api.post("/incomes", formData);

                setMessage("Income added successfully");
            }

            resetForm();
            fetchIncomes();

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Operation failed"
            );
        }
    };

    // EDIT INCOME
    const handleEdit = (income) => {

        setEditingId(income.id);

        setFormData({
            source: income.source,
            category: income.category,
            amount: income.amount,
            income_date: new Date(income.income_date)
                .toISOString()
                .slice(0, 10),
            description: income.description || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // DELETE INCOME
    const handleDelete = async (id) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this income?"
        );

        if (!confirmDelete) return;

        try {
            await api.delete(`/incomes/${id}`);

            setMessage("Income deleted successfully");

            fetchIncomes();

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to delete income"
            );
        }
    };

    // RESET FORM
    const resetForm = () => {

        setEditingId(null);

        setFormData({
            source: "",
            category: "",
            amount: "",
            income_date: new Date().toLocaleDateString("en-CA"),
            description: ""
        });
    };

    // HANDLE FILTER
    const handleFilter = (e) => {

        setFilters({
            ...filters,
            [e.target.name]: e.target.value
        });
    };

    // APPLY FILTER
    const applyFilter = () => {
        if (
            filters.startDate &&
            filters.endDate &&
            filters.startDate > filters.endDate
        ) {
            setMessage("Start date cannot be after end date");
            return;
        }

        fetchIncomes(filters);
    };

    // CLEAR FILTER
    const clearFilter = () => {

        const emptyFilters = {
            startDate: "",
            endDate: "",
            category: ""
        };

        setFilters(emptyFilters);

        fetchIncomes(emptyFilters);
    };

    return (

        <div className="income-page">

            <div className="income-header">
                <div>
                    <h1>Income Management</h1>
                    <p>Manage and track your income sources</p>
                </div>
            </div>

            {/* TOTAL INCOME */}

            <div className="income-summary">

                <div className="summary-card">
                    <div className="summary-icon">₹</div>

                    <div>
                        <p>Total Income</p>

                        <h2>
                            ₹{Number(totalIncome).toLocaleString("en-IN", {
                                minimumFractionDigits: 2
                            })}
                        </h2>
                    </div>
                </div>

            </div>

            {/* ADD / EDIT FORM */}

            <div className="income-card">

                <h2>
                    {editingId ? "Edit Income" : "Add New Income"}
                </h2>

                <form
                    className="income-form"
                    onSubmit={handleSubmit}
                >

                    <div className="income-field">
                        <label>Income Source</label>

                        <input
                            type="text"
                            name="source"
                            placeholder="Example: Monthly Salary"
                            value={formData.source}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="income-field">
                        <label>Category</label>

                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                        >
                            <option value="">
                                Select Category
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category}
                                    value={category}
                                >
                                    {category}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="income-field">
                        <label>Amount (₹)</label>

                        <input
                            type="number"
                            name="amount"
                            placeholder="Enter amount"
                            value={formData.amount}
                            onChange={handleChange}
                            min="0.01"
                            step="0.01"
                            required
                        />
                    </div>

                    <div className="income-field">
                        <label>Income Date</label>

                        <input
                            type="date"
                            name="income_date"
                            value={formData.income_date}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="income-field full-width">
                        <label>Description</label>

                        <textarea
                            name="description"
                            placeholder="Enter income description"
                            value={formData.description}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="income-actions full-width">

                        <button type="submit" className="add-income-btn">
                            {editingId ? "Update Income" : "Add Income"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="cancel-btn"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>

            </div>

            {/* FILTER SECTION */}

            <div className="income-card">

                <h2>Filter Income</h2>

                <div className="filter-section">

                    <div className="income-field">
                        <label>Start Date</label>

                        <input
                            type="date"
                            name="startDate"
                            value={filters.startDate}
                            onChange={handleFilter}
                        />
                    </div>

                    <div className="income-field">
                        <label>End Date</label>

                        <input
                            type="date"
                            name="endDate"
                            value={filters.endDate}
                            onChange={handleFilter}
                        />
                    </div>

                    <div className="income-field">
                        <label>Category</label>

                        <select
                            name="category"
                            value={filters.category}
                            onChange={handleFilter}
                        >
                            <option value="">All Categories</option>

                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-buttons">

                        <button onClick={applyFilter}>
                            Apply Filter
                        </button>

                        <button
                            className="clear-filter-btn"
                            onClick={clearFilter}
                        >
                            Clear
                        </button>

                    </div>

                </div>

            </div>

            {/* INCOME HISTORY */}

            <div className="income-card">

                <h2>Income History</h2>

                {message && (
                    <div className="income-message">
                        {message}
                    </div>
                )}

                <div className="income-table-wrapper">

                    <table className="income-table">

                        <thead>
                            <tr>
                                <th>S.No</th>
                                <th>Source</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {incomes.length > 0 ? (

                                incomes.map((income, index) => (

                                    <tr key={income.id}>

                                        <td>{index + 1}</td>

                                        <td>{income.source}</td>

                                        <td>
                                            <span className="category-badge">
                                                {income.category}
                                            </span>
                                        </td>

                                        <td className="income-amount">
                                            ₹{Number(income.amount).toLocaleString("en-IN")}
                                        </td>

                                        <td>
                                            {new Date(
                                                income.income_date
                                            ).toLocaleDateString("en-IN")}
                                        </td>

                                        <td>
                                            {income.description || "-"}
                                        </td>

                                        <td>
                                            <div className="action-buttons">

                                                <button
                                                    className="edit-btn"
                                                    onClick={() => handleEdit(income)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="delete-btn"
                                                    onClick={() => handleDelete(income.id)}
                                                >
                                                    Delete
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))

                            ) : (

                                <tr>
                                    <td colSpan="7" className="no-data">
                                        No income records found
                                    </td>
                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

            </div>

        </div>
    );
}

export default IncomeManagement;
