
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
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
export default App;



// import React from 'react'
// // import './App.css'

// function App() {
//   const [count, setCount] = useState(0)

//   return (
//     <>
//     <h1></h1>
//     </>
//   )
// }

// export default App;
