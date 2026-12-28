
import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/Category.css";

function CategoryManagement() {
    const [categories, setCategories] = useState([]);
    const [activeType, setActiveType] = useState("expense");
    const [search, setSearch] = useState("");
    const [name, setName] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchCategories = async () => {
        try {
            setLoading(true);

            const response = await api.get("/categories", {
                params: {
                    type: activeType,
                    search: search.trim() || undefined
                }
            });

            setCategories(response.data.categories || []);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to load categories"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, [activeType, search]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!name.trim()) {
            alert("Please enter category name");
            return;
        }

        try {
            const data = {
                name: name.trim(),
                type: activeType
            };

            if (editingId) {
                await api.put(`/categories/${editingId}`, data);
                alert("Category updated successfully");
            } else {
                await api.post("/categories", data);
                alert("Category added successfully");
            }

            setName("");
            setEditingId(null);
            fetchCategories();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save category"
            );
        }
    };

    const handleEdit = (category) => {
        if (category.user_id === null) {
            alert("Default categories cannot be edited");
            return;
        }

        setEditingId(category.id);
        setName(category.name);
    };

    const handleDelete = async (category) => {
        if (category.user_id === null) {
            alert("Default categories cannot be deleted");
            return;
        }

        const confirmDelete = window.confirm(
            `Are you sure you want to deactivate "${category.name}"?`
        );

        if (!confirmDelete) return;

        try {
            await api.delete(`/categories/${category.id}`);
            alert("Category deactivated successfully");
            fetchCategories();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete category"
            );
        }
    };

    const cancelEdit = () => {
        setEditingId(null);
        setName("");
    };

    return (
        <div className="category-page">

            <div className="category-header">
                <div>
                    <h1>Category Management</h1>
                    <p>Manage your income and expense categories.</p>
                </div>

                <div className="category-count">
                    <span>Total Categories</span>
                    <h2>{categories.length}</h2>
                </div>
            </div>

            <div className="category-tabs">
                <button
                    className={
                        activeType === "expense" ? "active" : ""
                    }
                    onClick={() => {
                        setActiveType("expense");
                        cancelEdit();
                    }}
                >
                    Expense Categories
                </button>

                <button
                    className={
                        activeType === "income" ? "active" : ""
                    }
                    onClick={() => {
                        setActiveType("income");
                        cancelEdit();
                    }}
                >
                    Income Categories
                </button>
            </div>

            <div className="category-form-card">
                <h2>
                    {editingId ? "Edit Category" : "Add New Category"}
                </h2>

                <form onSubmit={handleSubmit}>
                    <div className="category-form">
                        <div>
                            <label>Category Name</label>
                            <input
                                type="text"
                                placeholder="Enter category name"
                                value={name}
                                maxLength={100}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label>Category Type</label>
                            <input
                                type="text"
                                value={
                                    activeType === "expense"
                                        ? "Expense"
                                        : "Income"
                                }
                                disabled
                            />
                        </div>

                        <div className="category-buttons">
                            <button type="submit" className="category-save">
                                {editingId ? "Update Category" : "Add Category"}
                            </button>

                            {editingId && (
                                <button
                                    type="button"
                                    className="category-cancel"
                                    onClick={cancelEdit}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            <div className="category-list-card">
                <div className="category-list-header">
                    <h2>
                        {activeType === "expense"
                            ? "Expense Categories"
                            : "Income Categories"}
                    </h2>

                    <input
                        type="text"
                        placeholder="Search category..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading ? (
                    <p className="category-empty">Loading categories...</p>
                ) : categories.length === 0 ? (
                    <p className="category-empty">No categories found.</p>
                ) : (
                    <div className="category-grid">
                        {categories.map((category) => (
                            <div
                                className="category-item"
                                key={category.id}
                            >
                                <div className="category-item-info">
                                    <div className="category-icon">
                                        {activeType === "expense" ? "↗" : "↙"}
                                    </div>

                                    <div>
                                        <h3>{category.name}</h3>
                                        <span>
                                            {category.user_id === null
                                                ? "Default Category"
                                                : "Custom Category"}
                                        </span>
                                    </div>
                                </div>

                                <div className="category-actions">
                                    {category.user_id !== null && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    handleEdit(category)
                                                }
                                                className="category-edit"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                onClick={() =>
                                                    handleDelete(category)
                                                }
                                                className="category-delete"
                                            >
                                                Delete
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}

export default CategoryManagement;
