import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Link } from 'react-router-dom';
import { Lock, Mail, Loader2, Sparkles, GraduationCap, School } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import ClassMeetLogo from '../components/ClassMeetLogo';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [tempGoogleToken, setTempGoogleToken] = useState('');
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await api.post('/auth/login', { email, password });
            console.log("Login Success:", response.data);
            const { token, role } = response.data;
            login(token, role);
        } catch (err) {
            console.error("Login error:", err);
            const errorMessage = err.response?.data
                ? (typeof err.response.data === 'string' ? err.response.data : JSON.stringify(err.response.data))
                : 'Login failed. Please check your credentials.';
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSuccess = async (response, role = null) => {
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/google', {
                token: response.credential || tempGoogleToken,
                role: role
            });
            const { token, role: userRole } = res.data;
            login(token, userRole);
        } catch (err) {
            if (err.response?.status === 403) {
                setTempGoogleToken(response.credential);
                setShowRoleModal(true);
            } else {
                setError(err.response?.data || "Google Login failed.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-50 to-blue-50 dark:from-gray-950 dark:via-slate-900 dark:to-gray-950 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-300">
            {/* Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-200/40 dark:bg-indigo-900/10 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[var(--violet-primary)]/10 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="max-w-md w-full relative z-10 animate-in fade-in zoom-in duration-500">
                <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-900/70 border border-white/20 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] rounded-[2.5rem] p-8 sm:p-10 relative overflow-hidden">
                    
                    {/* Top Accent line */}
                    <div className="absolute top-0 inset-x-0 h-1.5" style={{ background: 'linear-gradient(90deg, var(--violet-primary), var(--violet-light))' }}></div>

                    {/* Logo and Greeting */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-900 to-black dark:from-white dark:to-gray-100 text-white dark:text-gray-950 shadow-xl shadow-black/25 mb-4 group hover:rotate-6 transition-transform duration-300 p-3.5">
                            <ClassMeetLogo className="w-9 h-9" color="currentColor" />
                        </div>
                        <h2 className="text-3xl font-black tracking-tight text-gray-950 dark:text-white uppercase">
                            Welcome Back
                        </h2>
                        <p className="text-sm font-bold text-gray-400 dark:text-gray-500 mt-1 uppercase tracking-wider">
                            Sign in to your learning hub
                        </p>
                    </div>

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="text-red-600 dark:text-red-400 text-xs font-bold text-center bg-red-50 dark:bg-red-950/20 px-4 py-3 rounded-2xl border border-red-100 dark:border-red-950/30 animate-shake">
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            {/* Email Field */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                    Email Address
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400 group-focus-within:text-[var(--violet-primary)] transition-colors" />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        className="block w-full px-4 py-3.5 pl-11 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm font-bold text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[var(--violet-primary)]/10 focus:border-[var(--violet-primary)] transition-all placeholder:font-semibold"
                                        placeholder="you@domain.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Password Field */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                    Password
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-[var(--violet-primary)] transition-colors" />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        className="block w-full px-4 py-3.5 pl-11 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm font-bold text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[var(--violet-primary)]/10 focus:border-[var(--violet-primary)] transition-all placeholder:font-semibold"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex justify-center py-4 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-lg hover:brightness-110 disabled:opacity-50 active:scale-[0.98]"
                            style={{ background: 'linear-gradient(90deg, var(--violet-primary), var(--violet-light))', boxShadow: '0 10px 15px -3px rgba(var(--violet-primary), 0.15)' }}
                        >
                            {loading ? (
                                <Loader2 className="animate-spin h-5 w-5" />
                            ) : (
                                'Sign in'
                            )}
                        </button>

                        <div className="text-xs font-bold text-center">
                            <span className="text-gray-400">Don't have an account? </span>
                            <Link to="/register" className="hover:underline" style={{ color: 'var(--violet-primary)' }}>
                                Create an account
                            </Link>
                        </div>
                    </form>

                    <div className="mt-8">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200 dark:border-gray-800"></div>
                            </div>
                            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest">
                                <span className="px-3 bg-white/70 dark:bg-gray-950/70 text-gray-400 backdrop-blur-md rounded-full">Or continue with</span>
                            </div>
                        </div>

                        {/* Google Auth Integration */}
                        <div className="mt-6 flex justify-center w-full">
                            <div className="w-full max-w-[280px] bg-white dark:bg-white rounded-full p-0.5 overflow-hidden border border-gray-200 dark:border-white shadow-sm hover:shadow transition-shadow">
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={() => setError("Google Login Failed")}
                                    useOneTap
                                    theme="outline"
                                    shape="pill"
                                    width="280px"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Google Role Selector Modal */}
            {showRoleModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/40 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-1" style={{ background: 'linear-gradient(90deg, var(--violet-primary), var(--violet-light))' }}></div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">Complete Registration</h3>
                        <p className="text-xs text-gray-550 dark:text-gray-400 font-medium mb-6 leading-relaxed">
                            Welcome! To finalize your account setup, please select your primary role in the classroom.
                        </p>
                        <div className="space-y-3">
                            <button
                                onClick={() => handleGoogleSuccess({ credential: tempGoogleToken }, 'ROLE_STUDENT')}
                                className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-colors border flex items-center justify-center gap-2.5 hover:brightness-95 dark:hover:brightness-110"
                                style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)', borderColor: 'var(--border-color)' }}
                            >
                                <GraduationCap className="w-5 h-5" />
                                Login as Student
                            </button>
                            <button
                                onClick={() => handleGoogleSuccess({ credential: tempGoogleToken }, 'ROLE_STAFF')}
                                className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-colors border flex items-center justify-center gap-2.5 hover:brightness-95 dark:hover:brightness-110"
                                style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)', borderColor: 'var(--border-color)' }}
                            >
                                <School className="w-5 h-5" />
                                Login as Staff
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Login;
