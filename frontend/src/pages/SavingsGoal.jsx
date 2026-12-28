
import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/SavingsGoal.css";

const today = new Date().toISOString().split("T")[0];

const initialForm = {
    goal_name: "",
    target_amount: "",
    target_date: "",
    description: ""
};

function SavingsGoal() {
    const [goals, setGoals] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const [contribution, setContribution] = useState({
        goalId: null,
        amount: "",
        contribution_date: today,
        note: ""
    });

    const [history, setHistory] = useState([]);
    const [historyGoal, setHistoryGoal] = useState(null);
    const [loading, setLoading] = useState(false);

    const formatCurrency = (amount) =>
        Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    // Fetch all goals
    const fetchGoals = async () => {
        try {
            setLoading(true);

            const response = await api.get("/savings");

            setGoals(response.data.goals || []);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to fetch savings goals"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGoals();
    }, []);

    // Handle goal form
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Create or update goal
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const data = {
                ...form,
                target_amount: Number(form.target_amount)
            };

            if (editingId) {
                await api.put(`/savings/${editingId}`, data);
                alert("Savings goal updated successfully");
            } else {
                await api.post("/savings", data);
                alert("Savings goal created successfully");
            }

            setForm(initialForm);
            setEditingId(null);
            fetchGoals();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save savings goal"
            );
        }
    };

    // Edit goal
    const handleEdit = (goal) => {
        setEditingId(goal.id);

        setForm({
            goal_name: goal.goal_name,
            target_amount: String(goal.target_amount),
            target_date: String(goal.target_date).slice(0, 10),
            description: goal.description || ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Delete goal
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this savings goal and its contribution history?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/savings/${id}`);

            alert("Savings goal deleted successfully");
            fetchGoals();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete savings goal"
            );
        }
    };

    // Open contribution form
    const openContributionForm = (goal) => {
        setContribution({
            goalId: goal.id,
            amount: "",
            contribution_date: today,
            note: ""
        });
    };

    // Add contribution
    const handleContribution = async (e) => {
        e.preventDefault();

        try {
            await api.post(
                `/savings/${contribution.goalId}/contributions`,
                {
                    amount: Number(contribution.amount),
                    contribution_date: contribution.contribution_date,
                    note: contribution.note
                }
            );

            alert("Savings added successfully");

            setContribution({
                goalId: null,
                amount: "",
                contribution_date: today,
                note: ""
            });

            fetchGoals();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to add savings"
            );
        }
    };

    // Fetch contribution history
    const viewHistory = async (goal) => {
        try {
            const response = await api.get(
                `/savings/${goal.id}/contributions`
            );

            setHistory(response.data.contributions || []);
            setHistoryGoal(goal);

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to fetch savings history"
            );
        }
    };

    const cancelForm = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const activeGoals = goals.filter(
        (goal) => goal.status === "active"
    );

    const completedGoals = goals.filter(
        (goal) => goal.status === "completed"
    );

    return (
        <div className="savings-page">

            <div className="savings-header">
                <div>
                    <h1>Savings Goal Management</h1>
                    <p>Plan your future purchases and achieve your savings goals.</p>
                </div>

                <div className="savings-count">
                    <span>Active Goals</span>
                    <h2>{activeGoals.length}</h2>
                </div>
            </div>

            {/* Summary */}
            <div className="savings-summary">

                <div className="savings-summary-card">
                    <span>Total Goals</span>
                    <h2>{goals.length}</h2>
                </div>

                <div className="savings-summary-card">
                    <span>Active Goals</span>
                    <h2>{activeGoals.length}</h2>
                </div>

                <div className="savings-summary-card">
                    <span>Completed Goals</span>
                    <h2>{completedGoals.length}</h2>
                </div>

                <div className="savings-summary-card">
                    <span>Total Saved</span>
                    <h2 className="saved-color">
                        {formatCurrency(
                            goals.reduce(
                                (sum, goal) =>
                                    sum + Number(goal.saved_amount),
                                0
                            )
                        )}
                    </h2>
                </div>

            </div>

            {/* Create Goal Form */}
            <div className="savings-form-card">

                <h2>
                    {editingId ? "Edit Savings Goal" : "Create Savings Goal"}
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="savings-form-grid">

                        <div>
                            <label>Goal Name *</label>
                            <input
                                type="text"
                                name="goal_name"
                                placeholder="Example: Bike Purchase"
                                value={form.goal_name}
                                onChange={handleChange}
                                maxLength={150}
                                required
                            />
                        </div>

                        <div>
                            <label>Target Amount (₹) *</label>
                            <input
                                type="number"
                                name="target_amount"
                                placeholder="Enter target amount"
                                min="0.01"
                                step="0.01"
                                value={form.target_amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>Target Completion Date *</label>
                            <input
                                type="date"
                                name="target_date"
                                min={today}
                                value={form.target_date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>Description</label>
                            <input
                                type="text"
                                name="description"
                                placeholder="Enter description"
                                value={form.description}
                                onChange={handleChange}
                            />
                        </div>

                    </div>

                    <div className="savings-form-actions">

                        <button
                            type="submit"
                            className="savings-submit-btn"
                        >
                            {editingId ? "Update Goal" : "Create Goal"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="savings-cancel-btn"
                                onClick={cancelForm}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>
            </div>

            {/* Savings Goals */}
            <div className="savings-list-card">

                <h2>My Savings Goals</h2>

                {loading ? (
                    <p className="savings-empty">Loading goals...</p>
                ) : goals.length === 0 ? (
                    <p className="savings-empty">
                        No savings goals created yet.
                    </p>
                ) : (

                    <div className="savings-grid">

                        {goals.map((goal) => {

                            const percentage = Number(goal.percentage);
                            const progress = Math.min(
                                Math.max(percentage, 0),
                                100
                            );

                            return (
                                <div
                                    className="savings-goal-card"
                                    key={goal.id}
                                >

                                    <div className="savings-goal-header">

                                        <div>
                                            <h3>{goal.goal_name}</h3>
                                            <span>
                                                Target date: {String(
                                                    goal.target_date
                                                ).slice(0, 10)}
                                            </span>
                                        </div>

                                        <span className={
                                            `goal-status ${goal.status}`
                                        }>
                                            {goal.status}
                                        </span>

                                    </div>

                                    <div className="savings-amount-details">

                                        <div>
                                            <span>Saved Amount</span>
                                            <strong>
                                                {formatCurrency(
                                                    goal.saved_amount
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Target Amount</span>
                                            <strong>
                                                {formatCurrency(
                                                    goal.target_amount
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="savings-progress-info">

                                        <span>Progress</span>
                                        <strong>
                                            {percentage.toFixed(1)}%
                                        </strong>

                                    </div>

                                    <div className="savings-progress-track">

                                        <div
                                            className="savings-progress-fill"
                                            style={{
                                                width: `${progress}%`
                                            }}
                                        />

                                    </div>

                                    <div className="savings-remaining">
                                        <span>Remaining Amount</span>
                                        <strong>
                                            {formatCurrency(
                                                goal.remaining_amount
                                            )}
                                        </strong>
                                    </div>

                                    {goal.description && (
                                        <p className="savings-description">
                                            {goal.description}
                                        </p>
                                    )}

                                    <div className="savings-actions">

                                        {goal.status === "active" && (
                                            <button
                                                className="add-saving-btn"
                                                onClick={() =>
                                                    openContributionForm(goal)
                                                }
                                            >
                                                + Add Savings
                                            </button>
                                        )}

                                        <button
                                            className="history-btn"
                                            onClick={() =>
                                                viewHistory(goal)
                                            }
                                        >
                                            History
                                        </button>

                                        <button
                                            className="edit-goal-btn"
                                            onClick={() =>
                                                handleEdit(goal)
                                            }
                                        >
                                            Edit
                                        </button>

                                        <button
                                            className="delete-goal-btn"
                                            onClick={() =>
                                                handleDelete(goal.id)
                                            }
                                        >
                                            Delete
                                        </button>

                                    </div>

                                    {/* Contribution Form */}
                                    {contribution.goalId === goal.id && (
                                        <form
                                            className="contribution-form"
                                            onSubmit={handleContribution}
                                        >
                                            <h4>Add Savings</h4>

                                            <input
                                                type="number"
                                                placeholder="Enter amount"
                                                min="0.01"
                                                step="0.01"
                                                value={contribution.amount}
                                                onChange={(e) =>
                                                    setContribution({
                                                        ...contribution,
                                                        amount: e.target.value
                                                    })
                                                }
                                                required
                                            />

                                            <input
                                                type="date"
                                                value={
                                                    contribution.contribution_date
                                                }
                                                onChange={(e) =>
                                                    setContribution({
                                                        ...contribution,
                                                        contribution_date:
                                                            e.target.value
                                                    })
                                                }
                                                required
                                            />

                                            <input
                                                type="text"
                                                placeholder="Note (optional)"
                                                value={contribution.note}
                                                onChange={(e) =>
                                                    setContribution({
                                                        ...contribution,
                                                        note: e.target.value
                                                    })
                                                }
                                            />

                                            <div>
                                                <button type="submit">
                                                    Save Contribution
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setContribution({
                                                            goalId: null,
                                                            amount: "",
                                                            contribution_date: today,
                                                            note: ""
                                                        })
                                                    }
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {/* Contribution History */}
                                    {historyGoal?.id === goal.id && (
                                        <div className="contribution-history">
                                            <div className="history-heading">
                                                <h4>Savings History</h4>

                                                <button
                                                    onClick={() => {
                                                        setHistoryGoal(null);
                                                        setHistory([]);
                                                    }}
                                                >
                                                    Close
                                                </button>
                                            </div>

                                            {history.length === 0 ? (
                                                <p>No contributions yet.</p>
                                            ) : (
                                                history.map((item) => (
                                                    <div
                                                        className="history-item"
                                                        key={item.id}
                                                    >
                                                        <div>
                                                            <strong>
                                                                {formatCurrency(
                                                                    item.amount
                                                                )}
                                                            </strong>

                                                            <small>
                                                                {String(
                                                                    item.contribution_date
                                                                ).slice(0, 10)}
                                                            </small>
                                                        </div>

                                                        <span>
                                                            {item.note || "Savings"}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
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

export default SavingsGoal;
