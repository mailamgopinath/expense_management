
import React, { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/WalletManagement.css";

const initialForm = {
    wallet_name: "",
    wallet_type: "cash",
    opening_balance: "",
    credit_limit: "",
    account_name: "",
    description: ""
};

function WalletManagement() {
    const [wallets, setWallets] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [selectedWallet, setSelectedWallet] = useState(null);
    const [action, setAction] = useState("");
    const [actionForm, setActionForm] = useState({
        amount: "",
        category: "",
        description: "",
        from_wallet_id: "",
        to_wallet_id: "",
        source_wallet_id: ""
    });

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchWallets();
    }, []);

    const fetchWallets = async () => {
        try {
            setLoading(true);
            const response = await api.get("/wallets");
            setWallets(response.data);
        } catch (error) {
            console.error(error);
            alert("Unable to load wallets");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleActionChange = (e) => {
        setActionForm({
            ...actionForm,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                ...form,
                opening_balance: Number(form.opening_balance || 0),
                credit_limit:
                    form.wallet_type === "credit_card"
                        ? Number(form.credit_limit)
                        : null
            };

            if (editingId) {
                await api.put(`/wallets/${editingId}`, payload);
                alert("Wallet updated successfully");
            } else {
                await api.post("/wallets", payload);
                alert("Wallet created successfully");
            }

            setForm(initialForm);
            setEditingId(null);
            fetchWallets();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to save wallet"
            );
        }
    };

    const handleEdit = (wallet) => {
        setEditingId(wallet.id);

        setForm({
            wallet_name: wallet.wallet_name,
            wallet_type: wallet.wallet_type,
            opening_balance: wallet.opening_balance,
            credit_limit: wallet.credit_limit || "",
            account_name: wallet.account_name || "",
            description: wallet.description || ""
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this wallet?")) return;

        try {
            await api.delete(`/wallets/${id}`);
            alert("Wallet deleted successfully");
            fetchWallets();
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to delete wallet"
            );
        }
    };

    const openAction = (wallet, type) => {
        setSelectedWallet(wallet);
        setAction(type);
        setActionForm({
            amount: "",
            category: "",
            description: "",
            from_wallet_id: "",
            to_wallet_id: "",
            source_wallet_id: ""
        });
    };

    const closeAction = () => {
        setSelectedWallet(null);
        setAction("");
    };

    const loadTransactions = async (wallet) => {
        try {
            const response = await api.get(
                `/wallets/${wallet.id}/transactions`
            );

            setSelectedWallet(wallet);
            setTransactions(response.data);
            setAction("history");

        } catch (error) {
            alert("Unable to fetch transaction history");
        }
    };

    const submitAction = async (e) => {
        e.preventDefault();

        try {
            const amount = Number(actionForm.amount);

            if (!Number.isFinite(amount) || amount <= 0) {
                alert("Enter a valid amount");
                return;
            }

            if (action === "add") {
                await api.post(
                    `/wallets/${selectedWallet.id}/add-money`,
                    {
                        amount,
                        description: actionForm.description
                    }
                );
            }

            if (action === "spend") {
                if (!actionForm.category.trim()) {
                    alert("Please enter an expense category");
                    return;
                }

                await api.post(
                    `/wallets/${selectedWallet.id}/spend`,
                    {
                        amount,
                        category: actionForm.category,
                        description: actionForm.description
                    }
                );
            }

            if (action === "transfer") {
                await api.post("/wallets/transfer", {
                    from_wallet_id: actionForm.from_wallet_id,
                    to_wallet_id: actionForm.to_wallet_id,
                    amount,
                    description: actionForm.description
                });
            }

            if (action === "repayment") {
                await api.post(
                    `/wallets/${selectedWallet.id}/repayment`,
                    {
                        source_wallet_id: actionForm.source_wallet_id,
                        amount
                    }
                );
            }

            alert("Transaction completed successfully");

            closeAction();
            fetchWallets();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Transaction failed"
            );
        }
    };

    const formatAmount = (amount) =>
        Number(amount || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    const formatDate = (date) => {
        if (!date) return "-";

        const [year, month, day] = String(date)
            .slice(0, 10)
            .split("-");

        return `${day}-${month}-${year}`;
    };

    const walletIcon = (type) => {
        const icons = {
            cash: "💵",
            bank: "🏦",
            upi: "📱",
            credit_card: "💳"
        };

        return icons[type] || "👛";
    };

    const cashWallets = wallets.filter(
        (wallet) =>
            wallet.wallet_type !== "credit_card" &&
            wallet.status === "active"
    );

    const activeCreditCards = wallets.filter(
        (wallet) =>
            wallet.wallet_type === "credit_card" &&
            wallet.status === "active"
    );

    const totalCashBalance = wallets
        .filter((wallet) => wallet.wallet_type !== "credit_card")
        .reduce((sum, wallet) => sum + Number(wallet.balance), 0);

    const totalOutstanding = activeCreditCards.reduce(
        (sum, wallet) => sum + Number(wallet.balance),
        0
    );

    return (
        <div className="wallet-page">

            <div className="wallet-header">
                <div>
                    <h2>Multiple Wallet Management</h2>
                    <p>Manage your cash, bank, UPI and credit cards.</p>
                </div>
            </div>

            {/* Summary */}

            <div className="wallet-summary">

                <div className="wallet-summary-card">
                    <h4>Total Wallets</h4>
                    <h2>{wallets.length}</h2>
                </div>

                <div className="wallet-summary-card">
                    <h4>Total Cash / Bank / UPI</h4>
                    <h2>{formatAmount(totalCashBalance)}</h2>
                </div>

                <div className="wallet-summary-card">
                    <h4>Credit Card Outstanding</h4>
                    <h2>{formatAmount(totalOutstanding)}</h2>
                </div>

            </div>

            {/* Wallet Form */}

            <div className="wallet-form-card">

                <h3>{editingId ? "Edit Wallet" : "Add New Wallet"}</h3>

                <form onSubmit={handleSubmit}>

                    <div className="wallet-form-grid">

                        <div>
                            <label>Wallet Name *</label>
                            <input
                                name="wallet_name"
                                value={form.wallet_name}
                                onChange={handleChange}
                                placeholder="My Bank Account"
                                required
                            />
                        </div>

                        <div>
                            <label>Wallet Type *</label>
                            <select
                                name="wallet_type"
                                value={form.wallet_type}
                                onChange={(e) => {
                                    setForm({
                                        ...form,
                                        wallet_type: e.target.value,
                                        opening_balance: e.target.value === "credit_card"
                                            ? "0"
                                            : form.opening_balance,
                                        credit_limit: ""
                                    });
                                }}
                                disabled={Boolean(editingId)}
                            >
                                <option value="cash">Cash</option>
                                <option value="bank">Bank Account</option>
                                <option value="upi">UPI</option>
                                <option value="credit_card">Credit Card</option>
                            </select>
                        </div>

                        <div>
                            <label>
                                {form.wallet_type === "credit_card"
                                    ? "Initial Opening Balance"
                                    : "Opening Balance (₹)"}
                            </label>

                            <input
                                type="number"
                                name="opening_balance"
                                min="0"
                                step="0.01"
                                value={form.opening_balance}
                                onChange={handleChange}
                                disabled={form.wallet_type === "credit_card"}
                            />
                        </div>

                        {form.wallet_type === "credit_card" && (
                            <div>
                                <label>Credit Limit (₹) *</label>
                                <input
                                    type="number"
                                    name="credit_limit"
                                    min="0.01"
                                    step="0.01"
                                    value={form.credit_limit}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label>Account Name</label>
                            <input
                                name="account_name"
                                value={form.account_name}
                                onChange={handleChange}
                                placeholder="Bank or account name"
                            />
                        </div>

                        <div>
                            <label>Description</label>
                            <input
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Wallet description"
                            />
                        </div>

                    </div>

                    <div className="wallet-form-actions">
                        <button type="submit">
                            {editingId ? "Update Wallet" : "Add Wallet"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="wallet-cancel"
                                onClick={() => {
                                    setEditingId(null);
                                    setForm(initialForm);
                                }}
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                </form>
            </div>

            {/* Wallet Cards */}

            <div className="wallet-list-heading">
                <h3>My Wallets</h3>
            </div>

            {loading ? (
                <p>Loading wallets...</p>
            ) : wallets.length === 0 ? (
                <p>No wallets found. Add your first wallet.</p>
            ) : (

                <div className="wallet-grid">

                    {wallets.map((wallet) => (

                        <div className="wallet-card" key={wallet.id}>

                            <div className="wallet-card-header">
                                <div>
                                    <span className="wallet-icon">
                                        {walletIcon(wallet.wallet_type)}
                                    </span>
                                    <h3>{wallet.wallet_name}</h3>
                                    <small>
                                        {wallet.wallet_type.replace("_", " ")}
                                    </small>
                                </div>

                                <span className={`wallet-status ${wallet.status}`}>
                                    {wallet.status}
                                </span>
                            </div>

                            {wallet.wallet_type === "credit_card" ? (
                                <>
                                    <p>Outstanding Amount</p>
                                    <h2>{formatAmount(wallet.balance)}</h2>

                                    <p>
                                        Credit Limit: {formatAmount(wallet.credit_limit)}
                                    </p>

                                    <p>
                                        Available Credit:{" "}
                                        <strong>
                                            {formatAmount(wallet.available_credit)}
                                        </strong>
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p>Available Balance</p>
                                    <h2>{formatAmount(wallet.balance)}</h2>
                                </>
                            )}

                            <div className="wallet-card-actions">

                                <button
                                    type="button"
                                    onClick={() => loadTransactions(wallet)}
                                >
                                    History
                                </button>

                                {wallet.wallet_type !== "credit_card" && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openAction(wallet, "add")}
                                        >
                                            Add Money
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => openAction(wallet, "spend")}
                                        >
                                            Add Expense
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedWallet(wallet);
                                                setAction("transfer");
                                            }}
                                        >
                                            Transfer
                                        </button>
                                    </>
                                )}

                                {wallet.wallet_type === "credit_card" && (
                                    <button
                                        type="button"
                                        onClick={() => openAction(wallet, "spend")}
                                    >
                                        Add Expense
                                    </button>
                                )}

                                {wallet.wallet_type === "credit_card" && (
                                    <button
                                        type="button"
                                        onClick={() => openAction(wallet, "repayment")}
                                    >
                                        Repay Card
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => handleEdit(wallet)}
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    className="wallet-delete"
                                    onClick={() => handleDelete(wallet.id)}
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                    ))}

                </div>
            )}

            {/* Transaction / Action Modal */}

            {action && (
                <div className="wallet-modal-overlay">

                    <div className="wallet-modal">

                        <button
                            type="button"
                            className="wallet-modal-close"
                            onClick={closeAction}
                        >
                            ×
                        </button>

                        {action === "history" ? (
                            <>
                                <h3>
                                    {selectedWallet?.wallet_name} - History
                                </h3>

                                {transactions.length === 0 ? (
                                    <p>No transactions found.</p>
                                ) : (
                                    <div className="wallet-history">

                                        {transactions.map((item) => (
                                            <div
                                                className="wallet-history-item"
                                                key={item.id}
                                            >
                                                <div>
                                                    <strong>
                                                        {item.transaction_type.replace("_", " ")}
                                                    </strong>

                                                    <p>{item.description}</p>

                                                    <small>
                                                        {formatDate(item.transaction_date)}
                                                    </small>
                                                </div>

                                                <strong>
                                                    {formatAmount(item.amount)}
                                                </strong>
                                            </div>
                                        ))}

                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                <h3>
                                    {action === "add" && "Add Money"}
                                    {action === "spend" && "Record Expense"}
                                    {action === "transfer" && "Transfer Money"}
                                    {action === "repayment" && "Credit Card Repayment"}
                                </h3>

                                <form onSubmit={submitAction}>

                                    {action === "transfer" && (
                                        <>
                                            <label>From Wallet</label>
                                            <select
                                                name="from_wallet_id"
                                                value={actionForm.from_wallet_id}
                                                onChange={handleActionChange}
                                                required
                                            >
                                                <option value="">Select wallet</option>
                                                {cashWallets.map((wallet) => (
                                                    <option
                                                        key={wallet.id}
                                                        value={wallet.id}
                                                    >
                                                        {wallet.wallet_name}
                                                    </option>
                                                ))}
                                            </select>

                                            <label>To Wallet</label>
                                            <select
                                                name="to_wallet_id"
                                                value={actionForm.to_wallet_id}
                                                onChange={handleActionChange}
                                                required
                                            >
                                                <option value="">Select wallet</option>
                                                {cashWallets.map((wallet) => (
                                                    <option
                                                        key={wallet.id}
                                                        value={wallet.id}
                                                    >
                                                        {wallet.wallet_name}
                                                    </option>
                                                ))}
                                            </select>
                                        </>
                                    )}

                                    {action === "repayment" && (
                                        <>
                                            <label>Pay From Wallet</label>
                                            <select
                                                name="source_wallet_id"
                                                value={actionForm.source_wallet_id}
                                                onChange={handleActionChange}
                                                required
                                            >
                                                <option value="">Select bank / UPI / cash</option>
                                                {cashWallets.map((wallet) => (
                                                    <option
                                                        key={wallet.id}
                                                        value={wallet.id}
                                                    >
                                                        {wallet.wallet_name}
                                                    </option>
                                                ))}
                                            </select>
                                        </>
                                    )}

                                    {action === "spend" && (
                                        <>
                                            <label>Expense Category</label>
                                            <input
                                                name="category"
                                                value={actionForm.category}
                                                onChange={handleActionChange}
                                                placeholder="Food"
                                                required
                                            />
                                        </>
                                    )}

                                    <label>Amount (₹)</label>
                                    <input
                                        type="number"
                                        name="amount"
                                        min="0.01"
                                        step="0.01"
                                        value={actionForm.amount}
                                        onChange={handleActionChange}
                                        required
                                    />

                                    {action !== "repayment" && (
                                        <>
                                            <label>Description</label>
                                            <input
                                                name="description"
                                                value={actionForm.description}
                                                onChange={handleActionChange}
                                                placeholder="Enter description"
                                            />
                                        </>
                                    )}

                                    <button type="submit">
                                        Confirm
                                    </button>

                                </form>
                            </>
                        )}

                    </div>
                </div>
            )}

        </div>
    );
}

export default WalletManagement;
