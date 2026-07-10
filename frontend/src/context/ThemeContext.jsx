import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        // Check localStorage or device preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            return savedTheme;
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    useEffect(() => {
        const root = window.document.documentElement;
        const savedTheme = localStorage.getItem('app-theme') || (theme === 'dark' ? 'classic-dark' : 'classic-light');
        
        // Remove existing theme classes
        const themeClasses = ['theme-emerald-mint', 'theme-ocean-breeze', 'theme-cyber-midnight', 'theme-charcoal-violet', 'theme-charcoal-gold', 'theme-triber-light', 'theme-triber-dark'];
        themeClasses.forEach(c => root.classList.remove(c));

        if (theme === 'dark') {
            root.classList.add('dark');
            root.setAttribute('data-theme', 'dark');
        } else {
            root.classList.remove('dark');
            root.setAttribute('data-theme', 'light');
        }

        // Apply custom theme if configured
        if (savedTheme !== 'classic-light' && savedTheme !== 'classic-dark') {
            const mappedTheme = savedTheme === 'charcoal-gold' ? 'charcoal-violet' : savedTheme;
            root.setAttribute('data-theme', `theme-${mappedTheme}`);
            root.classList.add(`theme-${mappedTheme}`);
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => {
            const next = prev === 'dark' ? 'light' : 'dark';
            localStorage.setItem('app-theme', next === 'dark' ? 'classic-dark' : 'classic-light');
            return next;
        });
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
