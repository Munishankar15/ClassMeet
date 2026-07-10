import { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useParams, useLocation, Navigate, useSearchParams } from 'react-router-dom';
import api, { API_BASE_URL } from '../services/api';
import { 
  Plus, BookOpen, Copy, Check, Loader2, FileText, Sparkles, 
  ClipboardCheck, Trophy, Trash2, ChevronDown, ChevronUp, Users, 
  Target, Eye, X, Edit, Calendar, Clock, LogOut, LayoutDashboard, 
  BarChart3, Bell, ArrowLeft, Settings, ShieldAlert, Download, RefreshCw,
  User, Shield, Key, Mail, Sliders, Volume2, Moon, Sun, HelpCircle, Search
} from 'lucide-react';
import FileUpload from '../components/FileUpload';
import QuestionDisplay from '../components/QuestionDisplay';
import Leaderboard from '../components/Leaderboard';
import ConfirmModal from '../components/ConfirmModal';
import ClassMeetTab from '../components/ClassMeetTab';
import ClassMeetRoom from '../components/ClassMeetRoom';
import ClassMeetLogo from '../components/ClassMeetLogo';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useTheme } from '../context/ThemeContext';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell } from 'recharts';

const StaffDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { theme, toggleTheme } = useTheme();
    
    // Core States
    const [classrooms, setClassrooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openModal, setOpenModal] = useState(false);
    const [editingClassroom, setEditingClassroom] = useState(null);
    const [dashboardStats, setDashboardStats] = useState(null);
    const [classroomStats, setClassroomStats] = useState({});
    const [analyticsData, setAnalyticsData] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [staffProfile, setStaffProfile] = useState(null);
    const [copiedId, setCopiedId] = useState(null);
    const [quizLimits, setQuizLimits] = useState({});
    
    // Modals & Sub-states
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        onConfirm: () => {},
        isDestructive: true
    });
    
    // Classroom creation form state
    const [name, setName] = useState('');
    const [subject, setSubject] = useState('');
    const [creating, setCreating] = useState(false);

    // Sidebar Mobile Toggle
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('app-theme') || 'classic-light';
        const isDark = savedTheme === 'classic-dark' || savedTheme === 'cyber-midnight' || savedTheme === 'charcoal-gold' || savedTheme === 'triber-dark';
        
        const themes = ['theme-classic-light', 'theme-classic-dark', 'theme-emerald-mint', 'theme-ocean-breeze', 'theme-cyber-midnight', 'theme-charcoal-gold', 'theme-triber-light', 'theme-triber-dark'];
        themes.forEach(t => document.documentElement.classList.remove(t));
        
        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        
        if (savedTheme !== 'classic-light' && savedTheme !== 'classic-dark') {
            document.documentElement.classList.add(`theme-${savedTheme}`);
        }

        fetchClassrooms();
        fetchDashboardStats();
        fetchAnalytics();
        fetchNotifications();
        fetchProfile();
        
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/staff/profile');
            setStaffProfile(res.data);
        } catch (err) {
            console.error("Failed to fetch staff profile", err);
        }
    };

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            const normalized = res.data.map(n => ({
                ...n,
                isRead: n.isRead !== undefined ? n.isRead : n.read
            }));
            setNotifications(normalized);
        } catch (err) {
            console.error("Failed to fetch notifications", err);
        }
    };

    const markAsRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        } catch (err) {
            console.error("Failed to mark notification as read", err);
        }
    };

    const fetchDashboardStats = async () => {
        try {
            const res = await api.get('/staff/dashboard-stats');
            setDashboardStats(res.data);
        } catch (err) {
            console.error("Failed to fetch dashboard stats", err);
        }
    };

    const fetchAnalytics = async () => {
        try {
            const res = await api.get('/staff/analytics');
            setAnalyticsData(res.data);
        } catch (err) {
            console.error("Failed to fetch analytics", err);
        }
    };

    const fetchClassrooms = async () => {
        try {
            setLoading(true);
            const res = await api.get('/staff/classrooms');
            setClassrooms(res.data);
            
            // Get Classroom Specific Stats
            const statsRes = await api.get('/staff/myClassrooms/stats');
            setClassroomStats(statsRes.data);
        } catch (err) {
            console.error("Failed to fetch classrooms", err);
            toast.error("Failed to load classrooms");
        } finally {
            setLoading(false);
        }
    };

    const handleCreateClassroom = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            await api.post('/staff/createClassroom', { name, subject });
            setOpenModal(false);
            setName('');
            setSubject('');
            fetchClassrooms();
            fetchDashboardStats();
            toast.success("Classroom created successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to create classroom.");
        } finally {
            setCreating(false);
        }
    };

    const handleUpdateClassroom = async (e) => {
        e.preventDefault();
        if (!editingClassroom) return;
        try {
            await api.put(`/staff/classrooms/${editingClassroom.id}`, {
                name: editingClassroom.name,
                subject: editingClassroom.subject
            });
            setEditingClassroom(null);
            fetchClassrooms();
            toast.success("Classroom updated successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to update classroom.");
        }
    };

    const handleDeleteClassroom = (classroomId) => {
        setConfirmModal({
            isOpen: true,
            title: "Delete Classroom",
            message: "Are you sure you want to delete this classroom? All associated student records, files, and exams will be permanently deleted.",
            confirmText: "Delete",
            cancelText: "Cancel",
            isDestructive: true,
            onConfirm: async () => {
                try {
                    await api.delete(`/staff/classroom/${classroomId}`);
                    fetchClassrooms();
                    fetchDashboardStats();
                    toast.success("Classroom deleted successfully");
                } catch (err) {
                    console.error("Failed to delete classroom", err);
                    toast.error("Failed to delete classroom");
                }
            }
        });
    };

    const copyToClipboard = (code, id) => {
        navigator.clipboard.writeText(code);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
        toast.success("Code copied to clipboard!");
    };

    // Sidebar navigation sections
    const workspaceNav = [
        { label: 'Overview', path: 'overview', icon: 'ti-layout-board' },
        { label: 'Classrooms', path: 'classrooms', icon: 'ti-book' },
        { label: 'Exams', path: 'exams', icon: 'ti-file-check' },
        { label: 'Students', path: 'students', icon: 'ti-users' },
    ];
    const intelligenceNav = [
        { label: 'AI Insights', path: 'ai-insights', icon: 'ti-brain' },
        { label: 'Reports', path: 'reports', icon: 'ti-chart-dots' },
        { label: 'Leaderboard', path: 'leaderboard', icon: 'ti-trending-up' },
    ];
    const systemNav = [
        { label: 'Settings', path: 'settings', icon: 'ti-settings' },
    ];

    const getActiveItem = () => {
        const subPath = location.pathname.replace('/staff/', '').split('/')[0];
        return subPath || 'overview';
    };

    const activeItem = getActiveItem();

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    return (
        <div className="h-screen flex overflow-hidden font-sans" style={{ backgroundColor: 'var(--bg-page)' }}>
            {/* Sidebar Left */}
            <div 
                className={`fixed inset-y-0 left-0 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:relative md:flex z-40 transition-transform duration-300 ease-in-out flex flex-col justify-between flex-shrink-0`}
                style={{
                    width: '220px',
                    backgroundColor: 'var(--bg-card)',
                    borderRight: '1px solid var(--border-color)',
                    height: '100vh'
                }}
            >
                <div className="overflow-y-auto px-4 py-6 flex-1">
                    {/* Logo Area */}
                    <div className="flex items-center gap-2 mb-8 pl-1">
                        <div className="bg-gradient-to-br from-gray-900 to-black dark:from-white dark:to-gray-100 p-1.5 rounded-xl shadow-lg shadow-black/25 flex items-center justify-center">
                            <ClassMeetLogo className="w-5 h-5 text-white dark:text-gray-950" color="currentColor" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[15px] font-semibold tracking-tight uppercase leading-none font-serif" style={{ color: 'var(--text-primary)' }}>CLASSMEET</span>
                            <span className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest mt-0.5">Educator Suite</span>
                        </div>
                    </div>

                    {/* Nav sections */}
                    <div className="space-y-6">
                        {/* Workspace Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>Workspace</span>
                            <div className="space-y-1">
                                {workspaceNav.map(item => {
                                    const isActive = activeItem === item.path;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setSidebarOpen(false)}
                                            className="flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans"
                                            style={{
                                                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                                                color: isActive ? 'var(--violet-primary)' : 'var(--text-muted)',
                                                borderLeft: isActive ? '2px solid var(--violet-primary)' : 'none',
                                                fontWeight: isActive ? 500 : 400
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <i className={`ti ${item.icon} text-base`} />
                                                <span>{item.label}</span>
                                            </div>
                                            <span 
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: isActive ? 'var(--violet-primary)' : 'var(--text-muted)', opacity: isActive ? 1 : 0.3 }}
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Intelligence Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>Intelligence</span>
                            <div className="space-y-1">
                                {intelligenceNav.map(item => {
                                    const isActive = activeItem === item.path;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setSidebarOpen(false)}
                                            className="flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans"
                                            style={{
                                                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                                                color: isActive ? 'var(--violet-primary)' : 'var(--text-muted)',
                                                borderLeft: isActive ? '2px solid var(--violet-primary)' : 'none',
                                                fontWeight: isActive ? 500 : 400
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <i className={`ti ${item.icon} text-base`} />
                                                <span>{item.label}</span>
                                            </div>
                                            <span 
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: isActive ? 'var(--violet-primary)' : 'var(--text-muted)', opacity: isActive ? 1 : 0.3 }}
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>

                        {/* System Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>System</span>
                            <div className="space-y-1">
                                {systemNav.map(item => {
                                    const isActive = activeItem === item.path;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setSidebarOpen(false)}
                                            className="flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans"
                                            style={{
                                                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                                                color: isActive ? 'var(--violet-primary)' : 'var(--text-muted)',
                                                borderLeft: isActive ? '2px solid var(--violet-primary)' : 'none',
                                                fontWeight: isActive ? 500 : 400
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <i className={`ti ${item.icon} text-base`} />
                                                <span>{item.label}</span>
                                            </div>
                                            <span 
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: isActive ? 'var(--violet-primary)' : 'var(--text-muted)', opacity: isActive ? 1 : 0.3 }}
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* User Area at bottom */}
                <div className="p-4 border-t" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <div 
                                className="w-[30px] h-[30px] rounded-full flex items-center justify-center text-white font-semibold text-[11px]"
                                style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}
                            >
                                {(staffProfile?.name || staffProfile?.email || 'E').charAt(0).toUpperCase()}
                            </div>
                            <div className="truncate">
                                <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{staffProfile?.name || 'Educator'}</p>
                                <p className="text-[10px] text-gray-400 truncate">Instructor</p>
                            </div>
                        </div>
                        <button 
                            onClick={handleLogout} 
                            className="w-[30px] h-[30px] border rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"
                            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                            title="Logout"
                        >
                            <i className="ti ti-logout text-sm" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div 
                    className="fixed inset-0 z-30 bg-black bg-opacity-50 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-screen overflow-hidden">
                {/* Topbar / Navbar */}
                <div 
                    className="h-[50px] px-6 flex items-center justify-between flex-shrink-0"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        borderBottom: '1px solid var(--border-color)'
                    }}
                >
                    {/* Left area */}
                    <div className="flex items-center">
                        {/* Mobile toggle button */}
                        <button 
                            onClick={() => setSidebarOpen(true)}
                            className="md:hidden p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
                        >
                            <i className="ti ti-layout-board text-lg" />
                        </button>
                    </div>

                    {/* Center: Public Links */}
                    <div className="hidden sm:flex items-center gap-4 text-[10px] font-sans" style={{ color: 'var(--text-muted)' }}>
                        <a href="#about" className="hover:underline">About</a>
                        <a href="#info" className="hover:underline">More Info</a>
                    </div>

                    {/* Right side options */}
                    <div className="flex items-center gap-3">
                        {/* CLASSMEET pill */}
                        <div 
                            className="text-[10px] font-semibold text-white px-3 py-1 rounded-full uppercase"
                            style={{ backgroundColor: 'var(--violet-primary)' }}
                        >
                            CLASSMEET
                        </div>

                        {/* Gemini Active Badge */}
                        <div 
                            className="flex items-center gap-1.5 px-3 py-1 border rounded-full text-[11px] font-medium font-sans"
                            style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'rgba(124, 58, 237, 0.25)',
                                color: 'var(--violet-primary)'
                            }}
                        >
                            <span className="live-dot" />
                            <span>Gemini Active</span>
                        </div>

                        {/* Theme Toggle Pill */}
                        <button 
                            onClick={toggleTheme}
                            className="w-[30px] h-[30px] rounded-lg border flex items-center justify-center text-[13px]"
                            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)', color: 'var(--violet-primary)' }}
                        >
                            {theme === 'dark' ? '☀' : '🌙'}
                        </button>

                        {/* Notification Bell Icon */}
                        <div className="relative">
                            <Link 
                                to="settings?tab=preferences"
                                className="w-[30px] h-[30px] border rounded-lg flex items-center justify-center text-gray-400 hover:text-purple-600 transition-colors"
                                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                            >
                                <i className="ti ti-bell text-[14px]" style={{ color: 'var(--text-muted)' }} />
                                {notifications.filter(n => !n.isRead).length > 0 && (
                                    <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                                )}
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Inner Views Area */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth" style={{ backgroundColor: 'var(--bg-page)' }}>
                    <Routes>
                        <Route index element={<Navigate to="overview" replace />} />
                        <Route 
                            path="overview" 
                            element={
                                <OverviewView 
                                    classrooms={classrooms}
                                    stats={dashboardStats} 
                                    analytics={analyticsData}
                                    notifications={notifications}
                                    markAsRead={markAsRead}
                                />
                            } 
                        />
                        <Route 
                            path="classrooms" 
                            element={
                                <ClassroomsView 
                                    classrooms={classrooms}
                                    stats={classroomStats}
                                    loading={loading}
                                    setOpenModal={setOpenModal}
                                    setEditingClassroom={setEditingClassroom}
                                    handleDeleteClassroom={handleDeleteClassroom}
                                    copyToClipboard={copyToClipboard}
                                    copiedId={copiedId}
                                />
                            } 
                        />
                        <Route 
                            path="classrooms/:id" 
                            element={
                                <ClassroomDetailsView 
                                    staffProfile={staffProfile}
                                    copyToClipboard={copyToClipboard}
                                    copiedId={copiedId}
                                    classrooms={classrooms}
                                />
                            } 
                        />
                        <Route path="exams" element={<ExamsView classrooms={classrooms} />} />
                        <Route path="students" element={<StudentsView classrooms={classrooms} />} />
                        <Route path="leaderboard" element={<LeaderboardsView classrooms={classrooms} />} />
                        <Route path="reports" element={<ReportsView classrooms={classrooms} />} />
                        <Route path="ai-insights" element={<AiInsightsView classrooms={classrooms} />} />
                        <Route path="settings" element={<SettingsView staffProfile={staffProfile} fetchProfile={fetchProfile} />} />
                    </Routes>
                </div>
            </div>

            {/* Create Classroom Modal */}
            {openModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" onClick={() => setOpenModal(false)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-middle bg-white dark:bg-gray-900 rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-100 dark:border-gray-800">
                            <form onSubmit={handleCreateClassroom}>
                                <div className="bg-white dark:bg-gray-900 px-6 pt-6 pb-4 sm:p-8">
                                    <div className="sm:flex sm:items-start">
                                        <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 sm:mx-0 sm:h-10 sm:w-10 text-emerald-600">
                                            <Plus className="h-6 w-6" />
                                        </div>
                                        <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                                            <h3 className="text-xl font-black text-gray-900 dark:text-gray-100" id="modal-title">
                                                Create New Classroom
                                            </h3>
                                            <p className="text-xs text-gray-400 mt-1 mb-6">Create a study circle and start assigning smart exams.</p>
                                            <div className="space-y-4">
                                                <div>
                                                    <label htmlFor="name" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Class Name</label>
                                                    <input
                                                        type="text"
                                                        name="name"
                                                        id="name"
                                                        required
                                                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={name}
                                                        onChange={(e) => setName(e.target.value)}
                                                        placeholder="e.g. Advanced Java Programming"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="subject" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Subject</label>
                                                    <input
                                                        type="text"
                                                        name="subject"
                                                        id="subject"
                                                        required
                                                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={subject}
                                                        onChange={(e) => setSubject(e.target.value)}
                                                        placeholder="e.g. Computer Science"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-850 px-6 py-4 sm:px-8 sm:flex sm:flex-row-reverse border-t border-gray-100 dark:border-gray-800/40">
                                    <button
                                        type="submit"
                                        disabled={creating}
                                        className="w-full inline-flex justify-center rounded-xl shadow-md px-6 py-2.5 bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 focus:outline-none sm:ml-3 sm:w-auto transition-colors disabled:opacity-50"
                                    >
                                        {creating ? 'Creating...' : 'Create Classroom'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOpenModal(false)}
                                        className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-250 dark:border-gray-700 shadow-sm px-6 py-2.5 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Classroom Modal */}
            {editingClassroom && (
                <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" onClick={() => setEditingClassroom(null)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-middle bg-white dark:bg-gray-900 rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-100 dark:border-gray-800">
                            <form onSubmit={handleUpdateClassroom}>
                                <div className="bg-white dark:bg-gray-900 px-6 pt-6 pb-4 sm:p-8">
                                    <div className="sm:flex sm:items-start">
                                        <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 sm:mx-0 sm:h-10 sm:w-10 text-emerald-600">
                                            <Edit className="h-6 w-6" />
                                        </div>
                                        <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                                            <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">
                                                Edit Classroom Details
                                            </h3>
                                            <p className="text-xs text-gray-400 mt-1 mb-6">Modify the name and subject configuration.</p>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Class Name</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={editingClassroom.name}
                                                        onChange={(e) => setEditingClassroom({ ...editingClassroom, name: e.target.value })}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Subject</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={editingClassroom.subject}
                                                        onChange={(e) => setEditingClassroom({ ...editingClassroom, subject: e.target.value })}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-850 px-6 py-4 sm:px-8 sm:flex sm:flex-row-reverse border-t border-gray-100 dark:border-gray-800/40">
                                    <button
                                        type="submit"
                                        className="w-full inline-flex justify-center rounded-xl shadow-md px-6 py-2.5 bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 focus:outline-none sm:ml-3 sm:w-auto transition-colors"
                                    >
                                        Save Changes
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingClassroom(null)}
                                        className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-250 dark:border-gray-700 shadow-sm px-6 py-2.5 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Global Confirm Modal */}
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                title={confirmModal.title}
                message={confirmModal.message}
                confirmText={confirmModal.confirmText}
                cancelText={confirmModal.cancelText}
                onConfirm={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                }}
                onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                isDestructive={confirmModal.isDestructive}
            />
        </div>
    );
};

