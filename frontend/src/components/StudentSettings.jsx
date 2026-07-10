import { useState, useEffect } from 'react';
import { Shield, Key, CheckCircle, AlertCircle, Mail, Trash2, User, Sliders, Bell, Volume2, Sun, Moon, HelpCircle, Search, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const StudentSettings = () => {
    const { logout } = useAuth();
    
    // UI state
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'account' | 'preferences' | 'help'
    
    // User Profile info
    const [profile, setProfile] = useState({
        name: '',
        batch: '',
        year: '',
        profilePicture: '',
        email: ''
    });
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    
    // Password state
    const [passwords, setPasswords] = useState({
        newPassword: '',
        confirmPassword: ''
    });
    const [savingPassword, setSavingPassword] = useState(false);
    
    // Email state
    const [newEmail, setNewEmail] = useState('');
    const [savingEmail, setSavingEmail] = useState(false);
    
    // Delete Account state
    const [deleting, setDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    
    // Preferences (saved locally)
    const [prefs, setPrefs] = useState({
        theme: 'classic-light',
        emailAlerts: true,
        weeklyDigest: false,
        soundEffects: true
    });

    const [message, setMessage] = useState({ type: '', text: '' }); // type: 'success' | 'error'

    // FAQ Search & Accordion
    const [faqSearch, setFaqSearch] = useState('');
    const [activeFaq, setActiveFaq] = useState(null);

    // Support Form State
    const [supportTicket, setSupportTicket] = useState({ subject: '', message: '' });
    const [submittingTicket, setSubmittingTicket] = useState(false);

    // Avatar Presets
    const avatarPresets = [
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Jack',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Buster',
        'https://api.dicebear.com/7.x/adventurer/svg?seed=Mimi'
    ];

    // Theme Configs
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

    // Help Center FAQs
    const faqs = [
        {
            q: "How do I join a classroom?",
            a: "You can join a classroom using the unique 6-digit Classroom Code provided by your instructor. Click on 'Join Classroom' in the Classrooms library page and enter the code."
        },
        {
            q: "How are leaderboard rankings calculated?",
            a: "Leaderboard rankings are calculated based on your average exam scores inside that classroom. High scores combined with consistent attempts will raise your rank."
        },
        {
            q: "Where can I find study notes uploaded by my teachers?",
            a: "Go to your Classrooms, click 'Continue Learning' on your class, and navigate to the 'Study Notes' tab to view, download, preview, and chat with the AI Tutor about your materials."
        },
        {
            q: "How does the AI Tutor Chat work?",
            a: "Under the 'Study Notes' tab, click the chat bubble icon on any material to start a personalized conversation with our AI Tutor regarding that specific document."
        }
    ];

    useEffect(() => {
        fetchProfile();
        
        // Load configurations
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

    const fetchProfile = async () => {
        setLoadingProfile(true);
        try {
            const res = await api.get('/student/me');
            setProfile({
                name: res.data.name || '',
                batch: res.data.batch || '',
                year: res.data.year || '',
                profilePicture: res.data.profilePicture || avatarPresets[0],
                email: res.data.email || ''
            });
        } catch (err) {
            console.error("Failed to load profile", err);
            toast.error("Failed to load student profile");
        } finally {
            setLoadingProfile(false);
        }
    };

    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            const res = await api.post('/student/complete-profile', {
                name: profile.name,
                batch: profile.batch,
                year: profile.year,
                profilePicture: profile.profilePicture
            });
            setProfile(prev => ({ ...prev, ...res.data }));
            toast.success("Profile updated successfully!");
            window.dispatchEvent(new Event('profileUpdated'));
        } catch (err) {
            console.error(err);
            toast.error("Failed to update profile information");
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (passwords.newPassword !== passwords.confirmPassword) {
            showMessage('error', 'Passwords do not match!');
            return;
        }

        if (passwords.newPassword.length < 6) {
            showMessage('error', 'Password must be at least 6 characters long.');
            return;
        }

        setSavingPassword(true);
        try {
            await api.post('/student/change-password', { newPassword: passwords.newPassword });
            toast.success("Password successfully updated!");
            setPasswords({ newPassword: '', confirmPassword: '' });
        } catch (err) {
            console.error('Failed to change password', err);
            showMessage('error', 'Failed to update password. Please try again.');
        } finally {
            setSavingPassword(false);
        }
    };

    const handleEmailChange = async (e) => {
        e.preventDefault();
        setSavingEmail(true);
        try {
            await api.post('/student/change-email', { newEmail });
            toast.success("Email successfully updated! Logging out...");
            setNewEmail('');
            setTimeout(() => logout(), 2000);
        } catch (err) {
            console.error('Failed to update email', err);
            const msg = err.response?.data || 'Failed to update email. It may already be in use.';
            showMessage('error', typeof msg === 'string' ? msg : 'Error updating email');
        } finally {
            setSavingEmail(false);
        }
    };

    const handleDeleteAccount = async () => {
        setDeleting(true);
        try {
            await api.delete('/student/delete-account');
            logout();
        } catch (err) {
            console.error('Failed to delete account', err);
            toast.error("Failed to delete account. Please contact system support.");
            setDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    const applyTheme = (themeId) => {
        const theme = themesList.find(t => t.id === themeId) || themesList[0];
        setPrefs(prev => ({ ...prev, theme: themeId }));
        localStorage.setItem('app-theme', themeId);

        // Remove all previous custom theme classes
        const classesToRemove = themesList.map(t => `theme-${t.id}`).filter(c => c !== 'theme-classic-light' && c !== 'theme-classic-dark');
        classesToRemove.forEach(c => document.documentElement.classList.remove(c));

        // Toggle Dark mode class
        if (theme.isDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            document.documentElement.setAttribute('data-theme', 'light');
        }

        // Add new custom theme class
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

    // Filter FAQs based on search
    const filteredFaqs = faqs.filter(faq => 
        faq.q.toLowerCase().includes(faqSearch.toLowerCase()) || 
        faq.a.toLowerCase().includes(faqSearch.toLowerCase())
    );

    if (loadingProfile) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            
            {message.text && (
                <div className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center shadow-sm animate-in slide-in-from-top duration-300 ${
                    message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
                }`}>
                    {message.type === 'success' ? <CheckCircle className="w-4 h-4 mr-2 shrink-0" /> : <AlertCircle className="w-4 h-4 mr-2 shrink-0" />}
                    {message.text}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                
                {/* Left Side: Settings Tabs Sidebar */}
                <div className="md:col-span-1 space-y-2">
                    {[
                        { id: 'profile', label: 'Edit Profile', icon: User },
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

                {/* Right Side: Tab Contents */}
                <div className="md:col-span-3">
                    <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-8 shadow-sm space-y-6">
                        
                        {/* TAB 1: EDIT PROFILE */}
                        {activeTab === 'profile' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">Profile Details</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Configure your personal information.</p>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    {/* Left Form */}
                                    <form onSubmit={handleProfileUpdate} className="lg:col-span-2 space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Full Name</label>
                                            <input
                                                type="text"
                                                required
                                                value={profile.name}
                                                onChange={e => setProfile({...profile, name: e.target.value})}
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-755 dark:text-gray-200"
                                                placeholder="Enter full name"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Batch / Cohort</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={profile.batch}
                                                    onChange={e => setProfile({...profile, batch: e.target.value})}
                                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-755 dark:text-gray-200"
                                                    placeholder="e.g. Computer Science"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Year of Study</label>
                                                <select
                                                    required
                                                    value={profile.year}
                                                    onChange={e => setProfile({...profile, year: e.target.value})}
                                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
                                                >
                                                    <option value="" disabled>Select</option>
                                                    <option value="1">1st Year</option>
                                                    <option value="2">2nd Year</option>
                                                    <option value="3">3rd Year</option>
                                                    <option value="4">4th Year</option>
                                                </select>
                                            </div>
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

                                    {/* Profile Preview Card */}
                                    <div className="lg:col-span-1 flex flex-col items-center justify-center p-6 bg-gray-50/20 dark:bg-gray-800/40 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 text-center">
                                        <div className="relative mb-4">
                                            <div className="absolute inset-0 bg-emerald-500 rounded-full blur-md opacity-25 animate-pulse"></div>
                                            <div className="relative w-24 h-24 rounded-full border-4 border-white dark:border-gray-900 shadow-lg bg-gradient-to-tr from-emerald-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center">
                                                <User className="w-10 h-10 text-emerald-600 dark:text-emerald-450" />
                                            </div>
                                        </div>
                                        <h4 className="text-sm font-black text-gray-900 dark:text-gray-100 leading-tight">{profile.name || 'Your Name'}</h4>
                                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-0.5 rounded-full border border-emerald-100/30 mt-2">
                                            Student Portal
                                        </span>
                                        <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-400 space-y-0.5 mt-3">
                                            <p>{profile.email}</p>
                                            {profile.batch && <p>{profile.batch} {profile.year ? `• Year ${profile.year}` : ''}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: PREFERENCES (THEMES & NOTIFICATIONS) */}
                        {activeTab === 'preferences' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">System Preferences</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Configure layout color themes, notification alerts, and motivational audio cues.</p>
                                </div>

                                {/* Themes Selector */}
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
                                                        : 'border-gray-150 dark:border-gray-800 bg-gray-100/30 dark:bg-gray-850/40 hover:bg-gray-100/60 dark:hover:bg-gray-800'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between w-full">
                                                        <span className="text-xs font-black text-gray-800 dark:text-gray-200">{theme.name}</span>
                                                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${theme.isDark ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-600'}`}>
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

                                {/* Preference Switches */}
                                <div className="space-y-4">
                                    <h4 className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Notification & System Preferences</h4>
                                    
                                    {/* Email alerts */}
                                    <div className="flex items-center justify-between p-4 bg-gray-50/10 dark:bg-gray-800/30 rounded-2xl border border-gray-150 dark:border-gray-800">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/20 text-blue-500 rounded-xl">
                                                <Bell className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-gray-900 dark:text-gray-50">Email Notifications</h4>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Receive notifications when new exams are assigned by staff</p>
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

                                    {/* Weekly digest */}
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

                                    {/* Audio FX */}
                                    <div className="flex items-center justify-between p-4 bg-gray-50/10 dark:bg-gray-800/30 rounded-2xl border border-gray-150 dark:border-gray-800">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2.5 bg-green-50 dark:bg-green-950/20 text-green-600 rounded-xl">
                                                <Volume2 className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-gray-900 dark:text-gray-50">Audio Sound Cues</h4>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Play motivational audio cues when submitting exams successfully</p>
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

                        {/* TAB 3: HELP CENTER */}
                        {activeTab === 'help' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">Help Center & Support</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Search documentation, FAQs, and submit ticket requests to support staff.</p>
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

                        {/* TAB 4: ACCOUNT AND CREDENTIALS (HOSTS DELETE AND SIGNIN) */}
                        {activeTab === 'account' && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 dark:text-gray-50">Account & Authentication</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Manage passwords, credential mappings, and deletion settings.</p>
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
                                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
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
                                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-gray-700 dark:text-gray-200"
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
                                                <Trash2 className="w-4 h-4" /> Permanently Delete Student Account
                                            </h4>
                                            <p className="text-[11px] text-red-700 dark:text-red-400/70 leading-relaxed mt-2">
                                                Deleting your student account will permanently remove your registration details, all historical exam attempts, active classroom enrollments, grades, accumulated XP points, and achievements. This action cannot be undone.
                                            </p>

                                            <div className="mt-6 border-t border-red-100 dark:border-red-950/20 pt-4">
                                                {showDeleteConfirm ? (
                                                    <div className="space-y-4">
                                                        <p className="text-xs font-black text-red-900 dark:text-red-400">Are you absolutely sure you want to delete your account? All progress will be wiped.</p>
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
                                                                className="px-5 py-2.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-250 border rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-gray-50 transition-colors"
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

export default StudentSettings;
