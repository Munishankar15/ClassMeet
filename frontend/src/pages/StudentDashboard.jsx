import { useState, useEffect } from 'react';
import api, { API_BASE_URL } from '../services/api';
import { 
    Plus, BookOpen, Loader2, ArrowRight, ClipboardCheck, Trophy, Eye, 
    CheckCircle, Bell, Clock, Calendar, Target, Sparkles, BarChart3,
    LayoutDashboard, User, Settings, LogOut, MessageSquare, ArrowLeft, Download, X, FileText, Video
} from 'lucide-react';
import ExamInterface from '../components/ExamInterface';
import Leaderboard from '../components/Leaderboard';
import FlashcardContainer from '../components/FlashcardContainer';
import AiTutorChat from '../components/AiTutorChat';
import AchievementHub from '../components/AchievementHub';
import PerformanceOverview from '../components/PerformanceOverview';
import StudentProfile from '../components/StudentProfile';
import StudentSettings from '../components/StudentSettings';
import ClassMeetTab from '../components/ClassMeetTab';
import ClassMeetRoom from '../components/ClassMeetRoom';
import ClassMeetLogo from '../components/ClassMeetLogo';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell } from 'recharts';

const StudentDashboard = () => {
    const { logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [classrooms, setClassrooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openModal, setOpenModal] = useState(false);
    const [viewingClassroom, setViewingClassroom] = useState(null);
    const [announcements, setAnnouncements] = useState({});
    const [showAiInfo, setShowAiInfo] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [profileForm, setProfileForm] = useState({ name: '', batch: '', year: '' });
    const [savingProfile, setSavingProfile] = useState(false);
    const [userProfile, setUserProfile] = useState(null);
    const [classroomExams, setClassroomExams] = useState({});
    const [selectedExam, setSelectedExam] = useState(null);
    const [viewingLeaderboard, setViewingLeaderboard] = useState(null);
    const [completedExams, setCompletedExams] = useState(new Set());
    const [examAttempts, setExamAttempts] = useState([]);
    const [studyFile, setStudyFile] = useState(null);
    const [chatFile, setChatFile] = useState(null);
    const [materials, setMaterials] = useState([]);
    const [notifications, setNotifications] = useState([]);

    // General AI Assistant States
    const [showAiChat, setShowAiChat] = useState(false);
    const [chatMessages, setChatMessages] = useState([
        { role: 'model', content: "Hello! I'm ClassMeet's AI Doubt Solver. How can I help you clear your queries today?" }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [sendingChat, setSendingChat] = useState(false);

    // Sidebar Mobile Toggle
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Join State
    const [code, setCode] = useState('');
    const [joining, setJoining] = useState(false);
    const [error, setError] = useState('');
    
    // View State
    const [searchParams] = useSearchParams();
    const tabParam = searchParams.get('tab');
    const [activeTab, setActiveTab] = useState(tabParam || 'dashboard'); // 'dashboard' | 'classrooms' | 'performance' | 'achievements' | 'notifications' | 'profile' | 'settings'
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all'); // 'all' | 'completed' | 'pending' | 'scheduled'

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab) {
            setActiveTab(tab);
        }
    }, [searchParams]);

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
        fetchAttempts();
        fetchProfile();
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data);
        } catch (err) {
            console.error("Failed to fetch notifications", err);
        }
    };

    const markAsRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            fetchNotifications();
        } catch (err) {
            console.error("Failed to mark notification as read", err);
        }
    };

    const parseMarkdown = (text) => {
        if (!text) return '';
        // Escape HTML to prevent injection
        let escaped = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        
        // Parse code blocks
        escaped = escaped.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-150 dark:bg-gray-800 p-3 rounded-xl font-mono text-xs overflow-x-auto my-2 text-gray-850 dark:text-gray-200">$1</pre>');
        
        // Parse inline code
        escaped = escaped.replace(/`([^`]+)`/g, '<code class="bg-gray-150 dark:bg-gray-800 px-1.5 py-0.5 rounded font-mono text-xs text-red-500">$1</code>');

        // Parse bold
        escaped = escaped.replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1</strong>');

        // Parse bullet points
        const lines = escaped.split('\n');
        const processedLines = lines.map(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return `<li class="ml-4 list-disc my-1 text-gray-700 dark:text-gray-300">${trimmed.substring(2)}</li>`;
            }
            return line;
        });
        
        return processedLines.join('\n').replace(/\n/g, '<br/>');
    };

    const sendGeneralChatMessage = async (e) => {
        e.preventDefault();
        await handleSendGeneralChat(chatInput);
    };

    const handleSendGeneralChat = async (textToSend) => {
        if (!textToSend.trim()) return;

        const userMsg = textToSend;
        setChatInput('');
        setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setSendingChat(true);

        try {
            const history = chatMessages.map(m => ({
                role: m.role === 'model' ? 'assistant' : m.role,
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

    const fetchProfile = async () => {
        try {
            const res = await api.get('/student/me');
            const user = res.data;
            setUserProfile(user);
            if (!user.profileCompleted) {
                setProfileForm({
                    name: user.name || '',
                    batch: user.batch || '',
                    year: user.year || ''
                });
                setShowProfileModal(true);
            }
        } catch (err) {
            console.error("Failed to fetch profile", err);
        }
    };

    const fetchAttempts = async () => {
        try {
            const res = await api.get('/student/exam/my-attempts');
            setExamAttempts(res.data);
            const completedIds = new Set(res.data.map(a => a.examId));
            setCompletedExams(completedIds);
        } catch (err) {
            console.error("Failed to fetch attempts", err);
        }
    };

    const fetchMaterials = async (joinedClassrooms = classrooms) => {
        if (!joinedClassrooms || joinedClassrooms.length === 0) {
            setMaterials([]);
            return;
        }
        try {
            const notesPromises = joinedClassrooms.map(c => api.get(`/materials/classroom/${c.id}`));
            const notesResponses = await Promise.all(notesPromises);
            const allNotes = notesResponses.flatMap((res, index) => {
                const classroom = joinedClassrooms[index];
                return res.data.map(note => ({
                    ...note,
                    classroomName: classroom.name,
                    subject: classroom.subject
                }));
            });
            setMaterials(allNotes);
        } catch (err) {
            console.error("Failed to fetch materials", err);
        }
    };

    const fetchClassrooms = async () => {
        try {
            const res = await api.get('/student/dashboard');
            const joinedClassrooms = res.data;
            setClassrooms(joinedClassrooms);
            fetchMaterials(joinedClassrooms);

            // Fetch exams for each classroom
            joinedClassrooms.forEach(c => {
                fetchExams(c.id);
            });
        } catch (err) {
            console.error("Failed to fetch classrooms", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchExams = async (classroomId) => {
        try {
            const res = await api.get(`/student/exam/classroom/${classroomId}`);
            setClassroomExams(prev => ({
                ...prev,
                [classroomId]: res.data
            }));
        } catch (err) {
            console.error(`Failed to fetch exams for classroom ${classroomId}`, err);
        }
    };

    const fetchAnnouncements = async (classroomId) => {
        try {
            const res = await api.get(`/announcements/classroom/${classroomId}`);
            setAnnouncements(prev => ({ ...prev, [classroomId]: res.data }));
        } catch (err) {
            console.error("Failed to fetch announcements", err);
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            await api.post('/student/complete-profile', profileForm);
            setShowProfileModal(false);
            fetchProfile(); // Refresh profile state globally
        } catch (err) {
            console.error("Failed to save profile", err);
        } finally {
            setSavingProfile(false);
        }
    };

    const handleJoin = async (e) => {
        e.preventDefault();
        setJoining(true);
        setError('');
        const trimmedCode = code.replace(/\s+/g, '').replace(/O/ig, '0').toUpperCase();
        try {
            console.log("Attempting to join classroom with code:", trimmedCode);
            await api.post(`/student/join/${trimmedCode}`);
            setOpenModal(false);
            setCode('');
            fetchClassrooms();
            toast.success("Joined classroom successfully!");
        } catch (err) {
            console.error("Join Classroom Error:", err);
            const message = err.response?.data || "Failed to join classroom. Check the code.";
            setError(typeof message === 'string' ? message : JSON.stringify(message));
        } finally {
            setJoining(false);
        }
    };

    // Generate simple SVG path strings for custom student activity chart
    const getActivityTrendPath = () => {
        const data = [10, 25, 45, 30, 60, 85, 120]; // weekly XP gains
        const width = 500;
        const height = 150;
        const points = data.map((val, idx) => {
            const x = (idx / (data.length - 1)) * (width - 40) + 20;
            const y = height - ((val / 150) * (height - 40) + 20);
            return `${x},${y}`;
        });
        
        return {
            line: `M ${points.join(' L ')}`,
            area: `M 20,${height} L ${points.join(' L ')} L ${width - 20},${height} Z`
        };
    };

    const activityPaths = getActivityTrendPath();

    const renderNotifications = () => (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                    <Bell className="w-6 h-6 text-amber-500" />
                    All Notifications
                </h2>
                {notifications.filter(n => !n.isRead).length > 0 && (
                    <button
                        onClick={async () => {
                            const unread = notifications.filter(n => !n.isRead);
                            for (const n of unread) {
                                try {
                                    await api.patch(`/notifications/${n.id}/read`);
                                } catch (err) {
                                    console.error(err);
                                }
                            }
                            fetchNotifications();
                            toast.success("All notifications marked as read");
                        }}
                        className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-black px-4 py-2 rounded-xl transition-all shadow-md shadow-amber-500/10"
                    >
                        Mark All as Read
                    </button>
                )}
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 shadow-sm overflow-hidden">
                {notifications.length === 0 ? (
                    <div className="p-20 text-center flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/10 rounded-full flex items-center justify-center mb-4 text-amber-500">
                            <Bell className="w-8 h-8" />
                        </div>
                        <p className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">All caught up!</p>
                        <p className="text-xs font-bold text-gray-400 dark:text-gray-500 mt-1">No new announcements or exams at the moment.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-800/40">
                        {notifications.map(n => (
                            <div 
                                key={n.id} 
                                onClick={() => markAsRead(n.id)}
                                className={`p-6 flex flex-col sm:flex-row sm:items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors ${!n.isRead ? 'bg-amber-50/20 dark:bg-amber-500/5' : ''}`}
                            >
                                <div className="flex items-start gap-4">
                                    <div className={`p-3 rounded-2xl ${
                                        !n.isRead
                                        ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' 
                                        : 'bg-gray-50 dark:bg-gray-800/40 text-gray-400 dark:text-gray-400'
                                    }`}>
                                        <Bell className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider ${
                                                !n.isRead ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                                            }`}>
                                                {n.type || 'ALERT'}
                                            </span>
                                            {!n.isRead && (
                                                <span className="w-2 h-2 bg-amber-500 rounded-full" />
                                            )}
                                        </div>
                                        <p className={`text-sm ${!n.isRead ? 'font-black text-gray-900 dark:text-gray-100' : 'font-medium text-gray-500 dark:text-gray-400'}`}>
                                            {n.message}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-left sm:text-right mt-2 sm:mt-0 pl-14 sm:pl-0">
                                    <span className="text-xs font-bold text-gray-400 dark:text-gray-300">
                                        {(() => {
                                            const d = new Date(n.createdAt);
                                            return isNaN(d.getTime()) ? 'Just now' : `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                                        })()}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    // Sidebar navigation list
    const sidebarItems = [
        { label: 'Overview', path: 'dashboard', icon: LayoutDashboard },
        { label: 'Classrooms', path: 'classrooms', icon: BookOpen },
        { label: 'Activity History', path: 'performance', icon: BarChart3 },
        { label: 'Achievements', path: 'achievements', icon: Trophy },
        { label: 'Notifications', path: 'notifications', icon: Bell },
        { label: 'My Profile', path: 'profile', icon: User },
        { label: 'Settings', path: 'settings', icon: Settings },
    ];

    // Sidebar Navigation Groups
    const workspaceNav = [
        { label: 'My Learning', path: 'dashboard', icon: 'ti-layout-board' },
        { label: 'Classrooms Library', path: 'classrooms', icon: 'ti-book' }
    ];
    const intelligenceNav = [
        { label: 'Achievements', path: 'achievements', icon: 'ti-trending-up' },
        { label: 'Activity History', path: 'performance', icon: 'ti-chart-dots' },
        { label: 'Notifications', path: 'notifications', icon: 'ti-bell' },
        { label: 'AI Doubt Solver', path: 'ai-assistant', icon: 'ti-sparkles' }
    ];
    const systemNav = [
        { label: 'Settings', path: 'settings', icon: 'ti-settings' }
    ];

    const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className="h-screen flex overflow-hidden font-sans animate-in fade-in" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}>
            
            {/* Sidebar Navigation */}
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
                            <span className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest mt-0.5">Student Suite</span>
                        </div>
                    </div>

                    {/* Nav sections */}
                    <div className="space-y-6">
                        {/* Workspace Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>Workspace</span>
                            <div className="space-y-1">
                                {workspaceNav.map(item => {
                                    const isActive = activeTab === item.path;
                                    return (
                                        <button
                                            key={item.path}
                                            onClick={() => { setActiveTab(item.path); setViewingClassroom(null); setSidebarOpen(false); }}
                                            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans text-left"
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
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Intelligence Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>Intelligence</span>
                            <div className="space-y-1">
                                {intelligenceNav.map(item => {
                                    const isActive = activeTab === item.path;
                                    return (
                                        <button
                                            key={item.path}
                                            onClick={() => {
                                                if (item.path === 'ai-assistant') {
                                                    setShowAiChat(true);
                                                } else {
                                                    setActiveTab(item.path);
                                                    setViewingClassroom(null);
                                                }
                                                setSidebarOpen(false);
                                            }}
                                            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans text-left"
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
                                                {item.path === 'notifications' && unreadNotificationsCount > 0 && (
                                                    <span className="ml-1 bg-red-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                                                        {unreadNotificationsCount}
                                                    </span>
                                                )}
                                            </div>
                                            <span 
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: isActive ? 'var(--violet-primary)' : 'var(--text-muted)', opacity: isActive ? 1 : 0.3 }}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* System Group */}
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] mb-2 block" style={{ color: 'var(--violet-primary)' }}>System</span>
                            <div className="space-y-1">
                                {systemNav.map(item => {
                                    const isActive = activeTab === item.path;
                                    return (
                                        <button
                                            key={item.path}
                                            onClick={() => { setActiveTab(item.path); setViewingClassroom(null); setSidebarOpen(false); }}
                                            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all group font-sans text-left"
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
                                        </button>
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
                                {(userProfile?.name || userProfile?.email || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div className="truncate">
                                <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{userProfile?.name || 'Student'}</p>
                                <p className="text-[10px] text-gray-400 truncate">Learner</p>
                            </div>
                        </div>
                        <button 
                            onClick={logout} 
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
                            <button 
                                onClick={() => setActiveTab('notifications')}
                                className="w-[30px] h-[30px] border rounded-lg flex items-center justify-center text-gray-400 hover:text-purple-600 transition-colors"
                                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                            >
                                <i className="ti ti-bell text-[14px]" style={{ color: 'var(--text-muted)' }} />
                                {unreadNotificationsCount > 0 && (
                                    <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Inner Views Area */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth" style={{ backgroundColor: 'var(--bg-page)' }}>
                    {viewingClassroom ? (
                        <ClassroomDetailsView 
                            classroom={viewingClassroom}
                            onClose={() => setViewingClassroom(null)}
                            completedExams={completedExams}
                            classroomExams={classroomExams}
                            setSelectedExam={setSelectedExam}
                            setViewingLeaderboard={setViewingLeaderboard}
                            announcements={announcements}
                            fetchAnnouncements={fetchAnnouncements}
                            setStudyFile={setStudyFile}
                            setChatFile={setChatFile}
                            userProfile={userProfile}
                        />
                    ) : (
                        <>
                            {/* Dynamic Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                                <div>
                                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight uppercase">
                                        {activeTab === 'dashboard' && 'My Learning'}
                                        {activeTab === 'classrooms' && 'Classrooms Library'}
                                        {activeTab === 'performance' && 'Activity History'}
                                        {activeTab === 'achievements' && 'My Achievements'}
                                        {activeTab === 'notifications' && 'Notifications Hub'}
                                        {activeTab === 'profile' && 'My Profile'}
                                        {activeTab === 'settings' && 'Account Settings'}
                                    </h1>
                                    <p className="text-gray-500 dark:text-gray-300 font-semibold mt-1">
                                        {activeTab === 'dashboard' && 'Track your progress and manage your classrooms.'}
                                        {activeTab === 'classrooms' && 'Browse and join active learning environments.'}
                                        {activeTab === 'performance' && 'Review your past performance and recent topics.'}
                                        {activeTab === 'achievements' && 'Earn points, level up, and unlock unique learning badges.'}
                                        {activeTab === 'notifications' && 'Stay updated with your classrooms, exams, and announcements.'}
                                        {activeTab === 'profile' && 'Manage your personal details and identity.'}
                                        {activeTab === 'settings' && 'Update passwords and privacy controls.'}
                                    </p>
                                </div>
                                
                                {activeTab === 'dashboard' && (
                                    <div className="flex gap-4">
                                        <div className="flex flex-col items-center bg-white dark:bg-gray-900 px-5 py-2 rounded-2xl shadow-sm border border-gray-150 dark:border-gray-800 hover:scale-[1.03] transition-transform">
                                            <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Current Streak</span>
                                            <span className="text-lg font-black text-orange-500 tracking-tight mt-0.5">🔥 {userProfile?.streak || 1} Days</span>
                                        </div>
                                        <div className="flex flex-col items-center bg-white dark:bg-gray-900 px-5 py-2 rounded-2xl shadow-sm border border-gray-150 dark:border-gray-800 hover:scale-[1.03] transition-transform">
                                            <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Total XP</span>
                                            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 tracking-tight mt-0.5">⚡ {userProfile?.xp || 100}</span>
                                        </div>
                                    </div>
                                )}
                                
                                {activeTab === 'classrooms' && (
                                    <button
                                        onClick={() => setOpenModal(true)}
                                        className="flex items-center px-5 py-3 rounded-2xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/10 transition-all self-start sm:self-auto"
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Join Classroom
                                    </button>
                                )}
                                {activeTab === 'dashboard' && (
                                    <button
                                        onClick={() => setActiveTab('classrooms')}
                                        className="flex items-center px-5 py-3 rounded-2xl text-xs font-bold bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 shadow-sm transition-all self-start sm:self-auto"
                                    >
                                        <BookOpen className="w-4 h-4 mr-2" />
                                        View All Subjects
                                    </button>
                                )}
                            </div>

                            {/* Derived Dashboard Stats */}
                            {(() => {
                                const totalClassrooms = classrooms.length;
                                const examsCompleted = completedExams.size;
                                const allExams = Object.values(classroomExams).flat();
                                const upcomingExams = allExams.filter(exam => exam.scheduledAt && new Date(exam.scheduledAt) > new Date() && !completedExams.has(exam.id)).sort((a,b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
                                const activeExams = allExams.filter(exam => (!exam.scheduledAt || new Date(exam.scheduledAt) <= new Date()) && !completedExams.has(exam.id));
                                const upcomingExamsCount = upcomingExams.length;
                                const averageScore = examAttempts.length > 0 
                                    ? Math.round(examAttempts.reduce((acc, curr) => acc + (curr.totalQuestions > 0 ? (curr.score / curr.totalQuestions) * 100 : 0), 0) / examAttempts.length)
                                    : 0;

                                const examsToday = upcomingExams.filter(exam => {
                                    if (!exam.scheduledAt) return false;
                                    const examDate = new Date(exam.scheduledAt);
                                    const today = new Date();
                                    return examDate.getDate() === today.getDate() &&
                                           examDate.getMonth() === today.getMonth() &&
                                           examDate.getFullYear() === today.getFullYear();
                                });

                                return (
                                    <>
                                        {/* Content Router */}
                                        {activeTab === 'dashboard' && (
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
                                                            AI-Powered Student Portal
                                                        </span>
                                                        <h1 
                                                            className="font-serif leading-[1.1] tracking-[-0.02em]" 
                                                            style={{ fontSize: '34px', color: 'var(--text-primary)' }}
                                                        >
                                                            My Learning Hub
                                                        </h1>
                                                        <p 
                                                            className="text-[12px] leading-[1.6]" 
                                                            style={{ color: 'var(--text-secondary)' }}
                                                        >
                                                            Track your class performance, check upcoming proctored exams, and review custom study suggestions.
                                                        </p>
                                                        <div className="flex items-center gap-3 pt-2">
                                                            {classrooms.length > 0 ? (
                                                                <button 
                                                                    onClick={() => setViewingClassroom(classrooms[0])}
                                                                    className="btn-primary flex items-center"
                                                                >
                                                                    Resume Learning <span className="ml-1">→</span>
                                                                </button>
                                                            ) : (
                                                                <button 
                                                                    onClick={() => setOpenModal(true)}
                                                                    className="btn-primary flex items-center"
                                                                >
                                                                    Join Classroom
                                                                </button>
                                                            )}
                                                            <button onClick={() => setActiveTab('achievements')} className="btn-ghost">
                                                                View Badges
                                                            </button>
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
                                                                <span className="text-[7px] block font-bold text-purple-400 uppercase tracking-widest leading-none">Activity</span>
                                                                <span className="font-serif text-[16px] text-white font-semibold mt-1 block">⚡ {userProfile?.xp || 120} XP</span>
                                                                <span className="text-[7px] text-purple-300 block font-medium mt-0.5">Rank #1 inside class</span>
                                                            </div>
                                                            
                                                            {/* Mini bar chart */}
                                                            <div className="flex items-end justify-between gap-0.5 h-[28px] px-0.5">
                                                                {[10, 22, 14, 40, 28].map((heightPct, idx) => (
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

                                                {/* STATS OVERVIEW CARDS (4-Column) */}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                    {[
                                                        { label: 'Classrooms Joined', value: totalClassrooms, trend: 'Active learning', icon: 'ti-layout-board', gradient: 'linear-gradient(90deg, #7c3aed, transparent)' },
                                                        { label: 'Exams Completed', value: examsCompleted, trend: 'Evaluated & graded', icon: 'ti-file-check', gradient: 'linear-gradient(90deg, #22c55e, transparent)' },
                                                        { label: 'Upcoming Exams', value: upcomingExamsCount, trend: 'Awaiting launch', icon: 'ti-book', gradient: 'linear-gradient(90deg, #ef4444, transparent)' },
                                                        { label: 'Average Score', value: `${averageScore}%`, trend: 'Topic proficiency', icon: 'ti-trending-up', gradient: 'linear-gradient(90deg, #3b82f6, transparent)' }
                                                    ].map((stat, i) => (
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
                                                                style={{ background: stat.gradient }}
                                                            />
                                                            
                                                            <div className="flex flex-col justify-between h-full">
                                                                <span className="text-[9px] uppercase tracking-[0.1em] font-medium" style={{ color: 'var(--text-muted)' }}>{stat.label}</span>
                                                                <span className="font-serif text-[26px] font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stat.value}</span>
                                                                <span className="text-[10px] mt-1.5 font-sans" style={{ color: 'var(--success)' }}>{stat.trend}</span>
                                                            </div>

                                                            {/* Background Icon */}
                                                            <i 
                                                                className={`ti ${stat.icon} absolute right-3.5 bottom-3.5 opacity-10`}
                                                                style={{ fontSize: '24px', color: 'var(--text-primary)' }}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                                                                        {/* MIDDLE ROW (XP Chart + Continue Learning) */}
                                                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                                                    {/* Left Panel: XP Chart (60% width) */}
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
                                                                <h3 className="font-serif text-[14px] font-bold">Weekly Activity Gains</h3>
                                                                <p className="text-[10px] text-gray-400 font-sans">XP earned over the last 7 days</p>
                                                            </div>
                                                            <span 
                                                                className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                                                                style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}
                                                            >
                                                                +75% progress
                                                            </span>
                                                        </div>

                                                        {/* Recharts Container */}
                                                        <div className="h-[110px] w-full font-sans">
                                                            <ResponsiveContainer width="100%" height="100%">
                                                                <BarChart data={[
                                                                    { name: 'Mon', xp: 10 },
                                                                    { name: 'Tue', xp: 25 },
                                                                    { name: 'Wed', xp: 45 },
                                                                    { name: 'Thu', xp: 30 },
                                                                    { name: 'Fri', xp: 60 },
                                                                    { name: 'Sat', xp: 85 },
                                                                    { name: 'Sun', xp: 120 }
                                                                ]} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'var(--text-muted)' }} />
                                                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                                                    <Bar dataKey="xp" radius={[3, 3, 0, 0]}>
                                                                        {[10, 25, 45, 30, 60, 85, 120].map((entry, idx) => (
                                                                            <Cell 
                                                                                key={`cell-${idx}`} 
                                                                                fill="var(--violet-primary)"
                                                                                fillOpacity={idx === 6 ? 1 : 0.35}
                                                                                stroke={idx === 6 ? 'var(--violet-light)' : 'transparent'}
                                                                                strokeWidth={idx === 6 ? 1.5 : 0}
                                                                            />
                                                                        ))}
                                                                    </Bar>
                                                                </BarChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                    </div>

                                                    {/* Right Panel: Resume Study Card (40% width) */}
                                                    <div 
                                                        className="lg:col-span-2 rounded-2xl flex flex-col justify-between"
                                                        style={{
                                                            backgroundColor: 'var(--bg-card)',
                                                            border: '1px solid var(--border-color)',
                                                            padding: '20px 24px'
                                                        }}
                                                    >
                                                        <h3 className="font-serif text-[14px] font-bold">Resume Study</h3>
                                                        <p className="text-[10px] text-gray-400 font-sans mb-3">Sync study materials with AI Tutor</p>
                                                        
                                                        {classrooms.length > 0 ? (
                                                            <div className="p-3.5 rounded-xl space-y-3" style={{ backgroundColor: 'var(--bg-surface)' }}>
                                                                <div>
                                                                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}>Active Class</span>
                                                                    <h4 className="text-[13px] font-bold mt-1 text-ellipsis overflow-hidden whitespace-nowrap">{classrooms[0].name}</h4>
                                                                    <p className="text-[10px] text-gray-400 truncate mt-0.5">{classrooms[0].subject}</p>
                                                                </div>
                                                                <button 
                                                                    onClick={() => setViewingClassroom(classrooms[0])}
                                                                    className="btn-primary w-full flex items-center justify-center gap-1"
                                                                >
                                                                    Open Class <i className="ti ti-layout-board text-xs" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="p-6 text-center text-gray-400 uppercase tracking-widest text-[9px]">
                                                                No classrooms joined.
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Live Exams Action Required */}
                                                {activeExams.length > 0 && (
                                                    <div className="space-y-4">
                                                        <div className="flex items-center justify-between">
                                                            <h3 className="text-lg font-black text-gray-900 dark:text-gray-50 uppercase tracking-tight flex items-center gap-2">
                                                                <div className="w-1.5 h-5 bg-emerald-600 rounded-full"></div>
                                                                Live Exams Action Required
                                                            </h3>
                                                            <span className="px-3 py-1 bg-red-50 dark:bg-red-950/20 text-red-600 text-[9px] font-black uppercase tracking-widest rounded-full animate-pulse border border-red-100 dark:border-red-950/30">Action Required</span>
                                                        </div>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            {activeExams.map(exam => (
                                                                <div key={exam.id} className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-gray-150 dark:border-gray-800/80 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between group">
                                                                    <div className="flex items-center space-x-4">
                                                                        <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl flex items-center justify-center text-emerald-600">
                                                                            <ClipboardCheck className="w-6 h-6" />
                                                                        </div>
                                                                        <div>
                                                                            <h4 className="text-sm font-black text-gray-900 dark:text-white leading-tight">{exam.title}</h4>
                                                                            <p className="text-[10px] font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mt-1">{exam.timeLimit} Mins limit</p>
                                                                        </div>
                                                                    </div>
                                                                    <button 
                                                                        onClick={() => setSelectedExam(exam)}
                                                                        className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-md shadow-emerald-600/10 transition-all flex items-center"
                                                                    >
                                                                        Attend <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                    {/* Upcoming Schedule */}
                                                    <div className="md:col-span-2 space-y-4">
                                                        <h3 className="text-lg font-black text-gray-900 dark:text-gray-50 flex items-center gap-2 uppercase tracking-tight">
                                                            <Calendar className="w-5 h-5 text-emerald-600" /> Upcoming Schedule
                                                        </h3>
                                                        {upcomingExams.length === 0 ? (
                                                            <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl border border-gray-150 dark:border-gray-800 text-center">
                                                                <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                                                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No exams scheduled</p>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                                {upcomingExams.slice(0, 4).map(exam => {
                                                                    const examDate = new Date(exam.scheduledAt);
                                                                    const timeDiff = examDate - new Date();
                                                                    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
                                                                    const timeString = hours > 24 ? `${Math.floor(hours/24)}d left` : `${hours}h left`;
                                                                    const classroomName = classrooms.find(c => c.id === exam.classroomId)?.name || 'Class';
                                                                    return (
                                                                        <div key={exam.id} className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-150 dark:border-gray-800/80 flex items-center justify-between">
                                                                            <div className="flex items-center gap-3">
                                                                                <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl text-emerald-600">
                                                                                    <Clock className="w-5 h-5" />
                                                                                </div>
                                                                                <div>
                                                                                    <h4 className="text-xs font-black text-gray-900 dark:text-white">{exam.title}</h4>
                                                                                    <p className="text-[9px] font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mt-0.5">{classroomName}</p>
                                                                                </div>
                                                                            </div>
                                                                            <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 text-[8px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest">
                                                                                {timeString}
                                                                            </span>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* AI Study Buddy Aggregated notes */}
                                                    <div className="space-y-4">
                                                        <h3 className="text-lg font-black text-gray-900 dark:text-gray-50 flex items-center gap-2 uppercase tracking-tight">
                                                            <Sparkles className="w-5 h-5 text-[var(--violet-primary)]" /> AI Study Buddy
                                                        </h3>
                                                        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 p-5 space-y-4 max-h-[300px] overflow-y-auto">
                                                            {materials.length === 0 ? (
                                                                <div className="text-center py-8 text-gray-400">
                                                                    <BookOpen className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                                                                    <p className="text-[10px] font-bold uppercase tracking-widest">No shared notes found</p>
                                                                </div>
                                                            ) : (
                                                                materials.map((file, idx) => (
                                                                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/40 dark:bg-gray-800/50 hover:scale-[1.01] transition-transform">
                                                                        <div className="min-w-0 mr-2">
                                                                            <p className="text-xs font-bold text-gray-700 dark:text-gray-200 truncate" title={file.title}>{file.title}</p>
                                                                            <p className="text-[8px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-0.5">{file.classroomName}</p>
                                                                        </div>
                                                                        <div className="flex items-center space-x-1 flex-shrink-0">
                                                                            <button 
                                                                                onClick={() => setChatFile(file.fileUrl)}
                                                                                className="p-2 rounded-lg hover:brightness-95 transition-colors animate-pulse-subtle"
                                                                                style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}
                                                                                title="Chat with AI"
                                                                            >
                                                                                <MessageSquare className="w-3.5 h-3.5" />
                                                                            </button>
                                                                            <button 
                                                                                onClick={() => setStudyFile(file.fileUrl)}
                                                                                className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-colors"
                                                                            >
                                                                                Study
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                );
                            })()}

                            {activeTab === 'classrooms' && (
                            <>
                                {/* Filters and Search */}
                                <div className="flex flex-col sm:flex-row justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-150 dark:border-gray-800/80 mb-8 gap-4 animate-in fade-in">
                                    <div className="flex w-full sm:w-auto overflow-x-auto space-x-2 pb-1 sm:pb-0">
                                        {['all', 'pending', 'completed'].map(f => (
                                            <button
                                                key={f}
                                                onClick={() => setFilterType(f)}
                                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                                                    filterType === f 
                                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
                                                    : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-405 hover:bg-gray-105'
                                                }`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="w-full sm:w-72 relative">
                                        <input 
                                            type="text" 
                                            placeholder="Search classrooms..." 
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full bg-gray-50 dark:bg-gray-850 border border-gray-250 dark:border-gray-800 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder-gray-400"
                                        />
                                    </div>
                                </div>

                                {/* Grid */}
                                {loading ? (
                                    <div className="flex justify-center py-20">
                                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                                    </div>
                                ) : classrooms.length === 0 ? (
                                    <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800">
                                        <BookOpen className="mx-auto h-12 w-12 text-gray-300" />
                                        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-50">No classrooms joined</h3>
                                        <p className="mt-1 text-xs text-gray-400 uppercase tracking-widest">Ask your teacher for a code and join above!</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                                        {classrooms.filter(c => {
                                            if (searchQuery && !c.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                                            const exams = classroomExams[c.id] || [];
                                            const completed = exams.filter(e => completedExams.has(e.id)).length;
                                            const total = exams.length;
                                            const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                                            
                                            if (filterType === 'completed' && progress < 100) return false;
                                            if (filterType === 'pending' && (progress === 100 || total === 0)) return false;
                                            
                                            return true;
                                        }).map((c) => {
                                            const exams = classroomExams[c.id] || [];
                                            const completed = exams.filter(e => completedExams.has(e.id)).length;
                                            const total = exams.length;
                                            const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                                            
                                            const pendingCount = total - completed;
                                            const scheduledCount = exams.filter(e => e.scheduledAt && new Date(e.scheduledAt) > new Date()).length;

                                            return (
                                                <div key={c.id} className="bg-white dark:bg-gray-900 relative overflow-hidden shadow-sm hover:shadow-md rounded-3xl border border-gray-150 dark:border-gray-800 flex flex-col group transition-all duration-300">
                                                    <div className="px-6 py-6 flex-1 relative z-10">
                                                        <div className="flex items-center justify-between mb-6">
                                                            <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl p-3 text-emerald-600">
                                                                <BookOpen className="h-6 w-6" />
                                                            </div>
                                                            <div className="flex gap-2">
                                                                {progress === 100 && total > 0 && <span className="bg-green-50 dark:bg-green-950/30 text-green-600 text-[8px] font-black px-2.5 py-1.5 rounded-lg uppercase tracking-widest border border-green-100/30">Completed</span>}
                                                                {pendingCount > 0 && <span className="bg-amber-50 dark:bg-amber-950/30 text-amber-600 text-[8px] font-black px-2.5 py-1.5 rounded-lg uppercase tracking-widest border border-amber-100/30">{pendingCount} Pending</span>}
                                                                {scheduledCount > 0 && <span className="bg-blue-50 dark:bg-blue-950/30 text-blue-600 text-[8px] font-black px-2.5 py-1.5 rounded-lg uppercase tracking-widest border border-blue-100/30">Scheduled</span>}
                                                            </div>
                                                        </div>
                                                        <h3 className="text-xl font-black text-gray-900 dark:text-gray-50 mb-1 truncate">{c.name}</h3>
                                                        <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest mb-6">{c.subject}</p>

                                                        {/* Progress Bar */}
                                                        <div className="space-y-2 mb-6">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Progress</span>
                                                                <span className="text-xs font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-lg border border-emerald-100/30">{progress}%</span>
                                                            </div>
                                                            <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden border border-gray-250 dark:border-gray-700/50 p-0.5">
                                                                <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="bg-gray-50 dark:bg-gray-850 p-3 rounded-2xl border text-center">
                                                                <p className="text-base font-black text-gray-900 dark:text-gray-50">{total}</p>
                                                                <p className="text-[8px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-0.5">Exams</p>
                                                            </div>
                                                            <div className="bg-gray-50 dark:bg-gray-850 p-3 rounded-2xl border text-center">
                                                                <p className="text-base font-black text-emerald-600">{progress === 100 ? '100%' : `${progress}%`}</p>
                                                                <p className="text-[8px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-0.5">Completed</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="px-6 py-4 border-t border-gray-150 dark:border-gray-800 bg-gray-50/20 dark:bg-gray-850/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/10 transition-colors">
                                                        <button onClick={() => setViewingClassroom(c)} className="w-full flex justify-between items-center text-xs font-bold text-gray-700 dark:text-white hover:text-emerald-700 transition-colors">
                                                            Open Classroom Details
                                                            <div className="bg-white dark:bg-gray-900 p-1.5 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700/50 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                                                <ArrowRight className="w-3.5 h-3.5" />
                                                            </div>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                            )}

                            {activeTab === 'performance' && <PerformanceOverview classrooms={classrooms} classroomExams={classroomExams} />}
                            {activeTab === 'achievements' && <AchievementHub user={userProfile} />}
                            {activeTab === 'notifications' && renderNotifications()}
                            {activeTab === 'profile' && <StudentProfile user={userProfile} onProfileUpdated={fetchProfile} />}
                            {activeTab === 'settings' && <StudentSettings />}
                        </>
                    )}
                </div>
            </div>

            {/* Flashcard Overlay */}
            {studyFile && (
                <FlashcardContainer
                    fileName={studyFile}
                    onClose={() => setStudyFile(null)}
                />
            )}

            {/* AI Tutor Chat Overlay */}
            {chatFile && (
                <AiTutorChat
                    fileName={chatFile}
                    onClose={() => setChatFile(null)}
                />
            )}

            {/* Join Modal */}
            {openModal && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl border shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">
                        <form onSubmit={handleJoin}>
                            <div className="p-6 text-center">
                                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 mb-4">
                                    <Plus className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 dark:text-gray-50 mb-1">Join a Classroom</h3>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mb-6">Enter the class code shared by your teacher.</p>

                                <input
                                    type="text"
                                    required
                                    className="block w-full border border-gray-250 dark:border-gray-800 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-center text-xl font-black uppercase tracking-[0.3em] placeholder-gray-200"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                                    placeholder="A1B2C3"
                                />
                                {error && (
                                    <p className="mt-3 text-xs text-red-600 dark:text-red-400 font-bold">{error}</p>
                                )}
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-850 px-6 py-4 flex gap-3 border-t border-gray-150 dark:border-gray-800/40">
                                <button
                                    type="button"
                                    onClick={() => setOpenModal(false)}
                                    className="flex-1 py-2.5 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold border border-gray-250 dark:border-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={joining}
                                    className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-md shadow-emerald-600/10 disabled:opacity-50"
                                >
                                    {joining ? 'Joining...' : 'Join Class'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Exam Interface Overlay */}
            {selectedExam && (
                <ExamInterface
                    examId={selectedExam.id}
                    examTitle={selectedExam.title}
                    timeLimit={selectedExam.timeLimit}
                    onClose={() => {
                        setSelectedExam(null);
                        fetchClassrooms(); // Refresh results/state if needed
                        fetchAttempts(); // Refresh attempt locks
                        fetchProfile(); // Refresh gamification stats
                    }}
                />
            )}

            {/* Leaderboard Modal */}
            {viewingLeaderboard && (
                <Leaderboard
                    examId={viewingLeaderboard.id}
                    examTitle={viewingLeaderboard.title}
                    onClose={() => setViewingLeaderboard(null)}
                />
            )}

            {/* AI Info Modal */}
            {showAiInfo && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full border shadow-2xl overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="flex items-center justify-center h-10 w-10 rounded-2xl text-[var(--violet-primary)]" style={{ backgroundColor: 'var(--violet-soft)' }}>
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <h3 className="text-lg font-black text-gray-900 dark:text-gray-50">Using AI Study Tools</h3>
                            </div>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mb-6">AI features are integrated to assist with your standard learning revision:</p>
                            <div className="space-y-4">
                                <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-xl border">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1 flex items-center"><div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></div>Smart Cards</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">Click the green <span className="font-bold">Study</span> button next to any study notes to review generated flashcards.</p>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-850 p-4 rounded-xl border">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1 flex items-center"><div className="w-1.5 h-1.5 rounded-full mr-2" style={{ backgroundColor: 'var(--violet-primary)' }}></div>AI Chat Tutor</h4>
                                    <p className="text-xs text-gray-600 dark:text-gray-300">Click the chat bubble button next to any note to start a conversation with the content directly.</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-850 px-6 py-4 flex justify-end border-t">
                            <button
                                onClick={() => setShowAiInfo(false)}
                                className="bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider px-5 py-2.5 shadow-md"
                            >
                                Got it!
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Complete Profile Modal */}
            {showProfileModal && (
                <div className="fixed inset-0 z-[100] bg-gray-900 bg-opacity-95 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 max-w-md w-full shadow-2xl">
                        <div className="text-center mb-8">
                            <h3 className="text-2xl font-black text-gray-900 dark:text-gray-50 mb-2">Complete Your Profile</h3>
                            <p className="text-gray-500 dark:text-gray-400 text-sm">Please provide your details to appear on leaderboards and access classrooms.</p>
                        </div>
                        <form onSubmit={handleSaveProfile} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1.5">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-gray-900 dark:text-white"
                                    placeholder="John Doe"
                                    value={profileForm.name}
                                    onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1.5">Batch</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-gray-900 dark:text-white uppercase"
                                        placeholder="e.g. CS2026"
                                        value={profileForm.batch}
                                        onChange={e => setProfileForm({...profileForm, batch: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1.5">Year</label>
                                    <select
                                        required
                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-bold text-gray-700 dark:text-gray-200"
                                        value={profileForm.year}
                                        onChange={e => setProfileForm({...profileForm, year: e.target.value})}
                                    >
                                        <option value="" disabled>Select</option>
                                        <option value="1">1st Year</option>
                                        <option value="2">2nd Year</option>
                                        <option value="3">3rd Year</option>
                                        <option value="4">4th Year</option>
                                    </select>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={savingProfile}
                                className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all disabled:opacity-50"
                            >
                                {savingProfile ? 'Saving...' : 'Save Profile'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Floating AI Doubt Solver Button */}
            <button
                onClick={() => setShowAiChat(true)}
                className="fixed bottom-6 right-6 z-40 p-4 rounded-full text-white shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 group focus:outline-none"
                style={{
                    background: 'linear-gradient(135deg, var(--violet-primary), var(--violet-light))',
                    boxShadow: '0 10px 25px -5px rgba(var(--violet-primary), 0.4)'
                }}
                title="AI Doubt Solver"
            >
                <Sparkles className="w-6 h-6 animate-pulse" />
                <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-350 ease-in-out whitespace-nowrap text-xs font-black uppercase tracking-wider pl-0 group-hover:pl-2">
                    Ask AI
                </span>
            </button>

            {/* AI Doubt Solver Drawer */}
            {showAiChat && (
                <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 flex justify-end">
                    <div className="bg-white dark:bg-gray-900 border-l dark:border-gray-800 w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-250">
                        {/* Header */}
                        <div className="p-4 border-b dark:border-gray-800 flex justify-between items-center bg-gray-50/40 dark:bg-gray-800/50">
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-[var(--violet-primary)] animate-pulse" />
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">AI Doubt Solver</h3>
                                    <p className="text-[10px] text-gray-400">Ask any query to Google Gemini</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowAiChat(false)}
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
                                        <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center flex-shrink-0 text-xs font-black" style={{ backgroundColor: 'var(--violet-primary)' }}>
                                            AI
                                        </div>
                                    )}
                                    <div className={`p-3 rounded-2xl max-w-[80%] text-xs leading-relaxed ${
                                        msg.role === 'user' 
                                            ? 'text-white rounded-tr-none' 
                                            : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-250 rounded-tl-none border dark:border-gray-750'
                                    }`}
                                    style={msg.role === 'user' ? { backgroundColor: 'var(--violet-primary)' } : undefined}>
                                        <div dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }} />
                                    </div>
                                </div>
                            ))}
                            {sendingChat && (
                                <div className="flex gap-2.5 justify-start">
                                    <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center flex-shrink-0 text-xs font-black" style={{ backgroundColor: 'var(--violet-primary)' }}>
                                        AI
                                    </div>
                                    <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none border dark:border-gray-750 text-xs text-gray-400 flex items-center gap-2">
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--violet-primary)]" />
                                        Thinking...
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Suggestions */}
                        {chatMessages.length === 1 && (
                            <div className="px-4 py-3.5 border-t dark:border-gray-800 bg-gray-50/20 dark:bg-gray-800/20">
                                <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider mb-2">Suggested queries</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {[
                                        "Explain recursion with a simple analogy",
                                        "How to write a binary search algorithm?",
                                        "Explain the difference between SQL and NoSQL",
                                        "Give me a study plan for algorithms"
                                    ].map((sug, sIdx) => (
                                        <button
                                            key={sIdx}
                                            type="button"
                                            onClick={() => handleSendGeneralChat(sug)}
                                            className="text-[10px] font-medium text-left px-2.5 py-1.5 rounded-lg border bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 transition-colors border-gray-150 dark:border-gray-750"
                                        >
                                            {sug}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Input Form */}
                        <form onSubmit={sendGeneralChatMessage} className="p-4 border-t dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/50 flex gap-2">
                            <input
                                type="text"
                                required
                                placeholder="Ask Doubt or Query..."
                                className="flex-1 px-4 py-2 bg-white dark:bg-gray-850 border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[var(--violet-primary)] text-gray-900 dark:text-white"
                                value={chatInput}
                                onChange={e => setChatInput(e.target.value)}
                            />
                            <button
                                type="submit"
                                disabled={sendingChat || !chatInput.trim()}
                                className="px-4 py-2 text-white rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50 hover:brightness-110 transition-all"
                                style={{ backgroundColor: 'var(--violet-primary)' }}
                            >
                                Send
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

/* ==========================================
   SUB-VIEW: Classroom Details Panel (Inline)
   ========================================== */
const ClassroomDetailsView = ({ 
    classroom, onClose, completedExams, classroomExams, setSelectedExam, setViewingLeaderboard, announcements, fetchAnnouncements, setStudyFile, setChatFile, userProfile 
}) => {
    const [modalView, setModalView] = useState('meet'); // 'exams' | 'notes' | 'leaderboard' | 'announcements' | 'meet'
    const [activeMeet, setActiveMeet] = useState(null);
    const [notes, setNotes] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [statistics, setStatistics] = useState(null);
    const [loadingNotes, setLoadingNotes] = useState(false);
    const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
    const [loadingStats, setLoadingStats] = useState(false);
    
    // Preview & Summary states
    const [previewing, setPreviewing] = useState(false);
    const [previewData, setPreviewData] = useState(null);
    const [summaryData, setSummaryData] = useState(null);

    useEffect(() => {
        if (classroom) {
            fetchClassroomNotes(classroom.id);
            fetchClassroomLeaderboard(classroom.id);
            fetchClassroomStats(classroom.id);
            fetchAnnouncements(classroom.id);
        }
    }, [classroom]);

    const fetchClassroomNotes = async (classroomId) => {
        setLoadingNotes(true);
        try {
            const res = await api.get(`/materials/classroom/${classroomId}`);
            setNotes(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingNotes(false);
        }
    };

    const fetchClassroomLeaderboard = async (classroomId) => {
        setLoadingLeaderboard(true);
        try {
            const res = await api.get(`/student/classrooms/${classroomId}/leaderboard`);
            setLeaderboard(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingLeaderboard(false);
        }
    };

    const fetchClassroomStats = async (classroomId) => {
        setLoadingStats(true);
        try {
            const res = await api.get(`/student/classrooms/${classroomId}/statistics`);
            setStatistics(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingStats(false);
        }
    };

    const handlePreview = async (fileName) => {
        setPreviewing(true);
        try {
            const res = await api.get(`/materials/preview/${encodeURIComponent(fileName)}`);
            setPreviewData({ fileName, preview: res.data.preview });
        } catch (e) {
            toast.error("Preview failed.");
        } finally {
            setPreviewing(false);
        }
    };

    const handleSummarize = async (fileName) => {
        try {
            const res = await api.get(`/materials/summarize/${encodeURIComponent(fileName)}`);
            setSummaryData({ fileName, summary: res.data.summary });
        } catch (e) {
            toast.error("Summarize failed.");
        }
    };

    const openMaterial = (fileName) => {
        window.open(`${API_BASE_URL}/api/materials/${encodeURIComponent(fileName)}`, '_blank');
    };

    const exams = classroomExams[classroom.id] || [];
    const completed = exams.filter(e => completedExams.has(e.id)).length;
    const total = exams.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={onClose} 
                        className="p-2.5 bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-50 transition-colors"
                        title="Back to List"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-3xl font-black text-gray-900 dark:text-gray-50 tracking-tight">{classroom.name}</h1>
                            <span className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest border border-emerald-100/30">{classroom.subject}</span>
                        </div>
                        <p className="text-xs text-gray-400 dark:text-gray-300 font-bold uppercase tracking-widest mt-1">Class Code: {classroom.classroomCode}</p>
                    </div>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800/80 p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Exams Completed</span>
                        <h3 className="text-2xl font-black text-gray-900 dark:text-gray-50 mt-1">{completed} / {total}</h3>
                    </div>
                    <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/20 text-blue-500">
                        <ClipboardCheck className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800/80 p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Attendance</span>
                        <h3 className="text-2xl font-black text-emerald-600 mt-1">{statistics?.attendancePercentage || 'N/A'}%</h3>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800/80 p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Classroom Average</span>
                        <h3 className="text-2xl font-black mt-1" style={{ color: 'var(--violet-primary)' }}>{statistics?.averageScore || 0}%</h3>
                    </div>
                    <div className="p-4 rounded-2xl" style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}>
                        <Trophy className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800/80 p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div>
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Course Progress</span>
                        <h3 className="text-2xl font-black text-gray-900 dark:text-gray-50 mt-1">{progress}%</h3>
                    </div>
                    <div className="p-4 rounded-2xl" style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)' }}>
                        <Target className="w-6 h-6" />
                    </div>
                </div>
            </div>

            {/* Nested View Switcher */}
            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl max-w-md">
                {[
                    { key: 'exams', label: 'Exams', icon: ClipboardCheck },
                    { key: 'notes', label: 'Study Notes', icon: FileText },
                    { key: 'meet', label: 'Class Meet', icon: Video },
                    { key: 'leaderboard', label: 'Rankings', icon: Trophy },
                    { key: 'announcements', label: 'Announcements', icon: Bell }
                ].map(tab => {
                    const TabIcon = tab.icon;
                    const isActive = modalView === tab.key;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => setModalView(tab.key)}
                            className={`flex-1 text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-transparent ${
                                isActive 
                                ? 'bg-white dark:bg-gray-900 shadow-sm text-gray-900 dark:text-gray-50 border-gray-200 dark:border-gray-700' 
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                            }`}
                        >
                            <TabIcon className="w-3.5 h-3.5" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 p-6 min-h-[300px] shadow-sm">
                
                {modalView === 'exams' && (
                    <div className="space-y-4">
                        {exams.length === 0 ? (
                            <div className="py-16 text-center">
                                <ClipboardCheck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No exams available yet</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {exams.map(exam => {
                                    const isCompleted = completedExams.has(exam.id);
                                    const isScheduled = exam.scheduledAt && new Date(exam.scheduledAt) > new Date();
                                    
                                    return (
                                        <div key={exam.id} className="p-5 bg-gray-50/20 dark:bg-gray-800/30 rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center justify-between group hover:border-emerald-200 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <div className={`p-3 rounded-xl ${isCompleted ? 'bg-green-50 text-green-600' : isScheduled ? 'bg-orange-50 text-orange-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                    <ClipboardCheck className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-black text-gray-900 dark:text-gray-50 group-hover:text-emerald-600 transition-colors">{exam.title}</h4>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase flex items-center">
                                                            <Clock className="w-3 h-3 mr-1" /> {exam.timeLimit} Mins
                                                        </span>
                                                        {isScheduled && (
                                                            <span className="text-[10px] font-bold text-orange-500 uppercase flex items-center">
                                                                <Calendar className="w-3 h-3 mr-1" /> {new Date(exam.scheduledAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {isCompleted ? (
                                                <button 
                                                    onClick={() => setViewingLeaderboard(exam)}
                                                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-green-50 text-green-600 hover:bg-green-100 border border-green-100/30 transition-all"
                                                >
                                                    <Trophy className="w-3.5 h-3.5" /> Rankings
                                                </button>
                                            ) : isScheduled ? (
                                                <span className="px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-orange-50 text-orange-600 border border-orange-100/30 opacity-70">
                                                    Scheduled
                                                </span>
                                            ) : (
                                                <button 
                                                    onClick={() => setSelectedExam(exam)}
                                                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/10 transition-all hover:scale-105"
                                                >
                                                    Attend <ArrowRight className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {modalView === 'notes' && (
                    <div className="space-y-4">
                        {loadingNotes ? (
                            <div className="py-12 flex justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                            </div>
                        ) : notes.length === 0 ? (
                            <div className="py-16 text-center">
                                <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No shared study notes in this classroom</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {notes.map(note => (
                                    <div key={note.id} className="p-4 bg-gray-50/20 dark:bg-gray-800/30 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-3 overflow-hidden mr-4">
                                            <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl text-emerald-600">
                                                <FileText className="w-5 h-5" />
                                            </div>
                                            <div className="truncate">
                                                <button
                                                    onClick={() => openMaterial(note.fileUrl)}
                                                    className="text-sm font-black text-gray-800 dark:text-gray-100 hover:text-emerald-600 hover:underline truncate text-left block w-full"
                                                    title={`Open: ${note.title}`}
                                                >
                                                    {note.title}
                                                </button>
                                                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Syllabus Guide</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button 
                                                onClick={() => openMaterial(note.fileUrl)}
                                                className="p-2 bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 text-emerald-600 dark:text-emerald-400 rounded-xl"
                                                title="Open File"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={() => handlePreview(note.fileUrl)}
                                                className="px-3 py-2 bg-gray-100 dark:bg-gray-850 hover:bg-gray-250 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-[9px] font-black uppercase tracking-widest"
                                            >
                                                Preview
                                            </button>
                                            <button 
                                                onClick={() => handleSummarize(note.fileUrl)}
                                                className="px-3 py-2 bg-gray-100 dark:bg-gray-850 hover:bg-gray-250 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-[9px] font-black uppercase tracking-widest"
                                            >
                                                Summary
                                            </button>
                                            <button 
                                                onClick={() => setChatFile(note.fileUrl)}
                                                className="p-2 rounded-xl border transition-colors hover:brightness-95"
                                                style={{ backgroundColor: 'var(--violet-soft)', color: 'var(--violet-primary)', borderColor: 'var(--border-color)' }}
                                                title="AI Tutor Chat"
                                            >
                                                <MessageSquare className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={() => setStudyFile(note.fileUrl)}
                                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest"
                                            >
                                                Study
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {modalView === 'leaderboard' && (
                    <div className="space-y-6">
                        {/* Per-Exam Leaderboards Section */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-black text-gray-900 dark:text-gray-50 uppercase tracking-wider">Per-Exam Leaderboards</h4>
                                <span className="text-[10px] text-gray-400 font-bold">{exams.length} Exams</span>
                            </div>
                            {exams.length === 0 ? (
                                <div className="py-8 text-center">
                                    <ClipboardCheck className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No exams available</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {exams.map(exam => {
                                        const isCompleted = completedExams.has(exam.id);
                                        return (
                                            <div key={exam.id} className="p-4 bg-gray-50/30 dark:bg-gray-800/30 rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center justify-between group hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className={`p-2.5 rounded-xl ${isCompleted ? 'bg-green-50 dark:bg-green-950/20 text-green-600' : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600'}`}>
                                                        <Trophy className="w-5 h-5" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h4 className="text-sm font-black text-gray-900 dark:text-gray-50 truncate group-hover:text-emerald-600 transition-colors">{exam.title}</h4>
                                                        <div className="flex items-center gap-2 mt-0.5">
                                                            <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                                                {exam.totalQuestions} Questions
                                                            </span>
                                                            {isCompleted && (
                                                                <span className="text-[8px] font-black text-green-600 bg-green-50 dark:bg-green-950/20 px-1.5 py-0.5 rounded-md uppercase tracking-widest border border-green-100/30">Completed</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setViewingLeaderboard(exam)}
                                                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all hover:scale-105 whitespace-nowrap"
                                                >
                                                    <Trophy className="w-3.5 h-3.5" />
                                                    Leaderboard
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Overall Classroom Rankings */}
                        <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                            <h4 className="text-sm font-black text-gray-900 dark:text-gray-50 uppercase tracking-wider">Overall Classroom Rankings</h4>
                            {loadingLeaderboard ? (
                                <div className="py-12 flex justify-center">
                                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                                </div>
                            ) : leaderboard.length === 0 ? (
                                <div className="py-10 text-center">
                                    <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No scores available</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto border rounded-2xl">
                                    <table className="w-full text-left text-sm border-collapse">
                                        <thead>
                                            <tr className="bg-gray-50/60 dark:bg-gray-800/50 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-150 dark:border-gray-800">
                                                <th className="p-4 text-center w-16">Rank</th>
                                                <th className="p-4">Student</th>
                                                <th className="p-4 text-center">Average Score</th>
                                                <th className="p-4 text-center">Exams Attempted</th>
                                                <th className="p-4 text-center">Attendance</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
                                            {leaderboard.map((student, idx) => {
                                                const isTop3 = student.rank <= 3;
                                                const medalColors = ['text-yellow-500', 'text-gray-400', 'text-amber-600'];
                                                return (
                                                    <tr key={idx} className="hover:bg-gray-50/20 dark:hover:bg-gray-800/20">
                                                        <td className="p-4 text-center font-black">
                                                            {isTop3 ? (
                                                                <div className="flex items-center justify-center">
                                                                    <Trophy className={`w-4 h-4 ${medalColors[student.rank - 1]}`} />
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-400 font-bold">{student.rank}</span>
                                                            )}
                                                        </td>
                                                        <td className="p-4 font-bold text-gray-700 dark:text-gray-200">{student.studentName || student.email}</td>
                                                        <td className="p-4 text-center text-emerald-600 dark:text-emerald-450 font-black">{student.averageScore}%</td>
                                                        <td className="p-4 text-center text-gray-500 dark:text-gray-400 font-bold">{student.examsAttempted} Attempts</td>
                                                        <td className="p-4 text-center font-black" style={{ color: 'var(--violet-primary)' }}>{student.attendancePercentage}%</td>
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

                {modalView === 'announcements' && (
                    <div className="space-y-4 animate-in fade-in">
                        {!announcements[classroom.id] || announcements[classroom.id].length === 0 ? (
                            <div className="py-16 text-center">
                                <Bell className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No teacher announcements</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {announcements[classroom.id].map(ann => (
                                    <div key={ann.id} className="p-5 rounded-2xl border bg-gray-50/20 dark:bg-gray-800/20 text-left">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-450 font-black text-xs flex items-center justify-center">
                                                {ann.teacherName?.charAt(0) || 'T'}
                                            </div>
                                            <div>
                                                <span className="text-sm font-black text-gray-900 dark:text-gray-50 block leading-none">{ann.teacherName}</span>
                                                <span className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest mt-1 block">
                                                    {isNaN(new Date(ann.createdAt).getTime()) ? 'Recently' : new Date(ann.createdAt).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{ann.content}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {modalView === 'meet' && (
                    <ClassMeetTab 
                        classroomId={classroom.id}
                        role="ROLE_STUDENT"
                        onJoinMeet={(meeting) => setActiveMeet(meeting)}
                    />
                )}
            </div>

            {/* AI Summary / Preview Dialogs */}
            {summaryData && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b flex justify-between items-center bg-gray-50/40 dark:bg-gray-800/50">
                            <h4 className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-wide">Summary: {summaryData.fileName}</h4>
                            <button onClick={() => setSummaryData(null)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1 text-xs text-gray-650 leading-relaxed font-semibold whitespace-pre-wrap select-text dark:text-gray-300 bg-white dark:bg-gray-900">
                            {summaryData.summary}
                        </div>
                    </div>
                </div>
            )}

            {previewData && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b flex justify-between items-center bg-gray-50/40 dark:bg-gray-800/50">
                            <h4 className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-wide">Preview: {previewData.fileName}</h4>
                            <button onClick={() => setPreviewData(null)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1 text-[11px] font-mono text-gray-600 dark:text-gray-400 leading-normal whitespace-pre-wrap select-text bg-gray-50 dark:bg-gray-800">
                            {previewData.preview}
                        </div>
                    </div>
                </div>
            )}

            {/* Class Meet Room Overlay */}
            {activeMeet && (
                <ClassMeetRoom 
                    meeting={activeMeet}
                    userProfile={userProfile || { role: 'ROLE_STUDENT', email: 'student@classroom.com', name: 'Learner' }}
                    onLeave={() => {
                        setActiveMeet(null);
                        fetchClassroomStats(classroom.id);
                    }}
                />
            )}
        </div>
    );
};

export default StudentDashboard;
