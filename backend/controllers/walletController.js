
const db = require("../config/db");

const walletTypes = ["cash", "bank", "upi", "credit_card"];

const getToday = () =>
    new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
    });

// Create wallet
exports.createWallet = async (req, res) => {
    try {
        const {
            wallet_name,
            wallet_type,
            opening_balance,
            credit_limit,
            account_name,
            description
        } = req.body;

        const userId = req.user.id;
        const opening = Number(opening_balance ?? 0);

        if (!wallet_name?.trim() || !walletTypes.includes(wallet_type)) {
            return res.status(400).json({
                message: "Wallet name and valid wallet type are required"
            });
        }

        if (!Number.isFinite(opening) || opening < 0) {
            return res.status(400).json({
                message: "Invalid opening balance"
            });
        }

        let limit = null;

        if (wallet_type === "credit_card") {
            limit = Number(credit_limit);

            if (!Number.isFinite(limit) || limit <= 0) {
                return res.status(400).json({
                    message: "Enter a valid credit limit"
                });
            }
        } else if (credit_limit != null && credit_limit !== "") {
            return res.status(400).json({
                message: "Credit limit is only for credit cards"
            });
        }

        const [result] = await db.query(
            `INSERT INTO wallets
             (user_id, wallet_name, wallet_type,
              opening_balance, credit_limit, account_name, description)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                wallet_name.trim(),
                wallet_type,
                opening,
                limit,
                account_name || null,
                description || null
            ]
        );

        res.status(201).json({
            message: "Wallet created successfully",
            walletId: result.insertId
        });

    } catch (error) {
        console.error("Create wallet:", error);

        res.status(500).json({
            message: "Unable to create wallet"
        });
    }
};

// Get wallets and calculated balances
exports.getWallets = async (req, res) => {
    try {
        const [wallets] = await db.query(
            `SELECT
                w.id,
                w.wallet_name,
                w.wallet_type,
                w.opening_balance,
                w.credit_limit,
                w.account_name,
                w.description,
                w.status,

                CASE
                    WHEN w.wallet_type = 'credit_card'
                    THEN COALESCE((
                        SELECT SUM(
                            CASE
                                WHEN t.transaction_type = 'card_spend'
                                    THEN t.amount
                                WHEN t.transaction_type = 'card_repayment'
                                    THEN -t.amount
                                ELSE 0
                            END
                        )
                        FROM wallet_transactions t
                        WHERE t.wallet_id = w.id
                          AND t.user_id = w.user_id
                    ), 0)

                    ELSE w.opening_balance + COALESCE((
                        SELECT SUM(
                            CASE
                                WHEN t.transaction_type IN (
                                    'credit', 'transfer_in'
                                ) THEN t.amount

                                WHEN t.transaction_type IN (
                                    'debit', 'transfer_out'
                                ) THEN -t.amount

                                ELSE 0
                            END
                        )
                        FROM wallet_transactions t
                        WHERE t.wallet_id = w.id
                          AND t.user_id = w.user_id
                    ), 0)
                END AS balance,

                CASE
                    WHEN w.wallet_type = 'credit_card'
                    THEN w.credit_limit - COALESCE((
                        SELECT SUM(
                            CASE
                                WHEN t.transaction_type = 'card_spend'
                                    THEN t.amount
                                WHEN t.transaction_type = 'card_repayment'
                                    THEN -t.amount
                                ELSE 0
                            END
                        )
                        FROM wallet_transactions t
                        WHERE t.wallet_id = w.id
                          AND t.user_id = w.user_id
                    ), 0)
                    ELSE NULL
                END AS available_credit

             FROM wallets w
             WHERE w.user_id = ?
             ORDER BY w.created_at DESC`,
            [req.user.id]
        );

        res.json(wallets);

    } catch (error) {
        console.error("Get wallets:", error);

        res.status(500).json({
            message: "Unable to fetch wallets"
        });
    }
};

// Update wallet details
exports.updateWallet = async (req, res) => {
    try {
        const {
            wallet_name,
            account_name,
            description,
            credit_limit
        } = req.body;

        if (!wallet_name?.trim()) {
            return res.status(400).json({
                message: "Wallet name is required"
            });
        }

        const [rows] = await db.query(
            `SELECT id, wallet_type
             FROM wallets
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        let limit = null;

        if (rows[0].wallet_type === "credit_card") {
            limit = Number(credit_limit);

            if (!Number.isFinite(limit) || limit <= 0) {
                return res.status(400).json({
                    message: "Enter a valid credit limit"
                });
            }

            const [totals] = await db.query(
                `SELECT COALESCE(SUM(
                    CASE
                        WHEN transaction_type = 'card_spend'
                            THEN amount
                        WHEN transaction_type = 'card_repayment'
                            THEN -amount
                        ELSE 0
                    END
                ), 0) AS outstanding
                 FROM wallet_transactions
                 WHERE wallet_id = ? AND user_id = ?`,
                [req.params.id, req.user.id]
            );

            if (limit < Number(totals[0].outstanding)) {
                return res.status(400).json({
                    message: "Credit limit cannot be lower than outstanding amount"
                });
            }
        }

        await db.query(
            `UPDATE wallets
             SET wallet_name = ?,
                 account_name = ?,
                 description = ?,
                 credit_limit = ?
             WHERE id = ? AND user_id = ?`,
            [
                wallet_name.trim(),
                account_name || null,
                description || null,
                limit,
                req.params.id,
                req.user.id
            ]
        );

        res.json({
            message: "Wallet updated successfully"
        });

    } catch (error) {
        console.error("Update wallet:", error);

        res.status(500).json({
            message: "Unable to update wallet"
        });
    }
};

// Delete wallet only if no transactions exist
exports.deleteWallet = async (req, res) => {
    try {
        const [result] = await db.query(
            `DELETE w
             FROM wallets w
             WHERE w.id = ?
               AND w.user_id = ?
               AND w.status = 'active'
               AND NOT EXISTS (
                    SELECT 1
                    FROM wallet_transactions t
                    WHERE t.wallet_id = w.id
                       OR t.reference_wallet_id = w.id
               )`,
            [req.params.id, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(400).json({
                message: "Wallet not found or has transaction history"
            });
        }

        res.json({
            message: "Wallet deleted successfully"
        });

    } catch (error) {
        console.error("Delete wallet:", error);

        res.status(500).json({
            message: "Unable to delete wallet"
        });
    }
};

// Get wallet transaction history
exports.getWalletTransactions = async (req, res) => {
    try {
        const [wallets] = await db.query(
            `SELECT id
             FROM wallets
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (!wallets.length) {
            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        const [transactions] = await db.query(
            `SELECT
                id,
                wallet_id,
                reference_wallet_id,
                transaction_type,
                amount,
                description,
                DATE_FORMAT(transaction_date, '%Y-%m-%d')
                    AS transaction_date,
                created_at
             FROM wallet_transactions
             WHERE wallet_id = ? AND user_id = ?
             ORDER BY transaction_date DESC, id DESC`,
            [req.params.id, req.user.id]
        );

        res.json(transactions);

    } catch (error) {
        console.error("Get wallet transactions:", error);

        res.status(500).json({
            message: "Unable to fetch transactions"
        });
    }
};

// Add money to cash, bank or UPI wallet
exports.addMoney = async (req, res) => {
    let connection;

    try {
        const amount = Number(req.body.amount);
        const { description } = req.body;

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Enter a valid amount"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [wallets] = await connection.query(
            `SELECT *
             FROM wallets
             WHERE id = ? AND user_id = ?
               AND status = 'active'
             FOR UPDATE`,
            [req.params.id, req.user.id]
        );

        if (!wallets.length) {
            await connection.rollback();

            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        if (wallets[0].wallet_type === "credit_card") {
            await connection.rollback();

            return res.status(400).json({
                message: "Use card repayment to reduce credit card outstanding"
            });
        }

        await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, transaction_type,
              amount, description, transaction_date)
             VALUES (?, ?, 'credit', ?, ?, ?)`,
            [
                req.user.id,
                req.params.id,
                amount,
                description || "Money added to wallet",
                getToday()
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Money added successfully"
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Add wallet money:", error);

        res.status(500).json({
            message: "Unable to add money"
        });

    } finally {
        if (connection) connection.release();
    }
};

// Transfer money between cash, bank or UPI wallets
exports.transferMoney = async (req, res) => {
    let connection;

    try {
        const {
            from_wallet_id,
            to_wallet_id,
            amount,
            description
        } = req.body;

        const value = Number(amount);

        if (
            !Number.isInteger(Number(from_wallet_id)) ||
            !Number.isInteger(Number(to_wallet_id)) ||
            Number(from_wallet_id) === Number(to_wallet_id) ||
            !Number.isFinite(value) ||
            value <= 0
        ) {
            return res.status(400).json({
                message: "Provide valid wallets and transfer amount"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const ids = [
            Number(from_wallet_id),
            Number(to_wallet_id)
        ].sort((a, b) => a - b);

        const [wallets] = await connection.query(
            `SELECT *
             FROM wallets
             WHERE user_id = ?
               AND id IN (?, ?)
               AND status = 'active'
             ORDER BY id
             FOR UPDATE`,
            [req.user.id, ids[0], ids[1]]
        );

        if (wallets.length !== 2) {
            await connection.rollback();

            return res.status(404).json({
                message: "One or both wallets were not found"
            });
        }

        const fromWallet = wallets.find(
            (wallet) => Number(wallet.id) === Number(from_wallet_id)
        );

        const toWallet = wallets.find(
            (wallet) => Number(wallet.id) === Number(to_wallet_id)
        );

        if (
            fromWallet.wallet_type === "credit_card" ||
            toWallet.wallet_type === "credit_card"
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Regular transfers cannot use credit cards. Use card repayment instead."
            });
        }

        const [balanceRows] = await connection.query(
            `SELECT
                COALESCE(SUM(
                    CASE
                        WHEN transaction_type IN ('credit', 'transfer_in')
                            THEN amount
                        WHEN transaction_type IN ('debit', 'transfer_out')
                            THEN -amount
                        ELSE 0
                    END
                ), 0) AS movement
             FROM wallet_transactions
             WHERE wallet_id = ? AND user_id = ?`,
            [from_wallet_id, req.user.id]
        );

        const currentBalance =
            Number(fromWallet.opening_balance) +
            Number(balanceRows[0].movement);

        if (currentBalance < value) {
            await connection.rollback();

            return res.status(400).json({
                message: "Insufficient wallet balance"
            });
        }

        const date = getToday();

        await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, reference_wallet_id,
              transaction_type, amount, description, transaction_date)
             VALUES (?, ?, ?, 'transfer_out', ?, ?, ?)`,
            [
                req.user.id,
                from_wallet_id,
                to_wallet_id,
                value,
                description || "Wallet transfer",
                date
            ]
        );

        await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, reference_wallet_id,
              transaction_type, amount, description, transaction_date)
             VALUES (?, ?, ?, 'transfer_in', ?, ?, ?)`,
            [
                req.user.id,
                to_wallet_id,
                from_wallet_id,
                value,
                description || "Wallet transfer",
                date
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Wallet transfer completed successfully"
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Wallet transfer:", error);

        res.status(500).json({
            message: "Unable to transfer money"
        });

    } finally {
        if (connection) connection.release();
    }
};

exports.spendFromWallet = async (req, res) => {
    let connection;

    try {
        const walletId = Number(req.params.id);
        const amount = Number(req.body.amount);
        const {
            category,
            description
        } = req.body;

        if (
            !Number.isInteger(walletId) ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !category?.trim()
        ) {
            return res.status(400).json({
                message: "Valid wallet, amount and category are required"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [wallets] = await connection.query(
            `SELECT *
             FROM wallets
             WHERE id = ? AND user_id = ?
               AND status = 'active'
             FOR UPDATE`,
            [walletId, req.user.id]
        );

        if (!wallets.length) {
            await connection.rollback();

            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        const wallet = wallets[0];

        const [totals] = await connection.query(
            `SELECT
                COALESCE(SUM(
                    CASE
                        WHEN transaction_type IN (
                            'credit', 'transfer_in'
                        ) THEN amount
                        WHEN transaction_type IN (
                            'debit', 'transfer_out'
                        ) THEN -amount
                        ELSE 0
                    END
                ), 0) AS cash_movement,

                COALESCE(SUM(
                    CASE
                        WHEN transaction_type = 'card_spend'
                            THEN amount
                        WHEN transaction_type = 'card_repayment'
                            THEN -amount
                        ELSE 0
                    END
                ), 0) AS card_outstanding

             FROM wallet_transactions
             WHERE wallet_id = ? AND user_id = ?`,
            [walletId, req.user.id]
        );

        let transactionType;

        if (wallet.wallet_type === "credit_card") {
            const outstanding = Number(totals[0].card_outstanding);
            const available = Number(wallet.credit_limit) - outstanding;

            if (amount > available) {
                await connection.rollback();

                return res.status(400).json({
                    message: "Insufficient available credit",
                    available_credit: available
                });
            }

            transactionType = "card_spend";

        } else {
            const balance =
                Number(wallet.opening_balance) +
                Number(totals[0].cash_movement);

            if (amount > balance) {
                await connection.rollback();

                return res.status(400).json({
                    message: "Insufficient wallet balance",
                    available_balance: balance
                });
            }

            transactionType = "debit";
        }

        const date = getToday();

        const [transaction] = await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, transaction_type,
              amount, description, transaction_date)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                walletId,
                transactionType,
                amount,
                description || category,
                date
            ]
        );

        await connection.query(
            `INSERT INTO expenses
             (user_id, category, amount, expense_date,
              wallet_id, wallet_transaction_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                category,
                amount,
                date,
                walletId,
                transaction.insertId
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Expense recorded successfully",
            transactionId: transaction.insertId
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Wallet expense:", error);

        res.status(500).json({
            message: "Unable to record wallet expense"
        });

    } finally {
        if (connection) connection.release();
    }
};

exports.repayCreditCard = async (req, res) => {
    let connection;

    try {
        const cardId = Number(req.params.id);
        const sourceWalletId = Number(req.body.source_wallet_id);
        const amount = Number(req.body.amount);

        if (
            !Number.isInteger(cardId) ||
            !Number.isInteger(sourceWalletId) ||
            cardId === sourceWalletId ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return res.status(400).json({
                message: "Provide valid repayment details"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const ids = [cardId, sourceWalletId].sort((a, b) => a - b);

        const [wallets] = await connection.query(
            `SELECT *
             FROM wallets
             WHERE user_id = ?
               AND id IN (?, ?)
               AND status = 'active'
             ORDER BY id
             FOR UPDATE`,
            [req.user.id, ids[0], ids[1]]
        );

        if (wallets.length !== 2) {
            await connection.rollback();

            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        const card = wallets.find(
            (w) => Number(w.id) === cardId
        );

        const source = wallets.find(
            (w) => Number(w.id) === sourceWalletId
        );

        if (
            card.wallet_type !== "credit_card" ||
            source.wallet_type === "credit_card"
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Select a credit card and a cash, bank or UPI source wallet"
            });
        }

        const [balances] = await connection.query(
            `SELECT
                COALESCE(SUM(
                    CASE
                        WHEN transaction_type IN (
                            'credit', 'transfer_in'
                        ) THEN amount
                        WHEN transaction_type IN (
                            'debit', 'transfer_out'
                        ) THEN -amount
                        ELSE 0
                    END
                ), 0) AS source_movement,

                COALESCE(SUM(
                    CASE
                        WHEN transaction_type = 'card_spend'
                            THEN amount
                        WHEN transaction_type = 'card_repayment'
                            THEN -amount
                        ELSE 0
                    END
                ), 0) AS card_outstanding

             FROM wallet_transactions
             WHERE user_id = ?
               AND wallet_id IN (?, ?)`,
            [req.user.id, cardId, sourceWalletId]
        );

        // Calculate source balance and card outstanding separately.
        const [sourceRows] = await connection.query(
            `SELECT COALESCE(SUM(
                CASE
                    WHEN transaction_type IN ('credit', 'transfer_in')
                        THEN amount
                    WHEN transaction_type IN ('debit', 'transfer_out')
                        THEN -amount
                    ELSE 0
                END
            ), 0) AS movement
             FROM wallet_transactions
             WHERE user_id = ? AND wallet_id = ?`,
            [req.user.id, sourceWalletId]
        );

        const [cardRows] = await connection.query(
            `SELECT COALESCE(SUM(
                CASE
                    WHEN transaction_type = 'card_spend'
                        THEN amount
                    WHEN transaction_type = 'card_repayment'
                        THEN -amount
                    ELSE 0
                END
            ), 0) AS outstanding
             FROM wallet_transactions
             WHERE user_id = ? AND wallet_id = ?`,
            [req.user.id, cardId]
        );

        const sourceBalance =
            Number(source.opening_balance) +
            Number(sourceRows[0].movement);

        const outstanding = Number(cardRows[0].outstanding);

        if (amount > sourceBalance) {
            await connection.rollback();

            return res.status(400).json({
                message: "Insufficient source wallet balance"
            });
        }

        if (amount > outstanding) {
            await connection.rollback();

            return res.status(400).json({
                message: "Repayment cannot exceed card outstanding amount",
                outstanding
            });
        }

        const date = getToday();

        await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, reference_wallet_id,
              transaction_type, amount, description, transaction_date)
             VALUES (?, ?, ?, 'debit', ?, ?, ?)`,
            [
                req.user.id,
                sourceWalletId,
                cardId,
                amount,
                "Credit card repayment",
                date
            ]
        );

        await connection.query(
            `INSERT INTO wallet_transactions
             (user_id, wallet_id, reference_wallet_id,
              transaction_type, amount, description, transaction_date)
             VALUES (?, ?, ?, 'card_repayment', ?, ?, ?)`,
            [
                req.user.id,
                cardId,
                sourceWalletId,
                amount,
                "Credit card repayment",
                date
            ]
        );

        await connection.commit();

        res.json({
            message: "Credit card repayment successful"
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Credit card repayment:", error);

        res.status(500).json({
            message: "Unable to process card repayment"
        });

    } finally {
        if (connection) connection.release();
    }
};
