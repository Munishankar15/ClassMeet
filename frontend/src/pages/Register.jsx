import { useState } from 'react';
import api from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Loader2, GraduationCap, School, Sparkles, Calendar, Award } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import ClassMeetLogo from '../components/ClassMeetLogo';

const Register = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [batch, setBatch] = useState('');
    const [year, setYear] = useState('');
    const [role, setRole] = useState('student'); // 'student' or 'staff'
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const endpoint = role === 'student' ? '/auth/register/student' : '/auth/register/staff';
            const payload = role === 'student' 
                ? { email, password, name, batch, year } 
                : { email, password, name };
            await api.post(endpoint, payload);
            navigate('/login'); // Redirect to login on success
        } catch (err) {
            console.error("Registration error:", err);
            const errorMessage = err.response?.data
                ? (typeof err.response.data === 'string' ? err.response.data : JSON.stringify(err.response.data))
                : 'Registration failed. Please check your connection.';
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSuccess = async (response) => {
        setLoading(true);
        setError('');
        try {
            // Map 'student' -> 'ROLE_STUDENT', 'staff' -> 'ROLE_STAFF'
            const formattedRole = role === 'student' ? 'ROLE_STUDENT' : 'ROLE_STAFF';

            const res = await api.post('/auth/google', {
                token: response.credential,
                role: formattedRole
            });
            const { token, role: userRole } = res.data;
            login(token, userRole);
        } catch (err) {
            setError(err.response?.data || "Google Login failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-50 to-blue-50 dark:from-gray-950 dark:via-slate-900 dark:to-gray-950 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-300">
            {/* Background Glows */}
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-200/40 dark:bg-indigo-900/10 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-[var(--violet-primary)]/10 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="max-w-md w-full relative z-10 animate-in fade-in zoom-in duration-500">
                <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-900/70 border border-white/20 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] rounded-[2.5rem] p-8 sm:p-10 relative overflow-hidden">
                    
                    {/* Top Accent Line */}
                    <div className="absolute top-0 inset-x-0 h-1.5" style={{ background: 'linear-gradient(90deg, var(--violet-primary), var(--violet-light))' }}></div>

                    {/* Logo and Greeting */}
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-900 to-black dark:from-white dark:to-gray-100 text-white dark:text-gray-950 shadow-xl shadow-black/25 mb-4 group hover:rotate-6 transition-transform duration-300 p-3">
                            <ClassMeetLogo className="w-8 h-8" color="currentColor" />
                        </div>
                        <h2 className="text-3xl font-black tracking-tight text-gray-950 dark:text-white uppercase">
                            Create Account
                        </h2>
                        <p className="text-sm font-bold text-gray-400 dark:text-gray-500 mt-1 uppercase tracking-wider">
                            Join our classroom system today
                        </p>
                    </div>

                    {/* Tactile Role Switcher */}
                    <div className="flex bg-gray-100 dark:bg-gray-950 p-1.5 rounded-2xl mb-6 border border-gray-200/30 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={() => setRole('student')}
                            className={`flex-1 flex items-center justify-center py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${role === 'student'
                                ? 'bg-white dark:bg-gray-900 text-[var(--violet-primary)] shadow-md border border-gray-100 dark:border-gray-800/80'
                                : 'text-gray-400 dark:text-gray-500 hover:text-gray-650 dark:hover:text-gray-300'
                                }`}
                        >
                            <GraduationCap className="w-4 h-4 mr-2" />
                            Student
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole('staff')}
                            className={`flex-1 flex items-center justify-center py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${role === 'staff'
                                ? 'bg-white dark:bg-gray-900 text-[var(--violet-primary)] shadow-md border border-gray-100 dark:border-gray-800/80'
                                : 'text-gray-400 dark:text-gray-500 hover:text-gray-650 dark:hover:text-gray-300'
                                }`}
                        >
                            <School className="w-4 h-4 mr-2" />
                            Staff
                        </button>
                    </div>

                    <form className="space-y-4" onSubmit={handleSubmit}>
                        {error && (
                            <div className="text-red-600 dark:text-red-400 text-xs font-bold text-center bg-red-50 dark:bg-red-950/20 px-4 py-3 rounded-2xl border border-red-100 dark:border-red-950/30">
                                {error}
                            </div>
                        )}

                        <div className="space-y-3.5">
                            {/* Full Name */}
                            <div className="space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                    Full Name
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <User className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        className="block w-full px-4 py-3.5 pl-11 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm font-bold text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[var(--violet-primary)]/10 focus:border-[var(--violet-primary)] transition-all placeholder:font-semibold"
                                        placeholder="John Doe"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                    Email Address
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400" />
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

                            {/* Password */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                    Password
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400" />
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

                            {/* Student Specific Fields */}
                            {role === 'student' && (
                                <div className="grid grid-cols-2 gap-4.5 animate-in fade-in slide-in-from-top-3 duration-300">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                            Batch
                                        </label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <Calendar className="h-4.5 w-4.5 text-gray-400" />
                                            </div>
                                            <input
                                                type="text"
                                                required
                                                className="block w-full px-4 py-3.5 pl-11 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm font-bold text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[var(--violet-primary)]/10 focus:border-[var(--violet-primary)] transition-all placeholder:font-semibold"
                                                placeholder="2026"
                                                value={batch}
                                                onChange={(e) => setBatch(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest pl-1">
                                            Year
                                        </label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                <Award className="h-4.5 w-4.5 text-gray-400" />
                                            </div>
                                            <input
                                                type="text"
                                                required
                                                className="block w-full px-4 py-3.5 pl-11 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm font-bold text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[var(--violet-primary)]/10 focus:border-[var(--violet-primary)] transition-all placeholder:font-semibold"
                                                placeholder="4th Year"
                                                value={year}
                                                onChange={(e) => setYear(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex justify-center py-4 mt-2 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-lg hover:brightness-110 disabled:opacity-50 active:scale-[0.98]"
                            style={{ background: 'linear-gradient(90deg, var(--violet-primary), var(--violet-light))', boxShadow: '0 10px 15px -3px rgba(var(--violet-primary), 0.15)' }}
                        >
                            {loading ? (
                                <Loader2 className="animate-spin h-5 w-5" />
                            ) : (
                                'Create Account'
                            )}
                        </button>

                        <div className="text-xs font-bold text-center">
                            <span className="text-gray-400">Already registered? </span>
                            <Link to="/login" className="hover:underline" style={{ color: 'var(--violet-primary)' }}>
                                Sign in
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

                        {/* Google Auth Signup Integration */}
                        <div className="mt-6 flex justify-center w-full">
                            <div className="w-full max-w-[280px] bg-white dark:bg-white rounded-full p-0.5 overflow-hidden border border-gray-200 dark:border-white shadow-sm hover:shadow transition-shadow">
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={() => setError("Google Signup Failed")}
                                    useOneTap
                                    theme="outline"
                                    shape="pill"
                                    width="280px"
                                    text="signup_with"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
