import { BrowserRouter, Routes, Route } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import IncomeManagement from "./pages/IncomeManagement";
import ExpenseManagement from "./pages/ExpenseManagement";
import BudgetManagement from "./pages/BudgetManagement";
import CategoryManagement from "./pages/CategoryManagement";
import AppLayout from "./components/AppLayout";
import SavingsGoal from "./pages/SavingsGoal";
import RecurringExpense from "./pages/RecurringExpense";
import BillManagement from "./pages/BillManagement";
import WalletManagement from "./pages/WalletManagement";
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/register" element={<Register />}/>
                <Route path="/login" element={<Login />}/>
                <Route path="/forgot-password" element={<ForgotPassword />}/>
                <Route path="/reset-password/:token" element={<ResetPassword />}/>
                <Route path="/" element={<Login />}/>
                <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<Dashboard />}/>
                    <Route path="/income" element={<IncomeManagement />}/>
                    <Route path="/expenses" element={<ExpenseManagement />}/>
                    <Route path="/categories" element={<CategoryManagement />}/>
                    <Route path="/budget" element={<BudgetManagement />}/>
                    <Route path="/savings" element={<SavingsGoal />}/>
                    <Route path="/recurring-expenses" element={<RecurringExpense />}/>
                    <Route path="/bills" element={<BillManagement />}/>
                    <Route path="/wallets" element={<WalletManagement />}/>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
export default App;
