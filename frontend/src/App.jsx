import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import StaffDashboard from './pages/StaffDashboard';
import StudentDashboard from './pages/StudentDashboard';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import { Toaster } from 'react-hot-toast';

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRole }) => {
    const { token, role } = useAuth();

    if (!token) return <Navigate to="/login" replace />;

    // If a specific role is required and user lacks it
    if (allowedRole && role !== allowedRole) {
        // Redirect to their appropriate dashboard if they have a role
        if (role === 'ROLE_STAFF') return <Navigate to="/staff" replace />;
        if (role === 'ROLE_STUDENT') return <Navigate to="/student" replace />;
        return <Navigate to="/login" replace />; // Fallback
    }

    return children;
};

const Home = () => <Navigate to="/login" replace />;

function App() {
    const { token } = useAuth();
    return (
        <div className="min-h-screen transition-colors duration-300" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}>
            <Toaster position="top-center" />
            {!token && <Navbar />}
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Staff Routes */}
                <Route
                    path="/staff/*"
                    element={
                        <ProtectedRoute allowedRole="ROLE_STAFF">
                            <StaffDashboard />
                        </ProtectedRoute>
                    }
                />

                {/* Protected Student Routes */}
                <Route
                    path="/student/*"
                    element={
                        <ProtectedRoute allowedRole="ROLE_STUDENT">
                            <StudentDashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </div>
    );
}

export default App;
