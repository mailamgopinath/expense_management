
import React, { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/BillManagement.css";

const initialForm = {
    bill_name: "",
    category: "",
    amount: "",
    due_date: "",
    reminder_days: 1,
    description: ""
};

function BillManagement() {
    const [bills, setBills] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchBills();
        fetchNotifications();
    }, []);

    const fetchBills = async () => {
        try {
            setLoading(true);
            const response = await api.get("/bills");
            setBills(response.data);
        } catch (error) {
            console.error("Fetch bills:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchNotifications = async () => {
        try {
            const response = await api.get("/bills/notifications");
            setNotifications(response.data);
        } catch (error) {
            console.error("Fetch notifications:", error);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.bill_name.trim() || !form.amount || !form.due_date) {
            alert("Please fill all required fields.");
            return;
        }

        try {
            const payload = {
                ...form,
                amount: Number(form.amount),
                reminder_days: Number(form.reminder_days)
            };

            if (editingId) {
                await api.put(`/bills/${editingId}`, payload);
                alert("Bill updated successfully");
            } else {
                await api.post("/bills", payload);
                alert("Bill added successfully");
            }

            setForm(initialForm);
            setEditingId(null);
            fetchBills();
            fetchNotifications();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save bill"
            );
        }
    };

    const handleEdit = (bill) => {
        setEditingId(bill.id);

        setForm({
            bill_name: bill.bill_name,
            category: bill.category || "",
            amount: bill.amount,
            due_date: String(bill.due_date).slice(0, 10),
            reminder_days: bill.reminder_days,
            description: bill.description || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this bill?")) {
            return;
        }

        try {
            await api.delete(`/bills/${id}`);
            alert("Bill deleted successfully");
            fetchBills();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete bill"
            );
        }
    };

    const handleMarkPaid = async (id) => {
        if (!window.confirm("Confirm that you have paid this bill?")) {
            return;
        }

        try {
            await api.patch(`/bills/${id}/pay`);

            alert("Bill marked as paid successfully");

            fetchBills();
            fetchNotifications();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to update payment"
            );
        }
    };

    const handleReadNotification = async (id) => {
        try {
            await api.patch(`/bills/notifications/${id}/read`);
            fetchNotifications();
        } catch (error) {
            alert("Unable to update notification");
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

    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
    });

    const unpaidBills = bills.filter(
        (bill) => bill.status === "unpaid"
    );

    const overdueBills = bills.filter(
        (bill) => bill.status === "overdue"
    );

    const paidBills = bills.filter(
        (bill) => bill.status === "paid"
    );

    const totalUnpaid = [...unpaidBills, ...overdueBills]
        .reduce((sum, bill) => sum + Number(bill.amount), 0);

    const unreadCount = notifications.filter(
        (item) => !item.is_read
    ).length;

    return (
        <div className="bill-page">

            <div className="bill-header">
                <div>
                    <h2>Bill Payment Reminder</h2>
                    <p>Manage your bills and payment due dates.</p>
                </div>
            </div>

            {/* Summary Cards */}

            <div className="bill-summary">

                <div className="bill-summary-card">
                    <h4>Total Bills</h4>
                    <h2>{bills.length}</h2>
                </div>

                <div className="bill-summary-card">
                    <h4>Unpaid Bills</h4>
                    <h2>{unpaidBills.length}</h2>
                </div>

                <div className="bill-summary-card">
                    <h4>Overdue Bills</h4>
                    <h2>{overdueBills.length}</h2>
                </div>

                <div className="bill-summary-card">
                    <h4>Total Outstanding</h4>
                    <h2>
                        ₹{totalUnpaid.toLocaleString("en-IN")}
                    </h2>
                </div>

            </div>

            {/* Add Bill Form */}

            <div className="bill-form-card">

                <h3>
                    {editingId ? "Edit Bill" : "Add New Bill"}
                </h3>

                <form onSubmit={handleSubmit}>

                    <div className="bill-form-grid">

                        <div>
                            <label>Bill Name *</label>
                            <input
                                type="text"
                                name="bill_name"
                                value={form.bill_name}
                                onChange={handleChange}
                                placeholder="Electricity Bill"
                                required
                            />
                        </div>

                        <div>
                            <label>Category</label>
                            <input
                                type="text"
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                                placeholder="Utilities"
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
                                placeholder="1200"
                                required
                            />
                        </div>

                        <div>
                            <label>Due Date *</label>
                            <input
                                type="date"
                                name="due_date"
                                value={form.due_date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>Reminder Before Due Date</label>
                            <select
                                name="reminder_days"
                                value={form.reminder_days}
                                onChange={handleChange}
                            >
                                <option value={0}>On due date</option>
                                <option value={1}>1 day before</option>
                                <option value={3}>3 days before</option>
                                <option value={7}>7 days before</option>
                            </select>
                        </div>

                        <div className="bill-description">
                            <label>Description</label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Enter bill details"
                            />
                        </div>

                    </div>

                    <div className="bill-form-actions">

                        <button type="submit">
                            {editingId ? "Update Bill" : "Add Bill"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="bill-cancel-btn"
                                onClick={cancelEdit}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>

            </div>

            {/* Bill List */}

            <div className="bill-list-card">

                <h3>My Bills</h3>

                {loading ? (
                    <p>Loading bills...</p>
                ) : bills.length === 0 ? (
                    <p>No bills found. Add your first bill.</p>
                ) : (

                    <div className="bill-table-wrapper">

                        <table className="bill-table">

                            <thead>
                                <tr>
                                    <th>Bill Name</th>
                                    <th>Category</th>
                                    <th>Amount</th>
                                    <th>Due Date</th>
                                    <th>Reminder</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {bills.map((bill) => {

                                    const isDueToday =
                                        bill.due_date === today &&
                                        bill.status === "unpaid";

                                    return (
                                        <tr key={bill.id}>

                                            <td>{bill.bill_name}</td>

                                            <td>{bill.category || "-"}</td>

                                            <td>
                                                ₹{Number(bill.amount).toLocaleString("en-IN")}
                                            </td>

                                            <td>{formatDate(bill.due_date)}</td>

                                            <td>
                                                {bill.reminder_days === 0
                                                    ? "On due date"
                                                    : `${bill.reminder_days} day(s) before`}
                                            </td>

                                            <td>
                                                <span className={`bill-status ${bill.status}`}>
                                                    {bill.status}
                                                </span>
                                                {isDueToday && (
                                                    <small className="bill-due-today">
                                                        Due today
                                                    </small>
                                                )}
                                            </td>

                                            <td>
                                                <div className="bill-actions">

                                                    {bill.status !== "paid" && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEdit(bill)}
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="bill-paid-btn"
                                                                onClick={() => handleMarkPaid(bill.id)}
                                                            >
                                                                Mark Paid
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="bill-delete-btn"
                                                                onClick={() => handleDelete(bill.id)}
                                                            >
                                                                Delete
                                                            </button>
                                                        </>
                                                    )}

                                                </div>
                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>
                )}

            </div>

            {/* Notifications */}

            <div className="bill-notification-card">

                <div className="bill-notification-heading">
                    <h3>Bill Notifications</h3>

                    <span>
                        {unreadCount} unread
                    </span>
                </div>

                {notifications.length === 0 ? (
                    <p>No bill reminders yet.</p>
                ) : (

                    notifications.map((notification) => (

                        <div
                            className={`bill-notification ${notification.is_read ? "read" : "unread"}`}
                            key={notification.id}
                        >

                            <div>
                                <strong>{notification.title}</strong>
                                <p>{notification.message}</p>
                                <small>
                                    {formatDate(notification.notification_date)}
                                </small>
                            </div>

                            {!notification.is_read && (
                                <button
                                    type="button"
                                    onClick={() => handleReadNotification(notification.id)}
                                >
                                    Mark Read
                                </button>
                            )}

                        </div>

                    ))

                )}

            </div>

            {/* Paid bill count */}

            <div className="bill-paid-summary">
                Paid Bills: <strong>{paidBills.length}</strong>
            </div>

        </div>
    );
}

export default BillManagement;