/* ==========================================
   SUB-VIEW: Overview Page
   ========================================== */
const OverviewView = ({ classrooms, stats, analytics, notifications, markAsRead }) => {
    // Recharts Data for Student Growth
    const studentGrowthData = [
        { name: 'JAN', value: 12 },
        { name: 'FEB', value: 19 },
        { name: 'MAR', value: 32 },
        { name: 'APR', value: 45 },
        { name: 'MAY', value: 62 },
        { name: 'JUN', value: 85 } // Active JUN is solid
    ];

    return (
        <div className="space-y-4 animate-in fade-in duration-500 font-sans" style={{ color: 'var(--text-primary)' }}>
            
            {/* HERO SECTION */}
            <div 
                className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 rounded-2xl items-center" 
                style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)'
                }}
            >
                {/* Left Column */}
                <div className="space-y-3">
                    <span 
                        className="text-[9px] font-semibold uppercase tracking-[0.16em] block" 
                        style={{ color: 'var(--violet-primary)' }}
                    >
                        AI-Powered Education Platform
                    </span>
                    <h1 
                        className="font-serif leading-[1.1] tracking-[-0.02em]" 
                        style={{ fontSize: '34px', color: 'var(--text-primary)' }}
                    >
                        Instructor Overview
                    </h1>
                    <p 
                        className="text-[12px] leading-[1.6]" 
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        High-level summary, live analytics, and AI-driven insights for your classroom suite.
                    </p>
                    <div className="flex items-center gap-3 pt-2">
                        <Link to="../classrooms" className="btn-primary flex items-center">
                            Explore Now <span className="ml-1">→</span>
                        </Link>
                        <Link to="../reports" className="btn-ghost">
                            View Reports
                        </Link>
                    </div>
                </div>

                {/* Right Column: Device Mockup */}
                <div 
                    className="relative h-[160px] rounded-xl flex items-center justify-center overflow-hidden"
                    style={{ 
                        backgroundColor: 'var(--bg-surface)'
                    }}
                >
                    {/* Centered violet radial glow */}
                    <div 
                        className="absolute w-[160px] h-[160px] rounded-full pointer-events-none opacity-60"
                        style={{
                            background: 'radial-gradient(circle, #7c3aed55 0%, transparent 70%)',
                            left: '50%',
                            top: '50%',
                            transform: 'translate(-50%, -50%)'
                        }}
                    />
                    
                    {/* Phone card on top */}
                    <div 
                        className="relative z-10 flex flex-col justify-between dark-glow"
                        style={{
                            backgroundColor: '#1a1030',
                            border: '2px solid #3d2860',
                            borderRadius: '14px',
                            padding: '10px 8px',
                            width: '90px',
                            height: '110px'
                        }}
                    >
                        <div>
                            <span className="text-[7px] block font-bold text-purple-400 uppercase tracking-widest leading-none">Analytics</span>
                            <span className="font-serif text-[16px] text-white font-semibold mt-1 block">124,549</span>
                            <span className="text-[7px] text-purple-300 block font-medium mt-0.5">+12.7% this week</span>
                        </div>
                        
                        {/* Mini bar chart */}
                        <div className="flex items-end justify-between gap-0.5 h-[28px] px-0.5">
                            {[15, 25, 10, 32, 22].map((heightPct, idx) => (
                                <div 
                                    key={idx} 
                                    className="w-1 rounded-sm"
                                    style={{
                                        height: `${heightPct}px`,
                                        backgroundColor: idx === 3 ? 'var(--violet-primary)' : '#4c2e8c'
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* STAT TIMELINE ROW */}
            <div 
                className="grid grid-cols-1 md:grid-cols-3 gap-3.5 py-4"
                style={{ borderTop: '1px solid var(--border-color)' }}
            >
                {[
                    { year: '2025', headline: '50K Active Learners', desc: 'AI question generation and auto-grading deployed across all classrooms.' },
                    { year: '2026', headline: 'WebRTC Live Exams', desc: 'Proctored real-time exams with anti-cheat monitoring via WebSocket.' },
                    { year: '2027', headline: 'Global Classrooms', desc: 'Adaptive learning paths powered by Gemini, serving 15+ countries.' }
                ].map((item, idx) => (
                    <div 
                        key={idx} 
                        className="rounded-xl flex flex-col justify-between"
                        style={{
                            backgroundColor: 'var(--bg-surface)',
                            padding: '12px 14px'
                        }}
                    >
                        <span className="font-serif text-[22px] font-bold" style={{ color: 'var(--violet-primary)' }}>{item.year}</span>
                        <h4 className="text-[10px] font-bold text-theme-primary mt-1">{item.headline}</h4>
                        <p className="text-[11px] mt-1 font-sans leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{item.desc}</p>
                    </div>
                ))}
            </div>

            {/* STATS OVERVIEW CARDS (4-Column) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                    { 
                        label: 'Total Classrooms', 
                        value: stats?.totalClassrooms || classrooms.length, 
                        trend: '+1 this month', 
                        icon: 'ti-layout-board', 
                        gradient: 'linear-gradient(90deg, #7c3aed, transparent)' 
                    },
                    { 
                        label: 'Total Students', 
                        value: stats?.totalStudents || 24, 
                        trend: '↑ 45% growth', 
                        icon: 'ti-users', 
                        gradient: 'linear-gradient(90deg, #22c55e, transparent)' 
                    },
                    { 
                        label: 'Exams Run', 
                        value: stats?.totalExams || 2, 
                        trend: 'AI-graded', 
                        icon: 'ti-file-check', 
                        gradient: 'linear-gradient(90deg, #ef4444, transparent)' 
                    },
                    { 
                        label: 'Avg Performance', 
                        value: `${stats?.averageScore || 65}%`, 
                        trend: '↑ 8% vs last', 
                        icon: 'ti-trending-up', 
                        gradient: 'linear-gradient(90deg, #3b82f6, transparent)' 
                    }
                ].map((card, i) => (
                    <div 
                        key={i} 
                        className="relative overflow-hidden rounded-xl"
                        style={{ 
                            backgroundColor: 'var(--bg-card)', 
                            border: '1px solid var(--border-color)',
                            padding: '16px'
                        }}
                    >
                        {/* Top edge accent gradient bar */}
                        <div 
                            className="absolute top-0 left-0 right-0 h-[2px]"
                            style={{ background: card.gradient }}
                        />
                        
                        <div className="flex flex-col justify-between h-full">
                            <span className="text-[9px] uppercase tracking-[0.1em] font-medium" style={{ color: 'var(--text-muted)' }}>{card.label}</span>
                            <span className="font-serif text-[26px] font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{card.value}</span>
                            <span className="text-[10px] mt-1.5 font-sans" style={{ color: 'var(--success)' }}>{card.trend}</span>
                        </div>

                        {/* Background Icon */}
                        <i 
                            className={`ti ${card.icon} absolute right-3.5 bottom-3.5 opacity-10`}
                            style={{ fontSize: '24px', color: 'var(--text-primary)' }}
                        />
                    </div>
                ))}
            </div>

            {/* MIDDLE ROW (Growth Chart + AI Panel) */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                
                {/* Left Panel: Growth Chart (60% width) */}
                <div 
                    className="lg:col-span-3 rounded-2xl flex flex-col justify-between"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        padding: '20px 24px'
                    }}
                >
                    <div className="flex justify-between items-start mb-3">
                        <div>
                            <h3 className="font-serif text-[14px] font-bold">Student Growth Trend</h3>
                            <p className="text-[10px] text-gray-400 font-sans">Classroom signups — last 6 months</p>
                        </div>
                        <span 
                            className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: 'rgba(124, 58, 237, 0.15)', color: 'var(--violet-primary)' }}
                        >
                            +45% growth
                        </span>
                    </div>

                    {/* Chart Container (Height 110px) */}
                    <div className="h-[110px] w-full font-sans">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={studentGrowthData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                                <XAxis 
                                    dataKey="name" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 9, fill: 'var(--text-muted)' }} 
                                />
                                <Tooltip cursor={{ fill: 'transparent' }} />
                                <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                                    {studentGrowthData.map((entry, index) => {
                                        const isActive = entry.name === 'JUN';
                                        return (
                                            <Cell 
                                                key={`cell-${index}`} 
                                                fill="var(--violet-primary)"
                                                fillOpacity={isActive ? 1 : 0.35}
                                                stroke={isActive ? 'var(--violet-light)' : 'transparent'}
                                                strokeWidth={isActive ? 1.5 : 0}
                                            />
                                        );
                                    })}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Right Panel: AI Insights (40% width) */}
                <div 
                    className="lg:col-span-2 rounded-2xl"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        padding: '20px 24px'
                    }}
                >
                    <h3 className="font-serif text-[14px] font-bold">AI Insights</h3>
                    <p className="text-[10px] text-gray-400 font-sans mb-3">Powered by Gemini</p>
                    
                    <div className="space-y-2">
                        {/* Item 1 */}
                        <div 
                            className="flex items-start gap-2.5 rounded-lg"
                            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', padding: '10px 13px' }}
                        >
                            <div 
                                className="w-[22px] h-[22px] rounded flex items-center justify-center text-[var(--violet-primary)]"
                                style={{ backgroundColor: 'var(--violet-soft)' }}
                            >
                                <i className="ti ti-brain text-xs" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-medium leading-none">Weak topic detected</span>
                                    <span className="text-[8px] px-1 rounded font-bold" style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}>Gemini API</span>
                                </div>
                                <p className="text-[10px] text-gray-500 mt-1 leading-normal font-sans">Algorithms exam shows low recall on dynamic programming.</p>
                            </div>
                        </div>

                        {/* Item 2 */}
                        <div 
                            className="flex items-start gap-2.5 rounded-lg"
                            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', padding: '10px 13px' }}
                        >
                            <div 
                                className="w-[22px] h-[22px] rounded flex items-center justify-center text-white"
                                style={{ backgroundColor: 'var(--success)' }}
                            >
                                <i className="ti ti-chart-line text-xs" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-medium leading-none">Top performer</span>
                                    <span className="text-[8px] bg-emerald-100 dark:bg-emerald-950 px-1 rounded text-emerald-600">Excellence</span>
                                </div>
                                <p className="text-[10px] text-gray-500 mt-1 leading-normal font-sans">Nigesh S. scored 100% — flagged for advanced question set.</p>
                            </div>
                        </div>

                        {/* Item 3 */}
                        <div 
                            className="flex items-start gap-2.5 rounded-lg"
                            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', padding: '10px 13px' }}
                        >
                            <div 
                                className="w-[22px] h-[22px] rounded flex items-center justify-center text-white"
                                style={{ backgroundColor: 'var(--error)' }}
                            >
                                <i className="ti ti-alert-circle text-xs" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-medium leading-none">Exam anomaly</span>
                                    <span className="text-[8px] bg-red-100 dark:bg-red-950 px-1 rounded text-red-500">Action needed</span>
                                </div>
                                <p className="text-[10px] text-gray-500 mt-1 leading-normal font-sans">3 submissions under 4 minutes — review flagged.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* BOTTOM ROW (Activity + Exams) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                
                {/* Left Panel: Recent Activity */}
                <div 
                    className="rounded-2xl"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        padding: '20px 24px'
                    }}
                >
                    <h3 className="font-serif text-[14px] font-bold">Recent Activity</h3>
                    <p className="text-[10px] text-gray-400 font-sans mb-4">Live classroom events</p>
                    
                    <div className="space-y-3 font-sans">
                        {[
                            { name: 'Nigesh S.', desc: 'submitted Test 1', time: '2h ago', color: 'var(--success)' },
                            { name: 'Class "Algorithms"', desc: 'created', time: '3h ago', color: 'var(--violet-primary)' },
                            { name: 'Riya M.', desc: 'joined GK Basics', time: '5h ago', color: 'var(--info)' },
                            { name: 'AI generated', desc: '10 questions for Test 2', time: '6h ago', color: 'var(--error)' }
                        ].map((event, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: event.color }} />
                                    <span className="text-[11px]">
                                        <strong>{event.name}</strong> {event.desc}
                                    </span>
                                </div>
                                <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{event.time}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Panel: Exam Scores */}
                <div 
                    className="rounded-2xl"
                    style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        padding: '20px 24px'
                    }}
                >
                    <h3 className="font-serif text-[14px] font-bold">Exam Scores</h3>
                    <p className="text-[10px] text-gray-400 font-sans mb-4">Topic-wise performance</p>
                    
                    <div className="space-y-3 font-sans">
                        {[
                            { name: 'Algorithms — Test 1', desc: '12 students · AI graded', score: '100%', badge: 'ti-code', scoreBg: 'var(--success-soft)', scoreColor: 'var(--success)' },
                            { name: 'GK Basics — Quiz 1', desc: '8 students · AI graded', score: '53%', badge: 'ti-book', scoreBg: 'var(--violet-soft)', scoreColor: 'var(--violet-primary)' },
                            { name: 'DBMS — Mid Term', desc: 'Draft · scheduled', score: 'Pending', badge: 'ti-database', scoreBg: 'var(--error-soft)', scoreColor: 'var(--error)' }
                        ].map((exam, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                                <div className="flex items-center gap-2.5">
                                    <div 
                                        className="w-[28px] h-[28px] rounded flex items-center justify-center"
                                        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--violet-primary)' }}
                                    >
                                        <i className={`ti ${exam.badge} text-sm`} />
                                    </div>
                                    <div>
                                        <h4 className="text-[12px] font-medium leading-none">{exam.name}</h4>
                                        <span className="text-[10px] text-gray-400 block mt-1">{exam.desc}</span>
                                    </div>
                                </div>
                                <span 
                                    className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
                                    style={{ backgroundColor: exam.scoreBg, color: exam.scoreColor }}
                                >
                                    {exam.score}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* ==========================================
   SUB-VIEW: Classrooms Listing
   ========================================== */
const ClassroomsView = ({ 
    classrooms, stats, loading, setOpenModal, setEditingClassroom, handleDeleteClassroom, copyToClipboard, copiedId 
}) => {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [subjectFilter, setSubjectFilter] = useState('All');

    // Filters
    const filteredClassrooms = classrooms.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.subject.toLowerCase().includes(search.toLowerCase());
        const matchesSubject = subjectFilter === 'All' || c.subject === subjectFilter;
        return matchesSearch && matchesSubject;
    });

    const uniqueSubjects = ['All', ...new Set(classrooms.map(c => c.subject))];

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-gray-50 tracking-tight">Active Classrooms</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Manage and edit your classroom circles.</p>
                </div>
                <button
                    onClick={() => setOpenModal(true)}
                    className="bg-[var(--violet-primary)] text-white px-5 py-3 rounded-2xl font-bold text-sm hover:brightness-110 transition-all shadow-md shadow-violet-600/10 flex items-center justify-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    New Classroom
                </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                    <input
                        type="text"
                        placeholder="Search classrooms by name or subject..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700/80 rounded-2xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] text-sm text-gray-900 dark:text-gray-100"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {uniqueSubjects.map(sub => (
                        <button
                            key={sub}
                            onClick={() => setSubjectFilter(sub)}
                            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
                                subjectFilter === sub 
                                ? 'bg-[var(--violet-primary)] text-white shadow-sm' 
                                : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700/60 hover:bg-gray-50'
                            }`}
                        >
                            {sub}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 shadow-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-[var(--violet-primary)] mb-2" />
                    <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest animate-pulse">Loading classrooms</p>
                </div>
            ) : filteredClassrooms.length === 0 ? (
                <div className="p-20 text-center bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 shadow-sm flex flex-col items-center">
                    <BookOpen className="w-12 h-12 text-gray-300 mb-3" />
                    <p className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">No Classrooms Found</p>
                    <p className="text-xs text-gray-400 mt-1 mb-6">Create a classroom to begin uploading study materials and managing students.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredClassrooms.map(c => {
                        const classroomStat = stats[c.id] || {};
                        const dateFormatted = c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A';
                        return (
                            <div key={c.id} className="group bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800/80 shadow-sm hover:shadow-xl hover:border-[var(--violet-primary)]/20 transition-all duration-300 flex flex-col overflow-hidden">
                                <div className="p-6 flex-1">
                                    <div className="flex items-center justify-between mb-4">
                                        <span className="bg-[var(--violet-soft)] text-[var(--violet-primary)] text-[9px] font-black px-2.5 py-1 rounded-xl uppercase tracking-widest border border-[var(--violet-primary)]/20">
                                            {c.subject}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            <button 
                                                onClick={() => setEditingClassroom(c)}
                                                className="p-1.5 text-gray-300 hover:text-[var(--violet-primary)] hover:bg-[var(--violet-soft)] rounded-lg transition-colors"
                                                title="Edit Classroom"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteClassroom(c.id)}
                                                className="p-1.5 text-gray-300 hover:text-[var(--error)] hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors"
                                                title="Delete Classroom"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                    
                                    <h3 className="text-xl font-black text-gray-900 dark:text-gray-100 group-hover:text-[var(--violet-primary)] transition-colors mb-4 line-clamp-1">{c.name}</h3>
                                    
                                    {/* Stats grid */}
                                    <div className="grid grid-cols-2 gap-3 mb-4">
                                        <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl border border-gray-100/50 dark:border-gray-800">
                                            <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Students</p>
                                            <p className="text-base font-black text-gray-900 dark:text-gray-50">{classroomStat.totalStudents || 0}</p>
                                        </div>
                                        <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-2xl border border-gray-100/50 dark:border-gray-800">
                                            <p className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Class Code</p>
                                            <div className="flex items-center justify-between mt-0.5">
                                                <code className="text-xs font-black text-[var(--violet-primary)] tracking-tight">{c.classroomCode}</code>
                                                <button onClick={() => copyToClipboard(c.classroomCode, c.id)} className="text-gray-400 hover:text-[var(--violet-primary)]">
                                                    {copiedId === c.id ? <Check className="w-3 h-3 text-[var(--violet-primary)]" /> : <Copy className="w-3 h-3" />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase tracking-wider pt-2 border-t border-gray-100/60 dark:border-gray-800">
                                        <span>Avg Performance</span>
                                        <span className="text-[var(--violet-primary)]">{classroomStat.averageScore || 0}%</span>
                                    </div>
                                    <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden mt-1.5">
                                        <div className="h-full bg-[var(--violet-primary)] rounded-full transition-all duration-500" style={{ width: `${classroomStat.averageScore || 0}%` }} />
                                    </div>
                                </div>
                                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-850 border-t border-gray-100 dark:border-gray-800/40 grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => navigate(`/staff/classrooms/${c.id}`)}
                                        className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 py-2.5 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shadow-sm flex items-center justify-center gap-1.5"
                                    >
                                        <Eye className="w-3.5 h-3.5" />
                                        Manage
                                    </button>
                                    <button
                                        onClick={() => navigate(`/staff/classrooms/${c.id}?tab=leaderboard`)}
                                        className="bg-[var(--violet-primary)] py-2.5 rounded-xl text-xs font-bold text-white hover:brightness-110 transition-colors shadow-sm flex items-center justify-center gap-1.5"
                                    >
                                        <Trophy className="w-3.5 h-3.5" />
                                        Leaderboard
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

/* ==========================================
   SUB-VIEW: Classroom Details Page
   ========================================== */
const ClassroomDetailsView = ({ staffProfile, copyToClipboard, copiedId }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get('tab') || 'class meet';
    
    // States
    const [classroom, setClassroom] = useState(null);
    const [statistics, setStatistics] = useState({});
    const [students, setStudents] = useState([]);
    const [exams, setExams] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [attendanceHistory, setAttendanceHistory] = useState([]);
    const [selectedMeetingReport, setSelectedMeetingReport] = useState(null);
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
    
    // Loading states
    const [loadingDetail, setLoadingDetail] = useState(true);
    const [loadingTab, setLoadingTab] = useState(false);
    const [loadingReport, setLoadingReport] = useState(false);
    const [viewingReportId, setViewingReportId] = useState(null);
    // Form & AI States
    const [generating, setGenerating] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [showQuestions, setShowQuestions] = useState(false);
    const [generatingFileName, setGeneratingFileName] = useState('');
    const [summarizing, setSummarizing] = useState(false);
    const [previewing, setPreviewing] = useState(false);
    const [summaryData, setSummaryData] = useState(null);
    const [previewData, setPreviewData] = useState(null);

    // Single exam leaderboard
    const [viewingLeaderboard, setViewingLeaderboard] = useState(null);

    // Edit Exam & Scheduling States
    const [editingExam, setEditingExam] = useState(null);
    const [schedulingExam, setSchedulingExam] = useState(null);
    const [isStatusToggling, setIsStatusToggling] = useState(null);
    const [activeMeet, setActiveMeet] = useState(null);



    useEffect(() => {
        fetchClassroomData();
    }, [id]);

    useEffect(() => {
        setViewingReportId(null);
        setSelectedMeetingReport(null);
        fetchTabData();
    }, [id, activeTab]);

    const fetchClassroomData = async () => {
        try {
            setLoadingDetail(true);
            const res = await api.get(`/staff/classrooms/${id}`);
            setClassroom(res.data);
            const statsRes = await api.get(`/staff/classrooms/${id}/statistics`);
            setStatistics(statsRes.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load classroom details");
        } finally {
            setLoadingDetail(false);
        }
    };

    const fetchTabData = async () => {
        setLoadingTab(true);
        try {
            if (activeTab === 'students') {
                const res = await api.get(`/staff/classrooms/${id}/students`);
                setStudents(res.data);
            } else if (activeTab === 'exams') {
                const res = await api.get(`/exams/classroom/${id}`);
                setExams(res.data);
            } else if (activeTab === 'materials') {
                const res = await api.get(`/materials/classroom/${id}`);
                setMaterials(res.data);
            } else if (activeTab === 'leaderboard') {
                const res = await api.get(`/staff/classrooms/${id}/leaderboard`);
                setLeaderboard(res.data);
            } else if (activeTab === 'attendance') {
                const res = await api.get(`/attendance/history/classroom/${id}`);
                setAttendanceHistory(res.data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingTab(false);
        }
    };

    const fetchMeetingReport = async (meetingId) => {
        setLoadingReport(true);
        try {
            const res = await api.get(`/attendance/report/${meetingId}`);
            setSelectedMeetingReport(res.data);
            setViewingReportId(meetingId);
        } catch (err) {
            console.error("Failed to fetch meeting report", err);
            toast.error("Failed to load meeting report details");
        } finally {
            setLoadingReport(false);
        }
    };

    const downloadAttendanceReport = async (meetingId, format) => {
        try {
            const response = await api.get(`/attendance/export/${format}/${meetingId}`, {
                responseType: 'blob'
            });
            const blob = new Blob([response.data], { 
                type: format === 'pdf' ? 'application/pdf' : 
                      format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 
                      'text/csv'
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `attendance_report_${meetingId}.${format === 'excel' ? 'xlsx' : format}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success(`Downloaded ${format.toUpperCase()} Report successfully!`);
        } catch (err) {
            console.error(`Failed to download ${format} report`, err);
            toast.error(`Failed to download ${format.toUpperCase()} report`);
        }
    };

    const handleUploadSuccess = () => {
        fetchTabData();
        toast.success("Material stored in classroom successfully!");
    };

    // AI Quiz / Summarize / Preview methods
    const handleGenerateQuestions = async (fileName, limit = 5) => {
        setGenerating(true);
        setGeneratingFileName(fileName);
        try {
            const res = await api.post(`/materials/generate-questions/${encodeURIComponent(fileName)}?limit=${limit}`);
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            setQuestions(data);
            setShowQuestions(true);
        } catch (err) {
            console.error(err);
            toast.error("Quiz Error: " + (err.response?.data?.message || err.response?.data || "Failed to generate questions."));
        } finally {
            setGenerating(false);
        }
    };

    const handleSummarize = async (fileName) => {
        setSummarizing(true);
        setGeneratingFileName(fileName);
        try {
            const res = await api.get(`/materials/summarize/${encodeURIComponent(fileName)}`);
            setSummaryData({ fileName, summary: res.data.summary });
        } catch (err) {
            console.error(err);
            toast.error("Summarize failed.");
        } finally {
            setSummarizing(false);
            setGeneratingFileName('');
        }
    };

    const handlePreview = async (fileName) => {
        setPreviewing(true);
        setGeneratingFileName(fileName);
        try {
            const res = await api.get(`/materials/preview/${encodeURIComponent(fileName)}`);
            setPreviewData({ fileName, preview: res.data.preview });
        } catch (err) {
            console.error(err);
            toast.error("Preview failed.");
        } finally {
            setPreviewing(false);
            setGeneratingFileName('');
        }
    };

    const openMaterial = (fileName) => {
        window.open(`${API_BASE_URL}/api/materials/${encodeURIComponent(fileName)}`, '_blank');
    };

    const handleDeleteFile = async (fileName) => {
        try {
            await api.delete(`/materials/files/${encodeURIComponent(fileName)}`);
            fetchTabData();
            toast.success("Material deleted successfully");
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete material");
        }
    };

    // Exam Management
    const handleToggleStatus = async (examId) => {
        setIsStatusToggling(examId);
        try {
            await api.patch(`/exams/${examId}/status`);
            fetchTabData();
            toast.success("Exam status updated");
        } catch (err) {
            console.error(err);
            toast.error("Failed to toggle status");
        } finally {
            setIsStatusToggling(null);
        }
    };

    const handleDuplicateExam = async (examId) => {
        try {
            await api.post(`/exams/${examId}/duplicate`);
            fetchTabData();
            toast.success("Exam duplicated successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to duplicate exam");
        }
    };

    const handleUpdateExam = async (e) => {
        e.preventDefault();
        if (!editingExam) return;
        try {
            await api.put(`/exams/${editingExam.id}`, editingExam);
            setEditingExam(null);
            fetchTabData();
            toast.success("Exam details updated!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to update exam");
        }
    };


    const handleSaveSchedule = async (e) => {
        e.preventDefault();
        if (!schedulingExam) return;
        try {
            await api.put(`/exams/${schedulingExam.id}`, schedulingExam);
            setSchedulingExam(null);
            fetchTabData();
            toast.success("Exam schedule updated!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to save schedule");
        }
    };

    const handleDeleteExam = async (examId) => {
        try {
            await api.delete(`/exams/${examId}`);
            fetchTabData();
            toast.success("Exam deleted successfully");
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete exam");
        }
    };

    // jsPDF Leaderboard generator
    const generatePDF = () => {
        if (!classroom || leaderboard.length === 0) return;
        
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
        
        const primaryColor = [16, 185, 129]; 
        const secondaryColor = [31, 41, 55]; 
        
        // Header
        doc.setFillColor(...secondaryColor);
        doc.rect(0, 0, pageWidth, 48, 'F');
        
        // AI CLASSROOM branding
        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("AI CLASSROOM", 15, 16);
        
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("CLASSROOM PERFORMANCE REPORT", 15, 33);
        
        // Accent line
        doc.setFillColor(...primaryColor);
        doc.rect(0, 48, pageWidth, 2, 'F');
        
        // Metadata details
        doc.setTextColor(...secondaryColor);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        const yMetaStart = 58;
        doc.text(`Classroom Name: ${classroom.name}`, 15, yMetaStart);
        doc.text(`Subject: ${classroom.subject}`, 15, yMetaStart + 6);
        doc.text(`Class Code: ${classroom.classroomCode}`, 15, yMetaStart + 12);
        
        doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, pageWidth - 85, yMetaStart);
        doc.text(`Staff Name: ${staffProfile?.name || staffProfile?.email || 'Educator'}`, pageWidth - 85, yMetaStart + 6);
        
        // Statistics bar
        doc.setFillColor(243, 244, 246);
        doc.rect(15, 75, pageWidth - 30, 20, 'F');
        
        doc.setTextColor(55, 65, 81);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("STUDENT COUNT", 22, 83);
        doc.text("EXAM COUNT", 72, 83);
        doc.text("CLASS AVERAGE", 122, 83);
        doc.text("COMPLETION RATE", 172, 83);
        
        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.text(String(statistics.studentCount || 0), 22, 91);
        doc.text(String(statistics.examCount || 0), 72, 91);
        doc.text(`${statistics.averageScore || 0}%`, 122, 91);
        doc.text(`${statistics.completionRate || 0}%`, 172, 91);
        
        // Leaderboard Table
        const headers = [['Rank', 'Student Name', 'Average Score', 'Attempts', 'Attendance']];
        const rows = leaderboard.map(row => [
            row.rank,
            row.studentName || row.email,
            `${row.averageScore}%`,
            row.examsAttempted,
            `${row.attendancePercentage}%`
        ]);
        
        autoTable(doc, {
            head: headers,
            body: rows,
            startY: 105,
            theme: 'striped',
            headStyles: {
                fillColor: primaryColor,
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251]
            },
            styles: {
                font: "helvetica",
                fontSize: 9,
                cellPadding: 4
            },
            didDrawPage: (data) => {
                doc.setFontSize(8);
                doc.setTextColor(156, 163, 175);
                doc.setFont("helvetica", "italic");
                doc.text("AI Classroom — Exam & Learning Management System", 15, doc.internal.pageSize.height - 10);
                
                const pageStr = `Page ${doc.internal.getCurrentPageInfo().pageNumber}`;
                doc.text(pageStr, pageWidth - 25, doc.internal.pageSize.height - 10);
            }
        });
        
        doc.save(`leaderboard_${classroom.name.toLowerCase().replace(/\s+/g, '_')}.pdf`);
        toast.success("Leaderboard PDF downloaded!");
    };

    if (loadingDetail) {
        return (
            <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 shadow-sm animate-pulse">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--violet-primary)] mb-2" />
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Classroom Info</p>
            </div>
        );
    }

    if (!classroom) {
        return (
            <div className="p-10 text-center bg-white dark:bg-gray-900 rounded-3xl shadow-sm border">
                <ShieldAlert className="w-10 h-10 text-[var(--error)] mx-auto mb-3" />
                <h3 className="text-lg font-black text-gray-900 dark:text-gray-100">Classroom Not Found</h3>
                <button onClick={() => navigate('/staff/classrooms')} className="mt-4 text-xs font-bold text-[var(--violet-primary)] hover:underline">Back to classrooms</button>
            </div>
        );
    }

    const createdDate = classroom.createdAt ? new Date(classroom.createdAt).toLocaleDateString() : 'N/A';

    return (
        <div className="space-y-8 animate-in fade-in duration-500" style={{ color: 'var(--text-primary)' }}>
            {/* Header info */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => navigate('/staff/classrooms')}
                        className="p-2.5 rounded-xl transition-colors border text-gray-600 dark:text-gray-300"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>{classroom.name}</h1>
                            <span className="bg-[var(--violet-soft)] text-[var(--violet-primary)] text-[8px] font-black px-2.5 py-0.5 rounded-lg uppercase tracking-widest border border-[var(--violet-primary)]/20">
                                {classroom.subject}
                            </span>
                        </div>
                        <p className="text-xs text-gray-400 font-semibold mt-1">Created on {createdDate}</p>
                    </div>
                </div>
                
                {/* Classroom Invite Code Card */}
                <div className="rounded-2xl p-4 flex items-center gap-4 shadow-sm border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                    <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Classroom Invite Code</span>
                        <code className="text-lg font-black text-[var(--violet-primary)] select-all tracking-tight">{classroom.classroomCode}</code>
                    </div>
                    <button 
                        onClick={() => copyToClipboard(classroom.classroomCode, classroom.id)}
                        className="p-2.5 text-gray-400 hover:text-[var(--violet-primary)] hover:bg-[var(--violet-soft)] rounded-xl border border-gray-200 dark:border-gray-700 transition-all"
                    >
                        {copiedId === classroom.id ? <Check className="w-4 h-4 text-[var(--violet-primary)]" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>
            </div>

            {/* Statistics row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Student Count', value: statistics.studentCount || 0 },
                    { label: 'Exam Count', value: statistics.examCount || 0 },
                    { label: 'Average Score', value: `${statistics.averageScore || 0}%` },
                    { label: 'Completion Rate', value: `${statistics.completionRate || 0}%` }
                ].map((stat, idx) => (
                    <div key={idx} className="rounded-2xl p-4 shadow-sm border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                        <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>{stat.label}</span>
                        <p className="text-xl font-black mt-1" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
                    </div>
                ))}
            </div>
            {/* Tabs Navigation */}
            <div className="flex border-b overflow-x-auto" style={{ borderColor: 'var(--border-color)' }}>
                {['students', 'exams', 'materials', 'leaderboard', 'attendance', 'class meet'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setSearchParams({ tab })}
                        className={`py-3 px-6 text-sm font-bold border-b-2 transition-all uppercase tracking-widest whitespace-nowrap ${
                            activeTab === tab 
                            ? 'text-[var(--violet-primary)]' 
                            : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                        }`}
                        style={{ borderBottomColor: activeTab === tab ? 'var(--violet-primary)' : 'transparent', color: activeTab === tab ? 'var(--violet-primary)' : undefined }}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab content panel */}
            <div className="min-h-[300px]">
                {loadingTab ? (
                    <div className="h-64 flex flex-col items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-[var(--violet-primary)] mb-2" />
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Tab Content</p>
                    </div>
                ) : (
                    <div>
                        {/* Tab 1: Students */}
                        {activeTab === 'students' && (
                            <div className="rounded-3xl shadow-sm overflow-hidden border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                {students.length === 0 ? (
                                    <div className="p-16 text-center">
                                        <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>No Students Enrolled Yet</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm border-collapse">
                                            <thead>
                                                <tr className="text-[10px] font-bold uppercase tracking-wider border-b" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                                    <th className="p-4 pl-6">Student Name</th>
                                                    <th className="p-4">Email Address</th>
                                                    <th className="p-4">Join Date</th>
                                                    <th className="p-4 text-right pr-6">Performance</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {students.map((student, idx) => (
                                                    <tr key={idx} className="hover:bg-purple-500/5 transition-colors border-b" style={{ borderColor: 'var(--border-color)' }}>
                                                        <td className="p-4 pl-6 font-bold" style={{ color: 'var(--text-primary)' }}>{student.name}</td>
                                                        <td className="p-4 font-semibold" style={{ color: 'var(--text-secondary)' }}>{student.email}</td>
                                                        <td className="p-4 font-medium" style={{ color: 'var(--text-muted)' }}>{new Date(student.joinDate).toLocaleDateString()}</td>
                                                        <td className="p-4 text-right pr-6">
                                                            <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                                                                student.averageScore >= 80 
                                                                ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border border-emerald-100' 
                                                                : student.averageScore >= 60 
                                                                    ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 border border-blue-100' 
                                                                    : student.averageScore >= 40
                                                                        ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 border border-amber-100'
                                                                        : 'bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-100'
                                                            }`}>
                                                                {student.averageScore}% - {student.performanceLevel}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Tab 2: Exams */}
                        {activeTab === 'exams' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>Exams conducted</h3>
                                        <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>{exams.length} Exams available</span>
                                    </div>
                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
                                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--violet-primary)' }} />
                                        <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>AI Generated only</span>
                                    </div>
                                </div>
                                
                                {exams.length === 0 ? (
                                    <div className="p-16 text-center border rounded-3xl" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                        <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>No Exams Conducted</p>
                                        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Upload study materials in the "materials" tab to generate a quiz.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {exams.map(exam => (
                                            <div key={exam.id} className="rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                                <div className="flex items-center justify-between mb-4">
                                                    <span className={`text-[8px] font-black px-2.5 py-1 rounded-xl uppercase tracking-widest border ${
                                                        exam.status === 'PUBLISHED' 
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border-emerald-100' 
                                                        : 'bg-gray-100 dark:bg-gray-800 text-gray-500 border-transparent'
                                                    }`}>
                                                        {exam.status === 'PUBLISHED' ? 'Active' : 'Draft'}
                                                    </span>
                                                    <span className="text-[10px] text-gray-400 font-bold">{exam.totalQuestions} Questions</span>
                                                </div>
                                                
                                                <h4 className="text-lg font-black line-clamp-1" style={{ color: 'var(--text-primary)' }}>{exam.title}</h4>
                                                
                                                <div className="space-y-2 mt-4 text-xs font-bold uppercase tracking-widest pt-3 border-t" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                                    <div className="flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        <span>Due: {exam.dueDate ? new Date(exam.dueDate).toLocaleDateString() : 'N/A'}</span>
                                                    </div>
                                                </div>
                                                
                                                <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                                    <button 
                                                        onClick={() => setViewingLeaderboard(exam)}
                                                        className="bg-emerald-50 hover:bg-emerald-100/70 text-emerald-700 text-xs font-bold py-2.5 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5"
                                                    >
                                                        <Trophy className="w-3.5 h-3.5" />
                                                        Grades
                                                    </button>
                                                    
                                                    <button 
                                                        onClick={() => handleToggleStatus(exam.id)}
                                                        className={`text-xs font-bold py-2.5 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 ${
                                                            exam.status === 'PUBLISHED' 
                                                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-700' 
                                                            : 'bg-[var(--violet-primary)] hover:brightness-110 text-white'
                                                        }`}
                                                    >
                                                        {exam.status === 'PUBLISHED' ? 'Draft' : 'Activate'}
                                                    </button>
                                                </div>
                                                
                                                <div className="flex justify-end gap-1.5 mt-3 pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                                    <button onClick={() => setSchedulingExam(exam)} className="p-2 text-gray-300 hover:text-[var(--violet-primary)]" title="Schedule">
                                                        <Calendar className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => handleDuplicateExam(exam.id)} className="p-2 text-gray-300 hover:text-indigo-500" title="Duplicate">
                                                        <Copy className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => setEditingExam(exam)} className="p-2 text-gray-300 hover:text-[var(--violet-primary)]" title="Edit">
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => handleDeleteExam(exam.id)} className="p-2 text-gray-300 hover:text-[var(--error)]" title="Delete">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Tab 3: Materials */}
                        {activeTab === 'materials' && (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-6">
                                    <h3 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>Study circles notes</h3>
                                    
                                    {materials.length === 0 ? (
                                        <div className="p-16 text-center border rounded-3xl" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>No materials uploaded yet</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {materials.map((file, idx) => (
                                                <div key={idx} className="group p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                                    <div className="flex items-center gap-3 truncate">
                                                        <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 rounded-xl">
                                                            <FileText className="w-5 h-5" />
                                                        </div>
                                                        <div className="truncate">
                                                            <button
                                                                onClick={() => openMaterial(file.fileUrl)}
                                                                className="text-sm font-bold truncate hover:underline hover:text-[var(--violet-primary)] transition-colors text-left block w-full"
                                                                title={`Open: ${file.title || file.fileUrl}`}
                                                                style={{ color: 'var(--text-primary)' }}
                                                            >
                                                                {file.title || file.fileUrl}
                                                            </button>
                                                            <p className="text-[10px] text-gray-400 font-bold uppercase mt-0.5 tracking-wider">PDF File</p>
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-2 self-end sm:self-center">
                                                        <button 
                                                            onClick={() => openMaterial(file.fileUrl)}
                                                            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold rounded-lg border border-emerald-200 dark:border-emerald-800"
                                                        >
                                                            <svg xmlns='http://www.w3.org/2000/svg' className='w-3.5 h-3.5' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'/><polyline points='15 3 21 3 21 9'/><line x1='10' y1='14' x2='21' y2='3'/></svg>
                                                            Open
                                                        </button>
                                                        <button 
                                                            onClick={() => handleSummarize(file.fileUrl)}
                                                            className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs font-bold rounded-lg border"
                                                        >
                                                            Summary
                                                        </button>
                                                        <div className="flex items-center gap-1.5 border rounded-xl px-2.5 py-1" style={{ borderColor: 'var(--violet-primary)', backgroundColor: 'var(--bg-surface)' }}>
                                                            <span className="text-[9px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: 'var(--violet-primary)' }}>Qs:</span>
                                                            <select
                                                                value={quizLimits[file.fileUrl] || 5}
                                                                onChange={(e) => setQuizLimits(prev => ({ ...prev, [file.fileUrl]: parseInt(e.target.value) }))}
                                                                className="bg-transparent text-[11px] font-black focus:outline-none cursor-pointer"
                                                                style={{ color: 'var(--text-primary)' }}
                                                            >
                                                                {[5, 10, 15, 20, 25, 30].map(n => (
                                                                    <option key={n} value={n}>{n}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <button
                                                            onClick={() => handleGenerateQuestions(file.fileUrl, quizLimits[file.fileUrl] || 5)}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-white shadow-sm transition-all hover:brightness-110 active:scale-95"
                                                            style={{ background: 'linear-gradient(135deg, var(--violet-primary), var(--violet-light))' }}
                                                            title={`Generate ${quizLimits[file.fileUrl] || 5} AI questions`}
                                                        >
                                                            <Sparkles className="w-3.5 h-3.5" />
                                                            AI Quiz
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteFile(file.fileUrl)}
                                                            className="p-2 text-gray-300 hover:text-[var(--error)] rounded-lg"
                                                            title="Delete Note"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                
                                <div>
                                    <FileUpload onUploadSuccess={handleUploadSuccess} classroomId={id} />
                                </div>
                            </div>
                        )}

                        {/* Tab 4: Leaderboard */}
                        {activeTab === 'leaderboard' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>Performance Leaderboard</h3>
                                        <p className="text-xs text-gray-400">Ranked averages of student scores</p>
                                    </div>
                                    
                                    {leaderboard.length > 0 && (
                                        <button
                                            onClick={generatePDF}
                                            className="bg-[var(--violet-primary)] hover:brightness-110 text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-md flex items-center gap-2"
                                        >
                                            <Download className="w-4 h-4" />
                                            Download Leaderboard PDF
                                        </button>
                                    )}
                                </div>

                                <div className="rounded-3xl shadow-sm overflow-hidden border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                    {leaderboard.length === 0 ? (
                                        <div className="p-16 text-center">
                                            <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No scores available</p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm border-collapse">
                                                <thead>
                                                    <tr className="text-[10px] font-bold uppercase tracking-wider border-b" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                                        <th className="p-4 pl-6 text-center w-16">Rank</th>
                                                        <th className="p-4">Student Name</th>
                                                        <th className="p-4 text-center">Average Score</th>
                                                        <th className="p-4 text-center">Exams Attempted</th>
                                                        <th className="p-4 text-center pr-6">Attendance</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {leaderboard.map((student, idx) => {
                                                        const isTop3 = student.rank <= 3;
                                                        const medalColors = ['text-yellow-500', 'text-gray-400', 'text-amber-600'];
                                                         return (
                                                             <tr key={idx} className="hover:bg-purple-500/5 transition-colors border-b" style={{ borderColor: 'var(--border-color)' }}>
                                                                 <td className="p-4 pl-6 text-center font-black">
                                                                     {isTop3 ? (
                                                                         <div className="flex items-center justify-center">
                                                                             <Trophy className={`w-5 h-5 ${medalColors[student.rank - 1]}`} />
                                                                         </div>
                                                                     ) : (
                                                                         <span className="text-gray-400 font-bold">{student.rank}</span>
                                                                     )}
                                                                 </td>
                                                                 <td className="p-4 font-bold" style={{ color: 'var(--text-primary)' }}>
                                                                    <div className="flex items-center gap-2">
                                                                        <span>{student.studentName}</span>
                                                                        {student.rank === 1 && <span className="bg-yellow-50 dark:bg-yellow-950/20 text-yellow-600 border border-yellow-100 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg">Top Performer</span>}
                                                                    </div>
                                                                </td>
                                                                <td className="p-4 text-center text-emerald-600 dark:text-emerald-400 font-black">{student.averageScore}%</td>
                                                                <td className="p-4 text-center text-gray-500 dark:text-gray-400 font-bold">{student.examsAttempted} Attempts</td>
                                                                <td className="p-4 text-center pr-6 font-black" style={{ color: 'var(--violet-primary)' }}>{student.attendancePercentage}%</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Tab 5: Attendance */}
                        {activeTab === 'attendance' && (
                            <div className="space-y-6 animate-in fade-in duration-300">
                                {viewingReportId === null ? (
                                    /* Mode 1: HISTORY LIST VIEW */
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>Attendance History</h3>
                                                <p className="text-xs text-gray-400">View and download reports for meetings and lectures conducted in this classroom</p>
                                            </div>
                                        </div>

                                        <div className="rounded-3xl shadow-sm overflow-hidden border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                                            {attendanceHistory.length === 0 ? (
                                                <div className="p-16 text-center">
                                                    <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Attendance Data Available</p>
                                                </div>
                                            ) : (
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-left text-sm border-collapse">
                                                        <thead>
                                                            <tr className="text-[10px] font-bold uppercase tracking-wider border-b" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                                                                <th className="p-4 pl-6">Meeting Name</th>
                                                                <th className="p-4">Date</th>
                                                                <th className="p-4 text-center">Present Count</th>
                                                                <th className="p-4 text-center">Absent Count</th>
                                                                <th className="p-4 text-center">Attendance %</th>
                                                                <th className="p-4 text-right pr-6">Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {attendanceHistory.map((meeting, idx) => (
                                                                <tr key={idx} className="hover:bg-purple-500/5 transition-colors border-b" style={{ borderColor: 'var(--border-color)' }}>
                                                                    <td className="p-4 pl-6 font-bold" style={{ color: 'var(--text-primary)' }}>
                                                                        {meeting.meetingName}
                                                                    </td>
                                                                    <td className="p-4 text-gray-500 dark:text-gray-400 font-semibold">
                                                                        {new Date(meeting.meetingDate).toLocaleDateString()} {new Date(meeting.meetingDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                                    </td>
                                                                    <td className="p-4 text-center text-emerald-600 dark:text-emerald-400 font-black">
                                                                        {meeting.presentCount}
                                                                    </td>
                                                                    <td className="p-4 text-center text-red-500 font-black">
                                                                        {meeting.absentCount}
                                                                    </td>
                                                                    <td className="p-4 text-center font-black" style={{ color: 'var(--violet-primary)' }}>
                                                                         {meeting.attendancePercentage}%
                                                                     </td>
                                                                    <td className="p-4 text-right pr-6 space-x-2">
                                                                        <button
                                                                            onClick={() => fetchMeetingReport(meeting.id)}
                                                                            className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs font-bold rounded-lg border inline-flex items-center gap-1 transition-all"
                                                                        >
                                                                            <Eye className="w-3.5 h-3.5" /> View
                                                                        </button>
                                                                        <button
                                                                            onClick={() => downloadAttendanceReport(meeting.id, 'pdf')}
                                                                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-lg border border-emerald-250 inline-flex items-center gap-1 transition-all"
                                                                            title="Download PDF"
                                                                        >
                                                                            <Download className="w-3.5 h-3.5" /> PDF
                                                                        </button>
                                                                        <button
                                                                            onClick={() => downloadAttendanceReport(meeting.id, 'excel')}
                                                                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 text-xs font-bold rounded-lg border border-blue-250 inline-flex items-center gap-1 transition-all"
                                                                            title="Download Excel"
                                                                        >
                                                                            <Download className="w-3.5 h-3.5" /> Excel
                                                                        </button>
                                                                        <button
                                                                             onClick={() => downloadAttendanceReport(meeting.id, 'csv')}
                                                                             className="px-3 py-1.5 text-xs font-bold rounded-lg border inline-flex items-center gap-1 transition-all hover:brightness-95"
                                                                             style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)', borderColor: 'var(--border-color)' }}
                                                                             title="Download CSV"
                                                                         >
                                                                            <Download className="w-3.5 h-3.5" /> CSV
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    /* Mode 2: DETAILED REPORT VIEW */
                                    <div className="space-y-6">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <button
                                                onClick={() => setViewingReportId(null)}
                                                className="self-start text-xs font-bold text-gray-500 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-all uppercase tracking-wider"
                                            >
                                                <ArrowLeft className="w-4 h-4" /> Back to Attendance History
                                            </button>

                                            {/* Download Attendance Report Dropdown */}
                                            {selectedMeetingReport && (
                                                <div className="relative">
                                                    <button
                                                        onClick={() => setShowDownloadDropdown(!showDownloadDropdown)}
                                                        className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all"
                                                    >
                                                        <Download className="w-4 h-4" /> Download Attendance Report
                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                    </button>

                                                    {showDownloadDropdown && (
                                                        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 py-2 z-30">
                                                            <button
                                                                onClick={() => { downloadAttendanceReport(viewingReportId, 'pdf'); setShowDownloadDropdown(false); }}
                                                                className="w-full text-left px-4 py-2 text-xs font-bold text-gray-750 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 transition-colors flex items-center gap-2"
                                                            >
                                                                <FileText className="w-4 h-4 text-red-500" /> PDF Report
                                                            </button>
                                                            <button
                                                                onClick={() => { downloadAttendanceReport(viewingReportId, 'excel'); setShowDownloadDropdown(false); }}
                                                                className="w-full text-left px-4 py-2 text-xs font-bold text-gray-750 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 transition-colors flex items-center gap-2"
                                                            >
                                                                <FileText className="w-4 h-4 text-green-500" /> Excel Report (.xlsx)
                                                            </button>
                                                            <button
                                                                onClick={() => { downloadAttendanceReport(viewingReportId, 'csv'); setShowDownloadDropdown(false); }}
                                                                className="w-full text-left px-4 py-2 text-xs font-bold text-gray-750 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 transition-colors flex items-center gap-2"
                                                            >
                                                                <FileText className="w-4 h-4 text-blue-500" /> CSV Report
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {loadingReport || !selectedMeetingReport ? (
                                            <div className="h-64 flex flex-col items-center justify-center">
                                                <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mb-2" />
                                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Meeting Report</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-6">
                                                {/* Meeting Header */}
                                                <div className="bg-gray-50/60 dark:bg-gray-800/40 border border-gray-150 dark:border-gray-800 rounded-3xl p-6">
                                                    <h3 className="text-xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                                                        {selectedMeetingReport.meeting.meetingName}
                                                    </h3>
                                                    
                                                    {/* Meeting Information Grid */}
                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
                                                        <div>
                                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Classroom Name</span>
                                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-250 mt-1 block">{classroom.name}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Subject</span>
                                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-250 mt-1 block">{classroom.subject}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Meeting Date</span>
                                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-250 mt-1 block">
                                                                {new Date(selectedMeetingReport.meeting.meetingDate).toLocaleDateString()} {new Date(selectedMeetingReport.meeting.meetingDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Meeting Duration</span>
                                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-250 mt-1 block">{selectedMeetingReport.meeting.duration} minutes</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Statistics Cards Grid */}
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                    {[
                                                        { label: 'Total Students', value: selectedMeetingReport.statistics.totalStudents, color: 'text-gray-700 dark:text-gray-300' },
                                                        { label: 'Present Students', value: selectedMeetingReport.statistics.presentStudents, color: 'text-emerald-600 dark:text-emerald-400' },
                                                        { label: 'Absent Students', value: selectedMeetingReport.statistics.absentStudents, color: 'text-red-500' },
                                                        { label: 'Attendance Percentage', value: `${selectedMeetingReport.statistics.attendancePercentage}%`, color: 'text-indigo-600 dark:text-indigo-400' }
                                                    ].map((stat, idx) => (
                                                        <div key={idx} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-150 dark:border-gray-800 p-5 shadow-sm text-center">
                                                            <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">{stat.label}</span>
                                                            <p className={`text-2xl font-black mt-2 ${stat.color}`}>{stat.value}</p>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Detailed Student Attendance Table */}
                                                <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl shadow-sm overflow-hidden">
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-left text-sm border-collapse">
                                                            <thead>
                                                                <tr className="bg-gray-50/60 dark:bg-gray-800/50 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                                                                    <th className="p-4 pl-6">Student ID</th>
                                                                    <th className="p-4">Student Name</th>
                                                                    <th className="p-4">Email</th>
                                                                    <th className="p-4">Status</th>
                                                                    <th className="p-4">Attendance Time</th>
                                                                    <th className="p-4">Join Time</th>
                                                                    <th className="p-4">Leave Time</th>
                                                                    <th className="p-4 text-right pr-6">Duration Attended</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
                                                                {selectedMeetingReport.attendanceTable.map((record, idx) => (
                                                                    <tr key={idx} className="hover:bg-gray-50/40 dark:hover:bg-gray-800/20">
                                                                        <td className="p-4 pl-6 text-gray-400 font-semibold">{record.studentId}</td>
                                                                        <td className="p-4 font-bold text-gray-700 dark:text-gray-200">{record.studentName}</td>
                                                                        <td className="p-4 text-gray-500 dark:text-gray-400 font-semibold">{record.email}</td>
                                                                        <td className="p-4">
                                                                            <span className={`text-[8px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider ${
                                                                                record.status === 'Present' 
                                                                                ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border border-emerald-100' 
                                                                                : record.status === 'Late'
                                                                                    ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 border border-amber-100'
                                                                                    : 'bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-100'
                                                                            }`}>
                                                                                {record.status}
                                                                            </span>
                                                                        </td>
                                                                        <td className="p-4 text-gray-500 dark:text-gray-400 font-medium">
                                                                            {record.attendanceTime ? new Date(record.attendanceTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}
                                                                        </td>
                                                                        <td className="p-4 text-gray-400 font-medium">
                                                                            {record.joinTime ? new Date(record.joinTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}
                                                                        </td>
                                                                        <td className="p-4 text-gray-400 font-medium">
                                                                            {record.leaveTime ? new Date(record.leaveTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}
                                                                        </td>
                                                                        <td className="p-4 text-right pr-6 font-bold text-gray-750 dark:text-gray-350">
                                                                            {record.duration ? `${record.duration} mins` : '-'}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Tab 6: Class Meet */}
                        {activeTab === 'class meet' && (
                            <ClassMeetTab 
                                classroomId={id} 
                                role="ROLE_STAFF" 
                                onJoinMeet={(meeting) => setActiveMeet(meeting)} 
                            />
                        )}
                    </div>
                )}
            </div>

            {/* AI Generated Questions Modal */}
            {showQuestions && (
                <QuestionDisplay
                    questions={questions}
                    classroomId={id}
                    classrooms={[classroom]}
                    fileName={generatingFileName}
                    onClose={() => setShowQuestions(false)}
                />
            )}

            {/* Single Exam Leaderboard Modal */}
            {viewingLeaderboard && (
                <Leaderboard
                    examId={viewingLeaderboard.id}
                    examTitle={viewingLeaderboard.title}
                    onClose={() => setViewingLeaderboard(null)}
                />
            )}

            {/* AI Summary / Preview Dialogs */}
            {summaryData && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="rounded-3xl max-w-xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                        <div className="p-6 border-b flex justify-between items-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
                            <h4 className="text-lg font-black uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>Summary: {summaryData.fileName}</h4>
                            <button onClick={() => setSummaryData(null)} className="p-1 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1 text-sm leading-relaxed font-medium whitespace-pre-wrap select-text" style={{ color: 'var(--text-secondary)' }}>
                            {summaryData.summary}
                        </div>
                    </div>
                </div>
            )}

            {previewData && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="rounded-3xl max-w-xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                        <div className="p-6 border-b flex justify-between items-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
                            <h4 className="text-lg font-black uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>Preview: {previewData.fileName}</h4>
                            <button onClick={() => setPreviewData(null)} className="p-1 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1 text-xs font-mono leading-normal whitespace-pre-wrap select-text" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}>
                            {previewData.preview}
                        </div>
                    </div>
                </div>
            )}

            {/* Exam Edit Dialog */}
            {editingExam && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full border shadow-2xl overflow-hidden">
                        <form onSubmit={handleUpdateExam} className="p-6 space-y-4">
                            <div className="flex justify-between items-center border-b pb-3">
                                <h4 className="text-lg font-black text-gray-900 dark:text-gray-50">Edit Exam Details</h4>
                                <button type="button" onClick={() => setEditingExam(null)} className="text-gray-400"><X className="w-5 h-5" /></button>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Title</label>
                                <input
                                    type="text"
                                    required
                                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-2 px-3 text-sm"
                                    value={editingExam.title}
                                    onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t">
                                <button type="button" onClick={() => setEditingExam(null)} className="px-4 py-2 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Exam Schedule Dialog */}
            {schedulingExam && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full border shadow-2xl overflow-hidden">
                        <form onSubmit={handleSaveSchedule} className="p-6 space-y-4">
                            <div className="flex justify-between items-center border-b pb-3">
                                <h4 className="text-lg font-black text-gray-900 dark:text-gray-50">Schedule Exam</h4>
                                <button type="button" onClick={() => setSchedulingExam(null)} className="text-gray-400"><X className="w-5 h-5" /></button>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Due Date</label>
                                <input
                                    type="datetime-local"
                                    required
                                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-800 dark:text-gray-100"
                                    value={schedulingExam.dueDate || ''}
                                    onChange={(e) => setSchedulingExam({ ...schedulingExam, dueDate: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t">
                                <button type="button" onClick={() => setSchedulingExam(null)} className="px-4 py-2 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold">Save Schedule</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}


            {/* Class Meet Room Overlay */}
            {activeMeet && (
                <ClassMeetRoom 
                    meeting={activeMeet} 
                    userProfile={staffProfile || { role: 'ROLE_STAFF', email: 'staff@classroom.com', name: 'Educator' }}
                    onLeave={() => {
                        setActiveMeet(null);
                        fetchTabData();
                    }}
                />
            )}
        </div>
    );
};

const ExamsView = ({ classrooms }) => {
    const [selectedClassroomId, setSelectedClassroomId] = useState('');
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(false);

    // Edit Exam & Scheduling States
    const [editingExam, setEditingExam] = useState(null);
    const [schedulingExam, setSchedulingExam] = useState(null);
    const [isStatusToggling, setIsStatusToggling] = useState(null);
    const [viewingLeaderboard, setViewingLeaderboard] = useState(null);

    // AI Create Exam States
    const [showCreateExamAiModal, setShowCreateExamAiModal] = useState(false);
    const [aiExamClassroomId, setAiExamClassroomId] = useState('');
    const [aiExamName, setAiExamName] = useState('');
    const [aiExamTopic, setAiExamTopic] = useState('');
    const [aiExamLimit, setAiExamLimit] = useState(5);
    const [generatingAi, setGeneratingAi] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [showQuestions, setShowQuestions] = useState(false);

    const [classroomMaterials, setClassroomMaterials] = useState([]);
    const [selectedMaterialFile, setSelectedMaterialFile] = useState('');

    useEffect(() => {
        if (showCreateExamAiModal && classrooms && classrooms.length > 0) {
            setAiExamClassroomId(selectedClassroomId || classrooms[0].id);
        }
    }, [showCreateExamAiModal, selectedClassroomId, classrooms]);

    useEffect(() => {
        if (aiExamClassroomId) {
            fetchClassroomMaterials(aiExamClassroomId);
        } else {
            setClassroomMaterials([]);
        }
        setSelectedMaterialFile('');
    }, [aiExamClassroomId]);

    const fetchClassroomMaterials = async (classroomId) => {
        try {
            const res = await api.get(`/materials/classroom/${classroomId}`);
            setClassroomMaterials(res.data);
        } catch (err) {
            console.error("Failed to fetch classroom materials", err);
        }
    };

    const handleGenerateExamAi = async (e) => {
        e.preventDefault();
        if (!aiExamName.trim()) {
            toast.error("Please enter an exam name");
            return;
        }
        setGeneratingAi(true);
        try {
            const res = await api.post(`/exams/generate-ai?classroomId=${aiExamClassroomId}&examName=${encodeURIComponent(aiExamName)}&topic=${encodeURIComponent(aiExamTopic)}&fileName=${encodeURIComponent(selectedMaterialFile)}&limit=${aiExamLimit}`);
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            setQuestions(data);
            setShowCreateExamAiModal(false);
            setAiExamName('');
            setAiExamTopic('');
            setSelectedMaterialFile('');
            setAiExamLimit(5);
            setShowQuestions(true);
        } catch (err) {
            console.error(err);
            toast.error("Generation failed: " + (err.response?.data?.message || err.response?.data || "Could not generate questions."));
        } finally {
            setGeneratingAi(false);
        }
    };



    useEffect(() => {
        if (classrooms && classrooms.length > 0) {
            setSelectedClassroomId(classrooms[0].id);
        }
    }, [classrooms]);

    useEffect(() => {
        if (selectedClassroomId) {
            fetchExams(selectedClassroomId);
        }
    }, [selectedClassroomId]);

    const fetchExams = async (classroomId) => {
        setLoading(true);
        try {
            const res = await api.get(`/exams/classroom/${classroomId}`);
            setExams(res.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load exams");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (examId) => {
        setIsStatusToggling(examId);
        try {
            await api.patch(`/exams/${examId}/status`);
            fetchExams(selectedClassroomId);
            toast.success("Exam status updated");
        } catch (err) {
            console.error(err);
            toast.error("Failed to toggle status");
        } finally {
            setIsStatusToggling(null);
        }
    };

    const handleDuplicateExam = async (examId) => {
        try {
            await api.post(`/exams/${examId}/duplicate`);
            fetchExams(selectedClassroomId);
            toast.success("Exam duplicated successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to duplicate exam");
        }
    };

    const handleUpdateExam = async (e) => {
        e.preventDefault();
        if (!editingExam) return;
        try {
            await api.put(`/exams/${editingExam.id}`, editingExam);
            setEditingExam(null);
            fetchExams(selectedClassroomId);
            toast.success("Exam details updated!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to update exam");
        }
    };

    const handleSaveSchedule = async (e) => {
        e.preventDefault();
        if (!schedulingExam) return;
        try {
            await api.put(`/exams/${schedulingExam.id}`, schedulingExam);
            setSchedulingExam(null);
            fetchExams(selectedClassroomId);
            toast.success("Exam schedule updated!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to save schedule");
        }
    };

    const handleDeleteExam = async (examId) => {
        try {
            await api.delete(`/exams/${examId}`);
            fetchExams(selectedClassroomId);
            toast.success("Exam deleted successfully");
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete exam");
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-gray-50 tracking-tight">Exam Administration</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Conduct, schedule, and view logs of generated classroom exams.</p>
                </div>
                
                {/* Classroom Selector & Create Button */}
                {classrooms.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select Class:</label>
                            <select
                                value={selectedClassroomId}
                                onChange={(e) => setSelectedClassroomId(e.target.value)}
                                className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                {classrooms.map(c => (
                                    <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                                ))}
                            </select>
                        </div>
                        <button
                            onClick={() => setShowCreateExamAiModal(true)}
                            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black text-white shadow-sm transition-all hover:scale-105 active:scale-95"
                            style={{ background: 'linear-gradient(135deg, var(--violet-primary), var(--violet-light))' }}
                        >
                            <Sparkles className="w-4 h-4" />
                            Create Exam with AI
                        </button>
                    </div>
                )}

            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border shadow-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Loading exams</p>
                </div>
            ) : classrooms.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Classrooms Available</p>
                </div>
            ) : exams.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Exams Created Yet</p>
                    <p className="text-xs text-gray-400 mt-1">Upload study materials inside the classrooms module to generate quiz materials.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {exams.map(exam => (
                        <div key={exam.id} className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-4">
                                <span className={`text-[8px] font-black px-2.5 py-1 rounded-xl uppercase tracking-widest border ${
                                    exam.status === 'PUBLISHED' 
                                    ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border-emerald-100' 
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 border-transparent'
                                }`}>
                                    {exam.status === 'PUBLISHED' ? 'Active' : 'Draft'}
                                </span>
                                <span className="text-[10px] text-gray-400 font-bold">{exam.totalQuestions} Questions</span>
                            </div>
                            
                            <h4 className="text-lg font-black text-gray-900 dark:text-gray-100 line-clamp-1">{exam.title}</h4>
                            
                            <div className="space-y-2 mt-4 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest pt-3 border-t border-gray-100/50 dark:border-gray-800">
                                <div className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>Due: {exam.dueDate ? new Date(exam.dueDate).toLocaleDateString() : 'N/A'}</span>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-gray-100/50 dark:border-gray-800">
                                <button 
                                    onClick={() => setViewingLeaderboard(exam)}
                                    className="bg-emerald-50 hover:bg-emerald-100/70 text-emerald-700 text-xs font-bold py-2.5 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5"
                                >
                                    <Trophy className="w-3.5 h-3.5" />
                                    Grades
                                </button>
                                
                                <button 
                                    onClick={() => handleToggleStatus(exam.id)}
                                    className={`text-xs font-bold py-2.5 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 ${
                                        exam.status === 'PUBLISHED' 
                                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-700' 
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    }`}
                                >
                                    {exam.status === 'PUBLISHED' ? 'Draft' : 'Activate'}
                                </button>
                            </div>
                            
                            <div className="flex justify-end gap-1.5 mt-3 pt-3 border-t border-gray-100/40 dark:border-gray-800/60">
                                <button onClick={() => setSchedulingExam(exam)} className="p-2 text-gray-300 hover:text-emerald-500" title="Schedule">
                                    <Calendar className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDuplicateExam(exam.id)} className="p-2 text-gray-300 hover:text-indigo-500" title="Duplicate">
                                    <Copy className="w-4 h-4" />
                                </button>
                                <button onClick={() => setEditingExam(exam)} className="p-2 text-gray-300 hover:text-emerald-600" title="Edit">
                                    <Edit className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteExam(exam.id)} className="p-2 text-gray-300 hover:text-red-500" title="Delete">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Single Exam Leaderboard Modal */}
            {viewingLeaderboard && (
                <Leaderboard
                    examId={viewingLeaderboard.id}
                    examTitle={viewingLeaderboard.title}
                    onClose={() => setViewingLeaderboard(null)}
                />
            )}

            {/* Exam Edit Dialog */}
            {editingExam && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full border shadow-2xl overflow-hidden">
                        <form onSubmit={handleUpdateExam} className="p-6 space-y-4">
                            <div className="flex justify-between items-center border-b pb-3">
                                <h4 className="text-lg font-black text-gray-900 dark:text-gray-50">Edit Exam Details</h4>
                                <button type="button" onClick={() => setEditingExam(null)} className="text-gray-400"><X className="w-5 h-5" /></button>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Title</label>
                                <input
                                    type="text"
                                    required
                                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-2 px-3 text-sm"
                                    value={editingExam.title}
                                    onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t">
                                <button type="button" onClick={() => setEditingExam(null)} className="px-4 py-2 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Exam Schedule Dialog */}
            {schedulingExam && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full border shadow-2xl overflow-hidden">
                        <form onSubmit={handleSaveSchedule} className="p-6 space-y-4">
                            <div className="flex justify-between items-center border-b pb-3">
                                <h4 className="text-lg font-black text-gray-900 dark:text-gray-50">Schedule Exam</h4>
                                <button type="button" onClick={() => setSchedulingExam(null)} className="text-gray-400"><X className="w-5 h-5" /></button>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Due Date</label>
                                <input
                                    type="datetime-local"
                                    required
                                    className="block w-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-850 rounded-xl py-2.5 px-3 text-sm text-gray-800 dark:text-gray-100"
                                    value={schedulingExam.dueDate || ''}
                                    onChange={(e) => setSchedulingExam({ ...schedulingExam, dueDate: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-3 border-t">
                                <button type="button" onClick={() => setSchedulingExam(null)} className="px-4 py-2 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold">Save Schedule</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Create AI Exam Modal */}
            {showCreateExamAiModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" onClick={() => setShowCreateExamAiModal(false)}></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-middle bg-white dark:bg-gray-900 rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-100 dark:border-gray-800">
                            <form onSubmit={handleGenerateExamAi}>
                                <div className="bg-white dark:bg-gray-900 px-6 pt-6 pb-4 sm:p-8">
                                    <div className="sm:flex sm:items-start">
                                        <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-2xl sm:mx-0 sm:h-10 sm:w-10 text-[var(--violet-primary)]" style={{ backgroundColor: 'var(--violet-soft)' }}>
                                            <Sparkles className="h-6 w-6" />
                                        </div>
                                        <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                                            <h3 className="text-xl font-black text-gray-900 dark:text-gray-100" id="modal-title">
                                                Create Exam with AI
                                            </h3>
                                            <p className="text-xs text-gray-400 mt-1 mb-6">Generate exam questions automatically using Gemini AI.</p>
                                            <div className="space-y-4">
                                                <div>
                                                    <label htmlFor="aiClassroomId" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Select Class</label>
                                                    <select
                                                        id="aiClassroomId"
                                                        required
                                                        value={aiExamClassroomId}
                                                        onChange={(e) => setAiExamClassroomId(e.target.value)}
                                                        className="block w-full border border-gray-250 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] sm:text-sm text-gray-900 dark:text-gray-100 font-bold"
                                                    >
                                                        {classrooms.map(c => (
                                                            <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label htmlFor="aiMaterial" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Select Study Material (Optional)</label>
                                                    <select
                                                        id="aiMaterial"
                                                        value={selectedMaterialFile}
                                                        onChange={(e) => setSelectedMaterialFile(e.target.value)}
                                                        className="block w-full border border-gray-250 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] sm:text-sm text-gray-900 dark:text-gray-100 font-bold"
                                                    >
                                                        <option value="">-- Generate from Topic/Exam Name (No Material) --</option>
                                                        {classroomMaterials.map(m => (
                                                            <option key={m.id} value={m.fileUrl}>{m.title || m.fileUrl}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label htmlFor="aiExamName" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Exam Name</label>
                                                    <input
                                                        type="text"
                                                        name="aiExamName"
                                                        id="aiExamName"
                                                        required
                                                        className="block w-full border border-gray-250 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={aiExamName}
                                                        onChange={(e) => setAiExamName(e.target.value)}
                                                        placeholder="e.g. Midterm Physics Exam"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="aiExamTopic" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Topic / Focus Area (Optional)</label>
                                                    <input
                                                        type="text"
                                                        name="aiExamTopic"
                                                        id="aiExamTopic"
                                                        className="block w-full border border-gray-250 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] sm:text-sm text-gray-900 dark:text-gray-100"
                                                        value={aiExamTopic}
                                                        onChange={(e) => setAiExamTopic(e.target.value)}
                                                        placeholder="e.g. Thermodynamics, Quantum Mechanics"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="aiExamLimit" className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Question Limit</label>
                                                    <select
                                                        id="aiExamLimit"
                                                        value={aiExamLimit}
                                                        onChange={(e) => setAiExamLimit(parseInt(e.target.value))}
                                                        className="block w-full border border-gray-250 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-[var(--violet-primary)] sm:text-sm text-gray-900 dark:text-gray-100 font-bold"
                                                    >
                                                        {[5, 10, 15, 20, 25, 30].map(num => (
                                                            <option key={num} value={num}>{num} Questions</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-850 px-6 py-4 sm:px-8 sm:flex sm:flex-row-reverse border-t border-gray-100 dark:border-gray-800/40">
                                    <button
                                        type="submit"
                                        disabled={generatingAi}
                                        className="w-full inline-flex justify-center items-center rounded-xl shadow-md px-6 py-2.5 text-sm font-bold text-white hover:brightness-110 focus:outline-none sm:ml-3 sm:w-auto transition-colors disabled:opacity-50 gap-1.5"
                                        style={{ backgroundColor: 'var(--violet-primary)' }}
                                    >
                                        {generatingAi ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="w-4 h-4" />
                                                Generate Exam
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateExamAiModal(false)}
                                        className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-250 dark:border-gray-700 shadow-sm px-6 py-2.5 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* AI Generated Questions Modal */}
            {showQuestions && (
                <QuestionDisplay
                    questions={questions}
                    classroomId={aiExamClassroomId || selectedClassroomId}
                    classrooms={classrooms}
                    fileName="AI Generated"
                    onClose={() => {
                        setShowQuestions(false);
                        fetchExams(selectedClassroomId);
                    }}
                />
            )}
        </div>
    );
};


const StudentsView = ({ classrooms }) => {
    const [selectedClassroomId, setSelectedClassroomId] = useState('');
    const [students, setStudents] = useState([]);
    const [classroom, setClassroom] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (classrooms && classrooms.length > 0) {
            setSelectedClassroomId(classrooms[0].id);
        }
    }, [classrooms]);

    useEffect(() => {
        if (selectedClassroomId) {
            fetchStudents(selectedClassroomId);
            const current = classrooms.find(c => String(c.id) === String(selectedClassroomId));
            setClassroom(current);
        }
    }, [selectedClassroomId]);

    const fetchStudents = async (classroomId) => {
        setLoading(true);
        try {
            const res = await api.get(`/staff/classrooms/${classroomId}/students`);
            setStudents(res.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load classroom students");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Classroom Students</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Monitor enrollment list, attendance and student performances.</p>
                </div>
                
                {/* Classroom Selector */}
                {classrooms.length > 0 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select Class:</label>
                        <select
                            value={selectedClassroomId}
                            onChange={(e) => setSelectedClassroomId(e.target.value)}
                            className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            {classrooms.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border shadow-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Loading Students</p>
                </div>
            ) : classrooms.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Classrooms Available</p>
                </div>
            ) : (
                <div className="space-y-6">
                    <h3 className="text-lg font-black text-gray-950 dark:text-gray-50">{classroom?.name} - Enrolled Students ({students.length})</h3>

                    <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl shadow-sm overflow-hidden">
                        {students.length === 0 ? (
                            <div className="p-16 text-center">
                                <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No students enrolled in this classroom</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm border-collapse">
                                    <thead>
                                        <tr className="bg-gray-50/60 dark:bg-gray-800/50 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                                            <th className="p-4 pl-6">Student Info</th>
                                            <th className="p-4 text-center">Joined Date</th>
                                            <th className="p-4 text-center">Exams Attempted</th>
                                            <th className="p-4 text-center">Average Score</th>
                                            <th className="p-4 text-center">Attendance</th>
                                            <th className="p-4 text-center pr-6">Performance</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
                                        {students.map((student, idx) => {
                                            let performanceClass = "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
                                            if (student.performanceLevel === "Excellent") {
                                                performanceClass = "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border border-emerald-100 dark:border-emerald-900/30";
                                            } else if (student.performanceLevel === "Good") {
                                                performanceClass = "bg-blue-50 dark:bg-blue-950/20 text-blue-600 border border-blue-100 dark:border-blue-900/30";
                                            } else if (student.performanceLevel === "Average") {
                                                performanceClass = "bg-amber-50 dark:bg-amber-950/20 text-amber-600 border border-amber-100 dark:border-amber-900/30";
                                            } else if (student.performanceLevel === "Needs Improvement") {
                                                performanceClass = "bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-100 dark:border-red-900/30";
                                            }

                                            return (
                                                <tr key={idx} className="hover:bg-gray-50/40 dark:hover:bg-gray-800/20">
                                                    <td className="p-4 pl-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-655 dark:text-indigo-400 font-bold border border-indigo-100/45 text-sm">
                                                                {student.profilePicture ? (
                                                                    <img src={student.profilePicture} alt={student.name} className="w-full h-full rounded-full object-cover" />
                                                                ) : (
                                                                    (student.name || 'S').charAt(0).toUpperCase()
                                                                )}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-gray-900 dark:text-gray-100">{student.name}</p>
                                                                <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">{student.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 text-center text-gray-500 dark:text-gray-400 font-semibold">
                                                        {student.joinDate ? new Date(student.joinDate).toLocaleDateString() : 'N/A'}
                                                    </td>
                                                    <td className="p-4 text-center text-gray-600 dark:text-gray-400 font-bold">
                                                        {student.examsAttempted} Attempts
                                                    </td>
                                                    <td className="p-4 text-center text-emerald-600 dark:text-emerald-400 font-black">
                                                        {student.averageScore}%
                                                    </td>
                                                    <td className="p-4 text-center text-indigo-600 dark:text-indigo-400 font-black">
                                                        {student.attendancePercentage}%
                                                    </td>
                                                    <td className="p-4 text-center pr-6">
                                                        <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg border ${performanceClass}`}>
                                                            {student.performanceLevel}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const LeaderboardsView = ({ classrooms, staffProfile }) => {
    const [selectedClassroomId, setSelectedClassroomId] = useState('');
    const [leaderboard, setLeaderboard] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [classroom, setClassroom] = useState(null);
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeView, setActiveView] = useState('exams'); // 'exams' | 'overall'
    const [viewingLeaderboard, setViewingLeaderboard] = useState(null);

    useEffect(() => {
        if (classrooms && classrooms.length > 0) {
            setSelectedClassroomId(classrooms[0].id);
        }
    }, [classrooms]);

    useEffect(() => {
        if (selectedClassroomId) {
            fetchLeaderboard(selectedClassroomId);
            fetchExams(selectedClassroomId);
            const current = classrooms.find(c => String(c.id) === String(selectedClassroomId));
            setClassroom(current);
        }
    }, [selectedClassroomId]);

    const fetchExams = async (classroomId) => {
        try {
            const res = await api.get(`/exams/classroom/${classroomId}`);
            setExams(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchLeaderboard = async (classroomId) => {
        setLoading(true);
        try {
            const res = await api.get(`/staff/classrooms/${classroomId}/leaderboard`);
            setLeaderboard(res.data);
            const statsRes = await api.get(`/staff/classrooms/${classroomId}/statistics`);
            setStatistics(statsRes.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load leaderboard data");
        } finally {
            setLoading(true);
            setTimeout(() => setLoading(false), 200);
        }
    };

    const generatePDF = () => {
        if (!classroom || leaderboard.length === 0) return;
        
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
        
        const primaryColor = [16, 185, 129]; 
        const secondaryColor = [31, 41, 55]; 
        
        // Header
        doc.setFillColor(...secondaryColor);
        doc.rect(0, 0, pageWidth, 48, 'F');
        
        // AI CLASSROOM branding
        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("AI CLASSROOM", 15, 16);
        
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("CLASSROOM PERFORMANCE REPORT", 15, 33);
        
        // Accent line
        doc.setFillColor(...primaryColor);
        doc.rect(0, 48, pageWidth, 2, 'F');
        
        // Metadata details
        doc.setTextColor(...secondaryColor);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        const yMetaStart = 58;
        doc.text(`Classroom Name: ${classroom.name}`, 15, yMetaStart);
        doc.text(`Subject: ${classroom.subject}`, 15, yMetaStart + 6);
        doc.text(`Class Code: ${classroom.classroomCode}`, 15, yMetaStart + 12);
        
        doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, pageWidth - 85, yMetaStart);
        doc.text(`Staff Name: ${staffProfile?.name || staffProfile?.email || 'Educator'}`, pageWidth - 85, yMetaStart + 6);
        
        // Statistics bar
        doc.setFillColor(243, 244, 246);
        doc.rect(15, 75, pageWidth - 30, 20, 'F');
        
        doc.setTextColor(55, 65, 81);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("STUDENT COUNT", 22, 83);
        doc.text("EXAM COUNT", 72, 83);
        doc.text("CLASS AVERAGE", 122, 83);
        doc.text("COMPLETION RATE", 172, 83);
        
        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.text(String(statistics.studentCount || 0), 22, 91);
        doc.text(String(statistics.examCount || 0), 72, 91);
        doc.text(`${statistics.averageScore || 0}%`, 122, 91);
        doc.text(`${statistics.completionRate || 0}%`, 172, 91);
        
        // Leaderboard Table
        const headers = [['Rank', 'Student Name', 'Average Score', 'Attempts', 'Attendance']];
        const rows = leaderboard.map(row => [
            row.rank,
            row.studentName || row.email,
            `${row.averageScore}%`,
            row.examsAttempted,
            `${row.attendancePercentage}%`
        ]);
        
        autoTable(doc, {
            head: headers,
            body: rows,
            startY: 105,
            theme: 'striped',
            headStyles: {
                fillColor: primaryColor,
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251]
            },
            styles: {
                font: "helvetica",
                fontSize: 9,
                cellPadding: 4
            },
            didDrawPage: (data) => {
                doc.setFontSize(8);
                doc.setTextColor(156, 163, 175);
                doc.setFont("helvetica", "italic");
                doc.text("AI Classroom — Exam & Learning Management System", 15, doc.internal.pageSize.height - 10);
                
                const pageStr = `Page ${doc.internal.getCurrentPageInfo().pageNumber}`;
                doc.text(pageStr, pageWidth - 25, doc.internal.pageSize.height - 10);
            }
        });
        
        doc.save(`leaderboard_${classroom.name.toLowerCase().replace(/\s+/g, '_')}.pdf`);
        toast.success("Leaderboard PDF downloaded!");
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-gray-50 tracking-tight">Classroom Rankings</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Review student performance ranks and download detailed reports per exam.</p>
                </div>
                
                {/* Classroom Selector */}
                {classrooms.length > 0 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select Class:</label>
                        <select
                            value={selectedClassroomId}
                            onChange={(e) => setSelectedClassroomId(e.target.value)}
                            className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            {classrooms.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* View Switcher: Per-Exam vs Overall */}
            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl max-w-xs">
                {[
                    { key: 'exams', label: 'Per-Exam Leaderboards' },
                    { key: 'overall', label: 'Overall Rankings' },
                ].map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveView(tab.key)}
                        className={`flex-1 text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-transparent ${
                            activeView === tab.key 
                            ? 'bg-white dark:bg-gray-900 shadow-sm text-gray-900 dark:text-gray-50 border-gray-200 dark:border-gray-700' 
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border shadow-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Loading Leaderboard</p>
                </div>
            ) : classrooms.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Classrooms Available</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Per-Exam Leaderboard Cards */}
                    {activeView === 'exams' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-black text-gray-950 dark:text-gray-50">
                                    {classroom?.name} — Exam Leaderboards
                                </h3>
                                <span className="text-xs text-gray-400 font-bold">{exams.length} Exams</span>
                            </div>

                            {exams.length === 0 ? (
                                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                                    <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No exams in this classroom</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {exams.map((exam, idx) => (
                                        <div key={exam.id} className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group">
                                            <div className="flex items-center justify-between mb-4">
                                                <span className={`text-[8px] font-black px-2.5 py-1 rounded-xl uppercase tracking-widest border ${
                                                    exam.status === 'PUBLISHED' 
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border-emerald-100' 
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 border-transparent'
                                                }`}>
                                                    {exam.status === 'PUBLISHED' ? 'Active' : 'Draft'}
                                                </span>
                                                <span className="text-[10px] text-gray-400 font-bold">{exam.totalQuestions} Questions</span>
                                            </div>

                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
                                                    <Trophy className="w-6 h-6" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h4 className="text-lg font-black text-gray-900 dark:text-gray-100 truncate group-hover:text-emerald-600 transition-colors">{exam.title}</h4>
                                                    <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest mt-0.5">
                                                        {exam.timeLimit ? `${exam.timeLimit} min` : 'No time limit'}
                                                    </p>
                                                </div>
                                            </div>

                                            {exam.dueDate && (
                                                <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-4">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    <span>Due: {new Date(exam.dueDate).toLocaleDateString()}</span>
                                                </div>
                                            )}

                                            <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800">
                                                <button
                                                    onClick={() => setViewingLeaderboard(exam)}
                                                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                                                >
                                                    <Trophy className="w-4 h-4" />
                                                    View Leaderboard & Download Report
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Overall Classroom Leaderboard */}
                    {activeView === 'overall' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-black text-gray-950 dark:text-gray-50">{classroom?.name} — Overall Leaderboard</h3>
                                {leaderboard.length > 0 && (
                                    <button
                                        onClick={generatePDF}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-md flex items-center gap-2"
                                    >
                                        <Download className="w-4 h-4" />
                                        Download Leaderboard PDF
                                    </button>
                                )}
                            </div>

                            <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl shadow-sm overflow-hidden">
                                {leaderboard.length === 0 ? (
                                    <div className="p-16 text-center">
                                        <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No scores available</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm border-collapse">
                                            <thead>
                                                <tr className="bg-gray-50/60 dark:bg-gray-800/50 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                                                    <th className="p-4 pl-6 text-center w-16">Rank</th>
                                                    <th className="p-4">Student Name</th>
                                                    <th className="p-4 text-center">Average Score</th>
                                                    <th className="p-4 text-center">Exams Attempted</th>
                                                    <th className="p-4 text-center pr-6">Attendance</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
                                                {leaderboard.map((student, idx) => {
                                                    const isTop3 = student.rank <= 3;
                                                    const medalColors = ['text-yellow-500', 'text-gray-400', 'text-amber-600'];
                                                    return (
                                                        <tr key={idx} className="hover:bg-gray-50/40 dark:hover:bg-gray-800/20">
                                                            <td className="p-4 pl-6 text-center font-black">
                                                                {isTop3 ? (
                                                                    <div className="flex items-center justify-center">
                                                                        <Trophy className={`w-5 h-5 ${medalColors[student.rank - 1]}`} />
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-gray-400 font-bold">{student.rank}</span>
                                                                )}
                                                            </td>
                                                            <td className="p-4 font-bold text-gray-700 dark:text-gray-200">
                                                                <div className="flex items-center gap-2">
                                                                    <span>{student.studentName}</span>
                                                                    {student.rank === 1 && <span className="bg-yellow-50 dark:bg-yellow-950/20 text-yellow-600 border border-yellow-100 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg">Top Performer</span>}
                                                                </div>
                                                            </td>
                                                            <td className="p-4 text-center text-emerald-600 dark:text-emerald-400 font-black">{student.averageScore}%</td>
                                                            <td className="p-4 text-center text-gray-500 dark:text-gray-400 font-bold">{student.examsAttempted} Attempts</td>
                                                            <td className="p-4 text-center pr-6 text-indigo-600 dark:text-indigo-400 font-black">{student.attendancePercentage}%</td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Single Exam Leaderboard Modal */}
            {viewingLeaderboard && (
                <Leaderboard
                    examId={viewingLeaderboard.id}
                    examTitle={viewingLeaderboard.title}
                    onClose={() => setViewingLeaderboard(null)}
                />
            )}
        </div>
    );
};

const ReportsView = ({ classrooms, staffProfile }) => {
    const [selectedClassroomId, setSelectedClassroomId] = useState('');
    const [statistics, setStatistics] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [classroom, setClassroom] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (classrooms && classrooms.length > 0) {
            setSelectedClassroomId(classrooms[0].id);
        }
    }, [classrooms]);

    useEffect(() => {
        if (selectedClassroomId) {
            fetchStats(selectedClassroomId);
            const current = classrooms.find(c => String(c.id) === String(selectedClassroomId));
            setClassroom(current);
        }
    }, [selectedClassroomId]);

    const fetchStats = async (classroomId) => {
        setLoading(true);
        try {
            const statsRes = await api.get(`/staff/classrooms/${classroomId}/statistics`);
            setStatistics(statsRes.data);
            const leaderRes = await api.get(`/staff/classrooms/${classroomId}/leaderboard`);
            setLeaderboard(leaderRes.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load statistics data");
        } finally {
            setLoading(false);
        }
    };

    const generatePDF = () => {
        if (!classroom || !statistics || leaderboard.length === 0) return;
        
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
        
        const primaryColor = [16, 185, 129]; 
        const secondaryColor = [31, 41, 55]; 
        
        // Header
        doc.setFillColor(...secondaryColor);
        doc.rect(0, 0, pageWidth, 48, 'F');
        
        // AI CLASSROOM branding
        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("AI CLASSROOM", 15, 16);
        
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("CLASSROOM PERFORMANCE REPORT", 15, 33);
        
        // Accent line
        doc.setFillColor(...primaryColor);
        doc.rect(0, 48, pageWidth, 2, 'F');
        
        // Metadata details
        doc.setTextColor(...secondaryColor);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        const yMetaStart = 58;
        doc.text(`Classroom Name: ${classroom.name}`, 15, yMetaStart);
        doc.text(`Subject: ${classroom.subject}`, 15, yMetaStart + 6);
        doc.text(`Class Code: ${classroom.classroomCode}`, 15, yMetaStart + 12);
        
        doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, pageWidth - 85, yMetaStart);
        doc.text(`Staff Name: ${staffProfile?.name || staffProfile?.email || 'Educator'}`, pageWidth - 85, yMetaStart + 6);
        
        // Statistics bar
        doc.setFillColor(243, 244, 246);
        doc.rect(15, 75, pageWidth - 30, 20, 'F');
        
        doc.setTextColor(55, 65, 81);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("STUDENT COUNT", 22, 83);
        doc.text("EXAM COUNT", 72, 83);
        doc.text("CLASS AVERAGE", 122, 83);
        doc.text("COMPLETION RATE", 172, 83);
        
        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.text(String(statistics.studentCount || 0), 22, 91);
        doc.text(String(statistics.examCount || 0), 72, 91);
        doc.text(`${statistics.averageScore || 0}%`, 122, 91);
        doc.text(`${statistics.completionRate || 0}%`, 172, 91);
        
        // Leaderboard Table
        const headers = [['Rank', 'Student Name', 'Average Score', 'Attempts', 'Attendance']];
        const rows = leaderboard.map(row => [
            row.rank,
            row.studentName || row.email,
            `${row.averageScore}%`,
            row.examsAttempted,
            `${row.attendancePercentage}%`
        ]);
        
        autoTable(doc, {
            head: headers,
            body: rows,
            startY: 105,
            theme: 'striped',
            headStyles: {
                fillColor: primaryColor,
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251]
            },
            styles: {
                font: "helvetica",
                fontSize: 9,
                cellPadding: 4
            },
            didDrawPage: (data) => {
                doc.setFontSize(8);
                doc.setTextColor(156, 163, 175);
                doc.setFont("helvetica", "italic");
                doc.text("AI Classroom — Exam & Learning Management System", 15, doc.internal.pageSize.height - 10);
                
                const pageStr = `Page ${doc.internal.getCurrentPageInfo().pageNumber}`;
                doc.text(pageStr, pageWidth - 25, doc.internal.pageSize.height - 10);
            }
        });
        
        doc.save(`leaderboard_${classroom.name.toLowerCase().replace(/\s+/g, '_')}.pdf`);
        toast.success("Leaderboard PDF downloaded!");
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-gray-50 tracking-tight">Progress Reports</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Export, generate, and view logs of student classroom performance.</p>
                </div>
                
                {/* Classroom Selector */}
                {classrooms.length > 0 && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select Class:</label>
                        <select
                            value={selectedClassroomId}
                            onChange={(e) => setSelectedClassroomId(e.target.value)}
                            className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            {classrooms.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.subject})</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center bg-white dark:bg-gray-900 rounded-3xl border shadow-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest animate-pulse">Loading Statistics</p>
                </div>
            ) : classrooms.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <BarChart3 className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Classrooms Available</p>
                </div>
            ) : !statistics ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <BarChart3 className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Report Stats Available</p>
                </div>
            ) : (
                <div className="space-y-6 max-w-3xl">
                    <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-8 shadow-sm space-y-6">
                        <div className="flex justify-between items-start border-b pb-4">
                            <div>
                                <h3 className="text-xl font-black text-gray-950 dark:text-gray-50">{classroom?.name} Performance Summary</h3>
                                <p className="text-xs text-gray-400 mt-0.5">{classroom?.subject}</p>
                            </div>
                            <button
                                onClick={generatePDF}
                                disabled={leaderboard.length === 0}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 disabled:opacity-50"
                            >
                                <Download className="w-4 h-4" />
                                Export PDF Report
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-2xl border">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Students Enrolled</p>
                                <p className="text-2xl font-black text-gray-900 dark:text-gray-105 mt-1">{statistics.studentCount || 0}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-2xl border">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Exams Administered</p>
                                <p className="text-2xl font-black text-gray-900 dark:text-gray-105 mt-1">{statistics.examCount || 0}</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-2xl border">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Classroom Average Score</p>
                                <p className="text-2xl font-black text-emerald-600 mt-1">{statistics.averageScore || 0}%</p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-2xl border">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Exam Submission Rate</p>
                                <p className="text-2xl font-black text-indigo-650 mt-1">{statistics.completionRate || 0}%</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const SettingsView = ({ staffProfile, fetchProfile }) => {
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'account' | 'preferences' | 'help'
    
    const [profile, setProfile] = useState({
        name: '',
        batch: '',
        profilePicture: '',
        email: ''
    });
    const [savingProfile, setSavingProfile] = useState(false);
    
    const [passwords, setPasswords] = useState({
        newPassword: '',
        confirmPassword: ''
    });
    const [savingPassword, setSavingPassword] = useState(false);
    
    const [newEmail, setNewEmail] = useState('');
    const [savingEmail, setSavingEmail] = useState(false);
    
    const [deleting, setDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    
    const [prefs, setPrefs] = useState({
        theme: 'classic-light',
        emailAlerts: true,
        weeklyDigest: false,
        soundEffects: true
    });

    const [message, setMessage] = useState({ type: '', text: '' });
    const [faqSearch, setFaqSearch] = useState('');
    const [activeFaq, setActiveFaq] = useState(null);
    const [supportTicket, setSupportTicket] = useState({ subject: '', message: '' });
    const [submittingTicket, setSubmittingTicket] = useState(false);

    const avatarPresets = [
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Jack',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Buster',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Mimi'
    ];

    const themesList = [
        { id: 'classic-light', name: 'Classic Light', isDark: false, accentColor: '#7c3aed', bgColor: '#f0ecff' },
        { id: 'emerald-mint', name: 'Emerald Mint', isDark: false, accentColor: '#059669', bgColor: '#f4faf6' },
        { id: 'ocean-breeze', name: 'Ocean Breeze', isDark: false, accentColor: '#2563eb', bgColor: '#f0f7ff' },
        { id: 'triber-light', name: 'Triber Grayscale (Light)', isDark: false, accentColor: '#0f0f10', bgColor: '#f5f5f7' },
        { id: 'classic-dark', name: 'Classic Dark', isDark: true, accentColor: '#7c3aed', bgColor: '#18141f' },
        { id: 'cyber-midnight', name: 'Cyber Midnight', isDark: true, accentColor: '#8b5cf6', bgColor: '#06050d' },
        { id: 'charcoal-violet', name: 'Charcoal Violet', isDark: true, accentColor: '#a855f7', bgColor: '#0e0e0e' },
        { id: 'triber-dark', name: 'Triber Grayscale (Dark)', isDark: true, accentColor: '#ffffff', bgColor: '#0e0e0f' }
    ];

    const faqs = [
        {
            q: "How do I create a classroom?",
            a: "Click on 'Classrooms' in the left sidebar, click the '+ Classroom' button, fill in the classroom name and subject, and hit create. A unique classroom code will be automatically generated for your students."
        },
        {
            q: "How do I manage and grade exams?",
            a: "Navigate to 'Exams' in your sidebar or within a specific classroom's detail view to schedule, customize questions, toggle active/draft status, and view students' grading reports."
        },
        {
            q: "How do I link shared notes to a classroom?",
            a: "Open your classroom details page, click the 'Materials' folder tab, and upload a new PDF note to sync it to that classroom's library so students can access it."
        },
        {
            q: "How do I export the leaderboard results?",
            a: "Under the classroom's 'Leaderboard' tab, click the 'Download Leaderboard PDF' button to generate a beautifully formatted PDF grade report."
        }
    ];

    useEffect(() => {
        if (staffProfile) {
            setProfile({
                name: staffProfile.name || '',
                batch: staffProfile.batch || '',
                profilePicture: staffProfile.profilePicture || avatarPresets[0],
                email: staffProfile.email || ''
            });
        }
    }, [staffProfile]);

    useEffect(() => {
        const savedTheme = localStorage.getItem('app-theme') || 'classic-light';
        const savedEmailAlerts = localStorage.getItem('pref_email_alerts') !== 'false';
        const savedDigest = localStorage.getItem('pref_weekly_digest') === 'true';
        const savedSounds = localStorage.getItem('pref_sounds') !== 'false';
        
        setPrefs({
            theme: savedTheme,
            emailAlerts: savedEmailAlerts,
            weeklyDigest: savedDigest,
            soundEffects: savedSounds
        });
    }, []);

    const logout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            await api.post('/staff/complete-profile', {
                name: profile.name,
                batch: profile.batch,
                profilePicture: profile.profilePicture
            });
            toast.success("Profile updated successfully!");
            if (fetchProfile) fetchProfile();
        } catch (err) {
            console.error(err);
            toast.error("Failed to update profile information");
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwords.newPassword !== passwords.confirmPassword) {
            toast.error('Passwords do not match!');
            return;
        }
        setSavingPassword(true);
        try {
            await api.post('/staff/change-password', { newPassword: passwords.newPassword });
            toast.success("Password successfully updated!");
            setPasswords({ newPassword: '', confirmPassword: '' });
        } catch (err) {
            toast.error('Failed to update password.');
        } finally {
            setSavingPassword(false);
        }
    };

    const handleEmailChange = async (e) => {
        e.preventDefault();
        setSavingEmail(true);
        try {
            await api.post('/staff/change-email', { newEmail });
            toast.success("Email successfully updated! Logging out...");
            setNewEmail('');
            setTimeout(() => logout(), 2000);
        } catch (err) {
            toast.error('Error updating email');
        } finally {
            setSavingEmail(false);
        }
    };

    const handleDeleteAccount = async () => {
        setDeleting(true);
        try {
            await api.delete('/staff/delete-account');
            logout();
        } catch (err) {
            toast.error("Failed to delete account.");
            setDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    const applyTheme = (themeId) => {
        const theme = themesList.find(t => t.id === themeId) || themesList[0];
        setPrefs(prev => ({ ...prev, theme: themeId }));
        localStorage.setItem('app-theme', themeId);

        const classesToRemove = themesList.map(t => `theme-${t.id}`).filter(c => c !== 'theme-classic-light' && c !== 'theme-classic-dark');
        classesToRemove.forEach(c => document.documentElement.classList.remove(c));

        if (theme.isDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            document.documentElement.setAttribute('data-theme', 'light');
        }

        if (themeId !== 'classic-light' && themeId !== 'classic-dark') {
            document.documentElement.classList.add(`theme-${themeId}`);
            document.documentElement.setAttribute('data-theme', `theme-${themeId}`);
        }

        toast.success(`${theme.name} applied successfully!`);
        window.dispatchEvent(new CustomEvent('appThemeChanged', { detail: themeId }));
    };

    const togglePrefSetting = (key) => {
        const newVal = !prefs[key];
        setPrefs(prev => ({ ...prev, [key]: newVal }));
        const lsKey = key === 'emailAlerts' ? 'pref_email_alerts' :
                      key === 'weeklyDigest' ? 'pref_weekly_digest' : 'pref_sounds';
        localStorage.setItem(lsKey, String(newVal));
        toast.success("Preferences updated!");
    };

    const handleSupportSubmit = (e) => {
        e.preventDefault();
        setSubmittingTicket(true);
        setTimeout(() => {
            setSubmittingTicket(false);
            setSupportTicket({ subject: '', message: '' });
            toast.success("Support ticket submitted! Our team will contact you shortly.");
        }, 1500);
    };

    const filteredFaqs = faqs.filter(faq => 
        faq.q.toLowerCase().includes(faqSearch.toLowerCase()) || 
        faq.a.toLowerCase().includes(faqSearch.toLowerCase())
    );

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div>
                <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight uppercase">Account Control Panel</h1>
                <p className="text-gray-500 dark:text-gray-400 font-semibold mt-1">Manage passwords, teaching profile, and app settings.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div className="md:col-span-1 space-y-2">
                    {[
                        { id: 'profile', label: 'Educator Profile', icon: User },
                        { id: 'preferences', label: 'Preferences', icon: Sliders },
                        { id: 'help', label: 'Help Center', icon: HelpCircle },
                        { id: 'account', label: 'Account', icon: Shield, danger: true }
                    ].map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all border ${
                                    isActive
                                    ? tab.danger
                                        ? 'bg-red-500 text-white border-red-500 shadow-md shadow-red-500/10'
                                        : 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/10'
                                    : 'bg-white dark:bg-gray-900 border-gray-150 dark:border-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-850'
                                }`}
                            >
                                <Icon className="w-4 h-4 shrink-0" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="md:col-span-3">
                    <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-8 shadow-sm space-y-6">
                        
                        {activeTab === 'profile' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">Profile Details</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Configure your personal information.</p>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    <form onSubmit={handleProfileUpdate} className="lg:col-span-2 space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Full Name</label>
                                            <input
                                                type="text"
                                                required
                                                value={profile.name}
                                                onChange={e => setProfile({...profile, name: e.target.value})}
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
                                                placeholder="Enter full name"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Department / Subject Taught</label>
                                            <input
                                                type="text"
                                                required
                                                value={profile.batch}
                                                onChange={e => setProfile({...profile, batch: e.target.value})}
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
                                                placeholder="e.g. Mathematics"
                                            />
                                        </div>

                                        <div className="pt-2">
                                            <button
                                                type="submit"
                                                disabled={savingProfile}
                                                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-md transition-colors disabled:opacity-50"
                                            >
                                                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                                            </button>
                                        </div>
                                    </form>

                                    <div className="lg:col-span-1 flex flex-col items-center justify-center p-6 bg-gray-50/20 dark:bg-gray-800/40 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 text-center">
                                        <div className="relative mb-4">
                                            <div className="absolute inset-0 bg-emerald-500 rounded-full blur-md opacity-25 animate-pulse"></div>
                                            <div className="relative w-24 h-24 rounded-full border-4 border-white dark:border-gray-900 shadow-lg bg-gradient-to-tr from-emerald-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center">
                                                <User className="w-10 h-10 text-emerald-600 dark:text-emerald-450" />
                                            </div>
                                        </div>
                                        <h4 className="text-sm font-black text-gray-900 dark:text-gray-100 leading-tight">{profile.name || 'Educator'}</h4>
                                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-450 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-0.5 rounded-full border border-emerald-100/30 mt-2">
                                            Instructor
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'preferences' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">System Preferences</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Configure layout color themes, notification alerts, and system sound triggers.</p>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Select Theme (2 Light, 2 Dark presets)</h4>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                        {themesList.map(theme => {
                                            const isSelected = prefs.theme === theme.id;
                                            return (
                                                <button
                                                    key={theme.id}
                                                    type="button"
                                                    onClick={() => applyTheme(theme.id)}
                                                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between h-28 transition-all ${
                                                        isSelected 
                                                        ? 'border-emerald-600 bg-emerald-50/10 dark:bg-emerald-950/10 shadow-sm scale-102 ring-2 ring-emerald-500/20' 
                                                        : 'border-gray-150 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-800/40 hover:bg-gray-50/60 dark:hover:bg-gray-800'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between w-full">
                                                        <span className="text-xs font-black text-gray-800 dark:text-gray-200">{theme.name}</span>
                                                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${theme.isDark ? 'bg-gray-800 text-gray-305' : 'bg-white text-gray-600'}`}>
                                                            {theme.isDark ? 'Dark' : 'Light'}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-4">
                                                        <div className="w-5 h-5 rounded-full border border-white dark:border-gray-900" style={{ backgroundColor: theme.bgColor }}></div>
                                                        <div className="w-5 h-5 rounded-full border border-white dark:border-gray-900" style={{ backgroundColor: theme.accentColor }}></div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <hr className="border-gray-150 dark:border-gray-800" />

                                <div className="space-y-4">
                                    <h4 className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Notification & System Preferences</h4>
                                    
                                    <div className="flex items-center justify-between p-4 bg-gray-50/10 dark:bg-gray-800/30 rounded-2xl border border-gray-150 dark:border-gray-800">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/20 text-blue-500 rounded-xl">
                                                <Bell className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-gray-900 dark:text-white">Email Notifications</h4>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Receive alerts when students join your classrooms or submit exams</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => togglePrefSetting('emailAlerts')}
                                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                prefs.emailAlerts ? 'bg-emerald-600' : 'bg-gray-200 dark:bg-gray-800'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                    prefs.emailAlerts ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-gray-50/10 dark:bg-gray-800/30 rounded-2xl border border-gray-150 dark:border-gray-800">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-550 rounded-xl">
                                                <Sliders className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-gray-900 dark:text-white">Weekly Summary Digest</h4>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Subscribe to a weekly summary report of classroom performance rankings</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => togglePrefSetting('weeklyDigest')}
                                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                prefs.weeklyDigest ? 'bg-emerald-600' : 'bg-gray-200 dark:bg-gray-800'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                    prefs.weeklyDigest ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-gray-50/10 dark:bg-gray-800/30 rounded-2xl border border-gray-150 dark:border-gray-800">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-green-50 dark:bg-green-950/20 text-green-600 rounded-xl">
                                                <Volume2 className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-gray-900 dark:text-white">Audio Sound Cues</h4>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Play audio alerts when grading processes complete</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => togglePrefSetting('soundEffects')}
                                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                prefs.soundEffects ? 'bg-emerald-600' : 'bg-gray-200 dark:bg-gray-800'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                    prefs.soundEffects ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'help' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">Help Center & Support</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Search documentation, FAQs, and submit ticket requests to support staff.</p>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    {/* Left Column: FAQ Accordion */}
                                    <div className="lg:col-span-2 space-y-4">
                                        {/* Search Box */}
                                        <div className="relative">
                                            <Search className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                                            <input
                                                type="text"
                                                value={faqSearch}
                                                onChange={e => setFaqSearch(e.target.value)}
                                                className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-semibold text-gray-755 dark:text-gray-200"
                                                placeholder="Search frequently asked questions..."
                                            />
                                        </div>

                                        {/* FAQs list */}
                                        <div className="space-y-2.5">
                                            {filteredFaqs.length === 0 ? (
                                                <div className="py-8 text-center text-gray-400 font-bold text-xs uppercase tracking-widest">
                                                    No results match your search
                                                </div>
                                            ) : (
                                                filteredFaqs.map((faq, idx) => {
                                                    const isOpen = activeFaq === idx;
                                                    return (
                                                        <div key={idx} className="border border-gray-150 dark:border-gray-800 rounded-2xl overflow-hidden transition-all bg-gray-50/10 dark:bg-gray-800/20">
                                                            <button
                                                                onClick={() => setActiveFaq(isOpen ? null : idx)}
                                                                className="w-full flex items-center justify-between p-4 text-left font-black text-xs text-gray-800 dark:text-gray-200 hover:bg-gray-100/50 dark:hover:bg-gray-800/30"
                                                            >
                                                                <span>{faq.q}</span>
                                                                {isOpen ? <ChevronUp className="w-4 h-4 text-emerald-600" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                                                            </button>
                                                            {isOpen && (
                                                                <div className="p-4 border-t border-gray-100 dark:border-gray-800 text-[11px] font-semibold text-gray-600 dark:text-gray-300 leading-relaxed bg-white dark:bg-gray-900/60 select-text">
                                                                    {faq.a}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>

                                    {/* Right Column: Contact Support Form */}
                                    <div className="lg:col-span-1">
                                        <div className="bg-gray-50/20 dark:bg-gray-800/40 p-5 rounded-3xl border border-gray-150 dark:border-gray-800">
                                            <h4 className="text-xs font-black text-gray-900 dark:text-gray-100 mb-1">Submit Help Ticket</h4>
                                            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mb-4 leading-normal">Need extra assistance? Create a ticket and we will reach out shortly.</p>
                                            
                                            <form onSubmit={handleSupportSubmit} className="space-y-3">
                                                <div>
                                                    <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">Subject</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        value={supportTicket.subject}
                                                        onChange={e => setSupportTicket({...supportTicket, subject: e.target.value})}
                                                        className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-semibold text-gray-755 dark:text-gray-200"
                                                        placeholder="Summarize request"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">Detailed Message</label>
                                                    <textarea
                                                        required
                                                        rows={4}
                                                        value={supportTicket.message}
                                                        onChange={e => setSupportTicket({...supportTicket, message: e.target.value})}
                                                        className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-semibold text-gray-755 dark:text-gray-200 leading-normal"
                                                        placeholder="Details of the issue..."
                                                    />
                                                </div>
                                                <button
                                                    type="submit"
                                                    disabled={submittingTicket || !supportTicket.subject || !supportTicket.message}
                                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors disabled:opacity-50"
                                                >
                                                    {submittingTicket ? 'Submitting...' : 'Submit Support Ticket'}
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'account' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-gray-50">Account & Authentication</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Manage passwords, credential mappings, and deletion settings.</p>
                                </div>

                                <div className="divide-y divide-gray-150 dark:divide-gray-800 space-y-6">
                                    {/* Email Update */}
                                    <div className="pb-6">
                                        <h4 className="text-xs font-black text-gray-900 dark:text-gray-50 mb-3 flex items-center gap-2 uppercase tracking-wide">
                                            <Mail className="w-4 h-4 text-emerald-600" /> Update Email Address
                                        </h4>
                                        <form onSubmit={handleEmailChange} className="space-y-4 max-w-md">
                                            <div>
                                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">New Email Address</label>
                                                <input
                                                    type="email"
                                                    required
                                                    value={newEmail}
                                                    onChange={e => setNewEmail(e.target.value)}
                                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
                                                    placeholder="Enter new email address"
                                                />
                                                <span className="text-[9px] text-gray-400 dark:text-gray-500 mt-1.5 block leading-normal font-semibold">Note: Updating your email invalidates your active session and will log you out automatically.</span>
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={savingEmail || !newEmail}
                                                className="px-6 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-455 border border-emerald-100/30 rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
                                            >
                                                {savingEmail ? 'Updating...' : 'Update Email Address'}
                                            </button>
                                        </form>
                                    </div>

                                    {/* Password Update */}
                                    <div className="pt-6 pb-6">
                                        <h4 className="text-xs font-black text-gray-900 dark:text-gray-50 mb-3 flex items-center gap-2 uppercase tracking-wide">
                                            <Key className="w-4 h-4 text-emerald-600" /> Update Security Password
                                        </h4>
                                        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1.5">New Password</label>
                                                    <input
                                                        type="password"
                                                        required
                                                        value={passwords.newPassword}
                                                        onChange={e => setPasswords({...passwords, newPassword: e.target.value})}
                                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-855 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-755 dark:text-gray-200"
                                                        placeholder="Min 6 characters"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1.5">Confirm Password</label>
                                                    <input
                                                        type="password"
                                                        required
                                                        value={passwords.confirmPassword}
                                                        onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})}
                                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-855 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-755 dark:text-gray-200"
                                                        placeholder="Re-type password"
                                                    />
                                                </div>
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={savingPassword || !passwords.newPassword || !passwords.confirmPassword}
                                                className="px-6 py-3 bg-gray-900 hover:bg-black text-white dark:bg-gray-800 dark:hover:bg-gray-850 border border-transparent rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
                                            >
                                                {savingPassword ? 'Updating...' : 'Update Password'}
                                            </button>
                                        </form>
                                    </div>

                                    {/* Danger Zone deletion block */}
                                    <div className="pt-6">
                                        <div className="bg-red-50/50 dark:bg-red-950/5 border border-red-150 dark:border-red-950/30 rounded-3xl p-6">
                                            <h4 className="text-xs font-black text-red-900 dark:text-red-400 uppercase tracking-wide flex items-center gap-2">
                                                <Trash2 className="w-4 h-4" /> Permanently Delete Educator Account
                                            </h4>
                                            <p className="text-[11px] text-red-700 dark:text-red-400/70 leading-relaxed mt-2">
                                                Deleting your educator account will permanently remove your registration details, all classrooms you created, exams you scheduled, grades, and teaching history. This action cannot be undone.
                                            </p>

                                            <div className="mt-6 border-t border-red-100 dark:border-red-950/20 pt-4">
                                                {showDeleteConfirm ? (
                                                    <div className="space-y-4">
                                                        <p className="text-xs font-black text-red-900 dark:text-red-400">Are you absolutely sure you want to delete your account? All teaching data will be wiped.</p>
                                                        <div className="flex items-center gap-3">
                                                            <button
                                                                onClick={handleDeleteAccount}
                                                                disabled={deleting}
                                                                className="px-5 py-2.5 bg-red-650 hover:bg-red-755 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors disabled:opacity-50"
                                                            >
                                                                {deleting ? 'Processing...' : 'Confirm Account Deletion'}
                                                            </button>
                                                            <button
                                                                onClick={() => setShowDeleteConfirm(false)}
                                                                disabled={deleting}
                                                                className="px-5 py-2.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-255 border rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-gray-50 transition-colors"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setShowDeleteConfirm(true)}
                                                        className="px-5 py-3 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/20 dark:text-red-400 rounded-xl text-[9px] font-black uppercase tracking-widest border border-red-200 dark:border-red-900/30 transition-colors"
                                                    >
                                                        Delete My Account
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>

            </div>

        </div>
    );
};

const AiInsightsView = ({ classrooms }) => {
    const masteryData = [
        { name: 'DP', mastered: 45, weak: 55 },
        { name: 'OOPs', mastered: 75, weak: 25 },
        { name: 'DBMS', mastered: 85, weak: 15 },
        { name: 'WebRTC', mastered: 60, weak: 40 }
    ];

    // Quiz generator states
    const [quizClassroomId, setQuizClassroomId] = useState(classrooms && classrooms.length > 0 ? classrooms[0].id : '');
    const [showQuizModal, setShowQuizModal] = useState(false);
    const [generatingQuiz, setGeneratingQuiz] = useState(false);
    const [generatedQuestions, setGeneratedQuestions] = useState(null);
    const [showQuestionsModal, setShowQuestionsModal] = useState(false);

    // Promote student states
    const [showPromoteModal, setShowPromoteModal] = useState(false);
    const [isPromoted, setIsPromoted] = useState(false);

    // Proctor logs states
    const [showProctorModal, setShowProctorModal] = useState(false);
    const [proctorLogs, setProctorLogs] = useState([
        { id: 1, studentName: 'Aarav Patel', exam: 'DBMS Midterm', severity: 'High', flag: 'Window Switched (5 times)', status: 'Pending' },
        { id: 2, studentName: 'Priya Sharma', exam: 'DBMS Midterm', severity: 'Medium', flag: 'Copy-Paste Detected', status: 'Pending' },
        { id: 3, studentName: 'Dev Kumar', exam: 'DBMS Midterm', severity: 'Low', flag: 'Face partially obscured', status: 'Pending' }
    ]);

    // AI Assistant sidebar states
    const [showAssistant, setShowAssistant] = useState(false);
    const [chatMessages, setChatMessages] = useState([
        { role: 'model', content: 'Hello! I am your Gemini Teaching Assistant. I can help you analyze concept mastery, schedule quizzes, or investigate anomalies. How can I help you today?' }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [sendingChat, setSendingChat] = useState(false);

    const handleInsightAction = (index) => {
        if (index === 0) {
            setShowQuizModal(true);
        } else if (index === 1) {
            setShowPromoteModal(true);
        } else if (index === 2) {
            setShowProctorModal(true);
        }
    };

    const generateDPQuiz = async () => {
        if (!quizClassroomId) {
            toast.error("Please select a classroom first.");
            return;
        }
        setGeneratingQuiz(true);
        try {
            const res = await api.post(`/exams/generate-ai?classroomId=${quizClassroomId}&examName=Dynamic%20Programming%20Quiz&topic=Dynamic%20Programming&limit=5`);
            const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
            setGeneratedQuestions(data);
            setShowQuizModal(false);
            setShowQuestionsModal(true);
            toast.success("DP quiz questions generated successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Generation failed: " + (err.response?.data?.message || err.response?.data || "Could not generate quiz."));
        } finally {
            setGeneratingQuiz(false);
        }
    };

    const confirmPromotion = () => {
        setIsPromoted(true);
        setShowPromoteModal(false);
        toast.success("Student Nigesh S. has been successfully promoted to the Advanced Algorithmic Optimization Track!");
    };

    const handleProctorAction = (id, newStatus) => {
        setProctorLogs(prev => prev.map(log => log.id === id ? { ...log, status: newStatus } : log));
        const student = proctorLogs.find(log => log.id === id)?.studentName;
        if (newStatus === 'Invalidated') {
            toast.success(`Exam attempt for ${student} has been invalidated due to proctoring flags.`);
        } else {
            toast.success(`Proctoring flags for ${student} have been cleared.`);
        }
    };

    const sendChatMessage = async (e) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const userMsg = chatInput;
        setChatInput('');
        setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setSendingChat(true);

        try {
            const history = chatMessages.map(m => ({
                role: m.role,
                content: m.content
            }));
            const res = await api.post('/exams/general-chat', {
                message: userMsg,
                history: history
            });
            setChatMessages(prev => [...prev, { role: 'model', content: res.data.response }]);
        } catch (err) {
            console.error(err);
            toast.error("Failed to get response from Gemini.");
        } finally {
            setSendingChat(false);
        }
    };

    return (
        <div className="space-y-6 font-sans animate-in fade-in duration-500" style={{ color: 'var(--text-primary)' }}>
            <div>
                <h1 className="text-3xl font-black tracking-tight font-serif uppercase">AI Insights Hub</h1>
                <p className="text-gray-550 dark:text-gray-400 font-semibold mt-1">Real-time learning analytics powered by Google Gemini.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Insights List */}
                <div className="lg:col-span-2 space-y-4">
                    {[
                        { title: 'Topic Weakness: Dynamic Programming', desc: 'Algorithms exam shows that 65% of students scored below average on questions involving memoization and state transition equations.', tag: 'Gemini API', actionText: 'Generate DP Quiz', icon: 'ti-brain', color: '#7c3aed' },
                        { title: 'Top Performer: Advanced Track Recommend', desc: 'Nigesh S. achieved a perfect score of 100% in under 15 minutes. The system recommends enrolling them into the advanced algorithmic optimization track.', tag: 'Excellence', actionText: isPromoted ? 'Promoted' : 'Promote Student', icon: 'ti-chart-line', color: '#10b981' },
                        { title: 'Submission Anomaly Flagged', desc: '3 students submitted their database midterm exam within 4 minutes of launch. Review proctoring recording for copy-paste detection or window-switching flags.', tag: 'Action needed', actionText: 'Review Proctor Logs', icon: 'ti-alert-circle', color: '#ef4444' }
                    ].map((ins, i) => (
                        <div 
                            key={i} 
                            className="p-6 rounded-2xl flex items-start gap-4"
                            style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                        >
                            <div 
                                className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                                style={{ backgroundColor: ins.color }}
                            >
                                <i className={`ti ${ins.icon} text-lg`} />
                            </div>
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-serif text-sm font-bold">{ins.title}</h3>
                                    <span 
                                        className="text-[9px] font-semibold px-2.5 py-0.5 rounded-full"
                                        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--violet-primary)', border: '1px solid var(--border-color)' }}
                                    >
                                        {ins.tag}
                                    </span>
                                </div>
                                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{ins.desc}</p>
                                <button 
                                    onClick={() => handleInsightAction(i)}
                                    disabled={i === 1 && isPromoted}
                                    className="btn-primary mt-2 disabled:opacity-50"
                                >
                                    {ins.actionText}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Charts Sidebar */}
                <div className="space-y-6">
                    <div 
                        className="p-6 rounded-2xl"
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <h3 className="font-serif text-[14px] font-bold mb-1">Concept Mastery Overview</h3>
                        <p className="text-[9px] text-gray-400 mb-4 font-sans">Topic comprehension rates (% Mastered vs % Weak)</p>

                        <div className="h-[180px] w-full font-sans">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={masteryData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'var(--text-muted)' }} />
                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                    <Bar dataKey="mastered" fill="var(--violet-primary)" radius={[3, 3, 0, 0]} />
                                    <Bar dataKey="weak" fill="var(--danger)" radius={[3, 3, 0, 0]} opacity={0.3} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div 
                        className="p-6 rounded-2xl text-center flex flex-col items-center justify-center relative overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                    >
                        <div 
                            className="absolute w-[120px] h-[120px] rounded-full pointer-events-none opacity-40"
                            style={{
                                background: 'radial-gradient(circle, #7c3aed44 0%, transparent 70%)',
                                left: '50%',
                                top: '50%',
                                transform: 'translate(-50%, -50%)'
                            }}
                        />
                        <i className="ti ti-brain text-3xl mb-3 text-purple-500 animate-bounce" />
                        <h4 className="font-serif text-[13px] font-bold">Ask Gemini a Question</h4>
                        <p className="text-[10px] text-gray-400 mt-1 leading-normal mb-4 font-sans">Get custom suggestions about classroom performance or material analytics.</p>
                        <button onClick={() => setShowAssistant(true)} className="btn-primary w-full">Open AI Assistant</button>
                    </div>
                </div>
            </div>

            {/* Quiz Generation Modal */}
            {showQuizModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setShowQuizModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-205"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-wider mb-2">AI Quiz Deployer</h3>
                        <p className="text-xs text-gray-500 mb-4">Generate and assign a dynamic programming quiz to a classroom.</p>
                        
                        <div className="space-y-4 text-left">
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Select Classroom</label>
                                <select
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-250 outline-none"
                                    value={quizClassroomId}
                                    onChange={e => setQuizClassroomId(e.target.value)}
                                >
                                    <option value="">Select a classroom...</option>
                                    {classrooms.map(c => (
                                        <option key={c.id} value={c.id}>{c.name} - {c.subject}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Topic</label>
                                <input
                                    type="text"
                                    disabled
                                    className="w-full px-4 py-2.5 bg-gray-100 dark:bg-gray-850 border rounded-xl text-sm font-bold text-gray-500 outline-none"
                                    value="Dynamic Programming"
                                />
                            </div>
                            
                            <button
                                onClick={generateDPQuiz}
                                disabled={generatingQuiz}
                                className="w-full btn-primary py-3 flex items-center justify-center gap-2 mt-4"
                            >
                                {generatingQuiz ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                {generatingQuiz ? 'Generating questions...' : 'Generate with Gemini'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Promote Student Modal */}
            {showPromoteModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setShowPromoteModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-205"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <div className="text-center space-y-4">
                            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                                <Trophy className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-wider">Promote Student</h3>
                                <p className="text-xs text-gray-550">Acknowledge outstanding academic achievements.</p>
                            </div>
                            
                            <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-2xl border text-left space-y-2">
                                <p className="text-xs font-black">Student: <span className="font-semibold text-gray-650 dark:text-gray-300">Nigesh S.</span></p>
                                <p className="text-xs font-black">Achievement: <span className="font-semibold text-gray-650 dark:text-gray-300">100% Score in under 15 mins</span></p>
                                <p className="text-xs font-black">Recommendation: <span className="font-semibold text-gray-650 dark:text-gray-300">Enroll in honors research track</span></p>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => setShowPromoteModal(false)}
                                    className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold"
                                >
                                    Dismiss
                                </button>
                                <button
                                    onClick={confirmPromotion}
                                    className="flex-1 btn-primary py-2.5"
                                >
                                    Confirm & Enroll
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Proctor Audit Logs Modal */}
            {showProctorModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-3xl p-6 shadow-2xl max-w-2xl w-full relative animate-in zoom-in-95 duration-200">
                        <button 
                            onClick={() => setShowProctorModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-205"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-wider mb-2">AI Proctor Audit Logs</h3>
                        <p className="text-xs text-gray-500 mb-4">Investigate flagged submission anomalies for DBMS Midterm.</p>
                        
                        <div className="border border-gray-150 dark:border-gray-800 rounded-2xl overflow-hidden mb-4">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-800/60 font-bold text-gray-400 border-b">
                                        <th className="p-3">Student</th>
                                        <th className="p-3">Flagged Trigger</th>
                                        <th className="p-3">Severity</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {proctorLogs.map((log) => (
                                        <tr key={log.id} className="hover:bg-gray-50/30">
                                            <td className="p-3 font-bold">{log.studentName}</td>
                                            <td className="p-3 text-gray-550 dark:text-gray-400">{log.flag}</td>
                                            <td className="p-3">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                    log.severity === 'High' ? 'bg-red-50 text-red-500' :
                                                    log.severity === 'Medium' ? 'bg-amber-50 text-amber-500' :
                                                    'bg-gray-100 text-gray-500'
                                                }`}>
                                                    {log.severity}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <span className="font-semibold text-gray-650 dark:text-gray-300">{log.status}</span>
                                            </td>
                                            <td className="p-3 text-right space-x-1.5">
                                                {log.status === 'Pending' ? (
                                                    <>
                                                        <button 
                                                            onClick={() => handleProctorAction(log.id, 'Invalidated')}
                                                            className="bg-red-100 hover:bg-red-200 text-red-700 text-[10px] font-bold px-2 py-1 rounded transition-colors"
                                                        >
                                                            Invalidate
                                                        </button>
                                                        <button 
                                                            onClick={() => handleProctorAction(log.id, 'Cleared')}
                                                            className="bg-emerald-100 hover:bg-emerald-200 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded transition-colors"
                                                        >
                                                            Clear
                                                        </button>
                                                    </>
                                                ) : (
                                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Resolved</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        
                        <div className="flex justify-end mt-4">
                            <button
                                onClick={() => setShowProctorModal(false)}
                                className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-750 dark:text-gray-300 rounded-xl text-xs font-bold"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* AI Assistant Sidebar Panel */}
            {showAssistant && (
                <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 flex justify-end">
                    <div className="bg-white dark:bg-gray-900 border-l dark:border-gray-800 w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-250">
                        {/* Header */}
                        <div className="p-4 border-b dark:border-gray-800 flex justify-between items-center bg-gray-50/40 dark:bg-gray-800/50">
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-purple-500 animate-pulse" />
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Gemini Assistant</h3>
                                    <p className="text-[10px] text-gray-400">Ask doubt or analyze performance</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowAssistant(false)}
                                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-850 rounded-lg text-gray-400"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Chat Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {chatMessages.map((msg, index) => (
                                <div key={index} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    {msg.role !== 'user' && (
                                        <div className="w-7 h-7 rounded-lg bg-purple-500 text-white flex items-center justify-center flex-shrink-0 text-xs font-black">
                                            G
                                        </div>
                                    )}
                                    <div className={`p-3 rounded-2xl max-w-[80%] text-xs leading-relaxed ${
                                        msg.role === 'user' 
                                            ? 'bg-purple-600 text-white rounded-tr-none' 
                                            : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-250 rounded-tl-none border dark:border-gray-750'
                                    }`}>
                                        {msg.content}
                                    </div>
                                </div>
                            ))}
                            {sendingChat && (
                                <div className="flex gap-2.5 justify-start">
                                    <div className="w-7 h-7 rounded-lg bg-purple-500 text-white flex items-center justify-center flex-shrink-0 text-xs font-black">
                                        G
                                    </div>
                                    <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none border dark:border-gray-750 text-xs text-gray-400 flex items-center gap-2">
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" />
                                        Thinking...
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Input Form */}
                        <form onSubmit={sendChatMessage} className="p-4 border-t dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/50 flex gap-2">
                            <input
                                type="text"
                                required
                                placeholder="Ask Gemini anything..."
                                className="flex-1 px-4 py-2 bg-white dark:bg-gray-850 border rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-white"
                                value={chatInput}
                                onChange={e => setChatInput(e.target.value)}
                            />
                            <button
                                type="submit"
                                disabled={sendingChat || !chatInput.trim()}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
                            >
                                Send
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* AI Generated Questions Modal */}
            {showQuestionsModal && generatedQuestions && (
                <QuestionDisplay
                    questions={generatedQuestions}
                    classroomId={quizClassroomId}
                    classrooms={classrooms}
                    fileName="AI Generated"
                    onClose={() => {
                        setShowQuestionsModal(false);
                    }}
                />
            )}
        </div>
    );
};

export default StaffDashboard;
