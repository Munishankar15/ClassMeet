import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, User, Sun, Moon, Sparkles, Bell } from 'lucide-react';
import api from '../services/api';
import ClassMeetLogo from './ClassMeetLogo';

const Navbar = ({ subtitle }) => {
    const { logout, token, role } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    
    // UI State for dropdowns
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState([]);

    const notifiedIdsRef = useRef(new Set());
    const isFirstLoadRef = useRef(true);

    const isAuthenticated = !!token;

    useEffect(() => {
        if (isAuthenticated) {
            isFirstLoadRef.current = true;
            notifiedIdsRef.current.clear();
            
            // Request push notification permission
            if ("Notification" in window) {
                if (Notification.permission !== "granted" && Notification.permission !== "denied") {
                    Notification.requestPermission();
                }
            }

            fetchNotifications();
            const interval = setInterval(fetchNotifications, 30000);
            return () => clearInterval(interval);
        }
    }, [isAuthenticated]);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            const normalized = res.data.map(n => ({
                ...n,
                isRead: n.isRead !== undefined ? n.isRead : n.read
            }));

            // Trigger push notifications for new unread items
            normalized.forEach(n => {
                if (!n.isRead && !notifiedIdsRef.current.has(n.id)) {
                    notifiedIdsRef.current.add(n.id);
                    if (!isFirstLoadRef.current) {
                        if ("Notification" in window && Notification.permission === "granted") {
                            try {
                                const desktopNotif = new Notification("AI Classroom Alert", {
                                    body: n.message,
                                    icon: "/logo192.png"
                                });
                                desktopNotif.onclick = () => {
                                    window.focus();
                                    navigate(role === 'ROLE_STAFF' ? '/staff?tab=notifications' : '/student?tab=notifications');
                                };
                            } catch (e) {
                                console.error("Failed to display push notification", e);
                            }
                        }
                    }
                }
            });
            isFirstLoadRef.current = false;

            setNotifications(normalized);
        } catch (err) {
            console.error("Failed to fetch notifications in navbar", err);
        }
    };

    const markAsRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        } catch (err) {
            console.error("Failed to mark as read in navbar", err);
        }
    };

    const markAllAsRead = async () => {
        const unread = notifications.filter(n => !n.isRead);
        for (const n of unread) {
            try {
                await api.patch(`/notifications/${n.id}/read`);
            } catch (err) {
                console.error(err);
            }
        }
        fetchNotifications();
    };

    return (
        <nav className="sticky top-0 z-50 w-full bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 transition-all duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    {/* Logo Section */}
                    <div className="flex items-center space-x-2 group cursor-pointer" onClick={() => navigate('/')}>
                        <div className="bg-gradient-to-br from-gray-900 to-black dark:from-white dark:to-gray-100 p-1.5 rounded-xl shadow-lg shadow-black/20 group-hover:scale-110 transition-transform duration-300">
                            <ClassMeetLogo className="w-5 h-5 text-white dark:text-gray-950" color="currentColor" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black tracking-tighter bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent uppercase">
                                CLASSMEET
                            </span>
                            {subtitle && (
                                <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-widest -mt-1">
                                    {subtitle}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Actions Section */}
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={toggleTheme}
                            className="p-2.5 rounded-xl text-gray-500 dark:text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:text-gray-400 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-primary-400 transition-all duration-200 focus:outline-none"
                            aria-label="Toggle Theme"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>

                        {isAuthenticated ? (
                            <div className="flex items-center space-x-2 sm:space-x-4 pl-2 sm:pl-4 border-l border-gray-100 dark:border-gray-800">
                                {/* Notifications Toggle */}
                                 <div className="relative">
                                    <button
                                        onClick={() => setShowNotifications(!showNotifications)}
                                        className="p-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-gray-800 transition-all focus:outline-none flex items-center justify-center relative"
                                    >
                                        <Bell className="w-5 h-5" />
                                        {notifications.filter(n => !n.isRead).length > 0 && (
                                            <span className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse border-2 border-white dark:border-gray-900"></span>
                                        )}
                                    </button>
                                    
                                    {showNotifications && (
                                        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                                            <div className="p-4 border-b border-gray-50 dark:border-gray-800 flex items-center justify-between">
                                                <h4 className="text-sm font-black text-gray-900 dark:text-gray-50 uppercase tracking-widest">Notifications</h4>
                                                {notifications.filter(n => !n.isRead).length > 0 && (
                                                    <span onClick={markAllAsRead} className="text-xs text-primary-600 font-bold hover:underline cursor-pointer">Mark all read</span>
                                                )}
                                            </div>
                                            <div className="max-h-80 overflow-y-auto">
                                                {notifications.length === 0 ? (
                                                    <div className="p-8 text-center text-gray-400 dark:text-gray-500 font-bold text-xs uppercase">
                                                        No notifications
                                                    </div>
                                                ) : (
                                                    notifications.map(n => (
                                                        <div 
                                                            key={n.id} 
                                                            onClick={() => markAsRead(n.id)}
                                                            className={`p-4 border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors ${!n.isRead ? 'bg-primary-50/30' : ''}`}
                                                        >
                                                            <p className={`text-sm ${!n.isRead ? 'font-bold text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>{n.message}</p>
                                                            <span className="text-[10px] font-bold text-gray-400 mt-1 block">
                                                                {(() => {
                                                                    const d = new Date(n.createdAt);
                                                                    return isNaN(d.getTime()) ? 'Just now' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                                                })()}
                                                            </span>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Profile Dropdown Toggle */}
                                <div className="relative">
                                    <button 
                                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                                        className="flex items-center space-x-2 p-1 pr-3 rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition-all focus:outline-none"
                                    >
                                        <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-primary-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border border-primary-200 dark:border-gray-600 shadow-sm">
                                            <User className="w-4 h-4 text-primary-600 dark:text-gray-300" />
                                        </div>
                                        <div className="hidden sm:flex flex-col items-start text-left">
                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-200 leading-tight">
                                                {role === 'ROLE_STAFF' ? 'Educator' : 'Student'}
                                            </span>
                                            <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest leading-none">
                                                View Profile
                                            </span>
                                        </div>
                                    </button>

                                    {showProfileMenu && (
                                        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                                            <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                                                <p className="text-sm font-black text-gray-900 dark:text-gray-50">Account Summary</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{role === 'ROLE_STAFF' ? 'Staff Level Access' : 'Student Access'}</p>
                                            </div>
                                            <div className="p-2">
                                                <button 
                                                    onClick={() => { setShowProfileMenu(false); navigate(`/${role === 'ROLE_STAFF' ? 'staff' : 'student'}?tab=profile`); }} 
                                                    className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-colors flex items-center"
                                                >
                                                    <User className="w-4 h-4 mr-3 text-gray-400" /> Profile Details
                                                </button>
                                                <button 
                                                    onClick={() => { setShowProfileMenu(false); logout(); }} 
                                                    className="w-full text-left px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors flex items-center"
                                                >
                                                    <LogOut className="w-4 h-4 mr-3" /> Logout
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center space-x-2 pl-3 border-l border-gray-100 dark:border-gray-800">
                                <Link
                                    to="/login"
                                    className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-300 dark:text-gray-400 dark:text-gray-500 hover:text-primary-600 transition-colors"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/register"
                                    className="px-4 py-2 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow-lg shadow-primary-500/20 transition-all active:scale-95"
                                >
                                    Join Now
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;

