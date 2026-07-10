import React, { useState, useEffect, useRef } from 'react';
import { 
    Video, Mic, MicOff, Camera, CameraOff, LogOut, MessageSquare, Sparkles, 
    Smile, Shield, Send, CheckCircle, Hand, AlertCircle, FileText, Link as LinkIcon, 
    Download, Play, Upload, HelpCircle, Loader2, Share2, StopCircle, RefreshCw, Star,
    Plus, Users
} from 'lucide-react';
import SockJS from 'sockjs-client';
import * as StompModule from 'stompjs/lib/stomp.js';
import api, { API_BASE_URL } from '../services/api';
import toast from 'react-hot-toast';

// Fallback logic for Stomp in Vite browser environment
const Stomp = StompModule.Stomp || StompModule.default?.Stomp || StompModule.default || StompModule;

export default function ClassMeetRoom({ meeting, userProfile, onLeave }) {
    const [renderError, setRenderError] = useState(null);
    const meetingId = meeting?.id;
    const isStaff = userProfile?.role === 'ROLE_STAFF';

    // UI controls
    const [camOn, setCamOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [screenSharing, setScreenSharing] = useState(false);
    
    // Panels & Drawers
    const [activePanel, setActivePanel] = useState(null); // 'chat' | 'ai' | 'materials' | 'participants'
    
    // Lists
    const [participants, setParticipants] = useState([]);
    const [chats, setChats] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [reactions, setReactions] = useState([]); // local floating reactions
    
    // Hand raising & Attendance states
    const [raisedHands, setRaisedHands] = useState(new Set()); // set of userNames
    const [attendanceEnabled, setAttendanceEnabled] = useState(meeting?.attendanceEnabled || false);
    const [attendanceMarked, setAttendanceMarked] = useState(false);
    
    // Chat & AI Assistant inputs
    const [chatInput, setChatInput] = useState('');
    const [aiInput, setAiInput] = useState('');
    const [aiHistory, setAiHistory] = useState([]);
    const [loadingAi, setLoadingAi] = useState(false);

    // Materials upload inputs
    const [materialTitle, setMaterialTitle] = useState('');
    const [materialLink, setMaterialLink] = useState('');
    const [materialFile, setMaterialFile] = useState(null);
    const [sharingMaterial, setSharingMaterial] = useState(false);
    
    // Recording states
    const [recording, setRecording] = useState(false);
    const [recDuration, setRecDuration] = useState(0);
    const recInterval = useRef(null);

    // WebSockets (STOMP) & WebRTC References
    const stompClientRef = useRef(null);
    const localStreamRef = useRef(null);
    const peerConnectionsRef = useRef({}); // userId -> RTCPeerConnection
    const localVideoRef = useRef(null);
    const [peersList, setPeersList] = useState([]); // list of peer metadata for video grid render

    // Mock peers simulation (for single browser tab demo)
    const [mockPeers, setMockPeers] = useState([]);

    useEffect(() => {
        if (!meetingId) {
            console.error("No meeting ID provided to ClassMeetRoom.");
            setRenderError(new Error("No meeting ID provided. Cannot join meet."));
            return;
        }

        let isMounted = true;

        const initialize = async () => {
            try {
                // 1. Get local stream first
                await initLocalStream();

                if (!isMounted) return;

                // 2. Track join in DB
                try {
                    await api.post(`/meetings/join/${meetingId}`);
                    await fetchMeetingDetails();
                } catch (err) {
                    console.error("Error joining meeting in DB:", err);
                }

                if (!isMounted) return;

                // 3. Connect WebSocket broker
                connectWebSocket();

                // 4. Load chat history & materials
                loadHistory();
            } catch (e) {
                console.error("Error in initialization:", e);
                if (isMounted) {
                    setRenderError(e);
                }
            }
        };

        initialize();

        // If staff and recording was left on, or let's clean it up
        return () => {
            isMounted = false;
            // Stop media streams
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(track => track.stop());
            }
            // Close peer connections
            Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
            // Disconnect STOMP
            if (stompClientRef.current) {
                try {
                    stompClientRef.current.disconnect();
                } catch (e) {
                    console.error("STOMP disconnect error:", e);
                }
            }
            // Stop recording timer
            if (recInterval.current) clearInterval(recInterval.current);

            // Track leave in DB
            api.post(`/meetings/leave/${meetingId}`)
                .catch(err => console.error("Error logging leave:", err));
        };
    }, [meetingId]);

    const initLocalStream = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
            localStreamRef.current = stream;
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.warn("Could not get camera/mic permissions, falling back to mock stream:", err);
            toast.error("Audio/Video input devices not found. Running in simulation mode.");
        }
    };

        const connectWebSocket = () => {
        try {
            const socket = new SockJS(`${API_BASE_URL}/ws`);
            if (!Stomp || typeof Stomp.over !== 'function') {
                throw new Error("Stomp client library is not loaded properly.");
            }
            const stompClient = Stomp.over(socket);
            stompClient.debug = null; // Suppress verbose stomp logs

            stompClient.connect({}, (frame) => {
                stompClientRef.current = stompClient;

                // Subscribe to meeting events
                stompClient.subscribe(`/topic/meeting/${meetingId}/chat`, (message) => {
                    const chat = JSON.parse(message.body);
                    setChats(prev => [...prev, chat]);
                });

                stompClient.subscribe(`/topic/meeting/${meetingId}/reaction`, (message) => {
                    const rx = JSON.parse(message.body);
                    triggerFloatingReaction(rx.reactionType, rx.userName);
                    if (rx.reactionType === 'RAISE_HAND') {
                        setRaisedHands(prev => {
                            const copy = new Set(prev);
                            copy.add(rx.userName);
                            return copy;
                        });
                    }
                });

                stompClient.subscribe(`/topic/meeting/${meetingId}/state`, (message) => {
                    const state = JSON.parse(message.body);
                    if (state.action === 'JOIN') {
                        toast.success(`${state.userName} joined the meeting!`);
                        
                        // Immediately add participant to local state if not present
                        setParticipants(prev => {
                            if (prev.some(p => p.userId === state.userId)) return prev;
                            return [...prev, {
                                id: state.userId,
                                userId: state.userId,
                                name: state.userName,
                                role: state.userRole,
                                connectionStatus: 'CONNECTED'
                            }];
                        });

                        // Refetch from database
                        setTimeout(fetchMeetingDetails, 1000);

                        // Initiate call if we are an existing user
                        if (state.userId !== userProfile?.id) {
                            initiateCall(state.userId);
                        }
                    } else if (state.action === 'LEAVE') {
                        toast.error(`${state.userName} left the meeting.`);
                        setParticipants(prev => prev.filter(p => p.userId !== state.userId));
                        
                        // Clean up WebRTC peer connection
                        if (peerConnectionsRef.current[state.userId]) {
                            peerConnectionsRef.current[state.userId].close();
                            delete peerConnectionsRef.current[state.userId];
                            setPeersList(prev => prev.filter(p => p.id !== state.userId));
                        }

                        setTimeout(fetchMeetingDetails, 1000);
                    } else if (state.action === 'END') {
                        toast.error("This meeting has been ended by the host.");
                        onLeave();
                    } else if (state.action === 'ATTENDANCE_ENABLED') {
                        setAttendanceEnabled(true);
                        toast("Attendance is now OPEN! Mark your attendance.", { icon: '📝' });
                    } else if (state.action === 'ATTENDANCE_DISABLED') {
                        setAttendanceEnabled(false);
                        toast.error("Attendance is now closed.");
                    } else if (state.action === 'MATERIAL') {
                        setMaterials(prev => [...prev, state.material]);
                        toast.success(`New note shared: ${state.material.title}`);
                    } else if (state.action === 'LOWER_HAND') {
                        setRaisedHands(prev => {
                            const copy = new Set(prev);
                            copy.delete(state.userName);
                            return copy;
                        });
                    }
                });

                // Subscribe to WebRTC signaling channel
                stompClient.subscribe(`/topic/meeting/${meetingId}/signal`, (message) => {
                    const data = JSON.parse(message.body);
                    // Prevent receiving our own signals
                    if (data.senderId === userProfile?.id) return;
                    handleSignalingData(data);
                });

                // Broadcast join status over websocket
                stompClient.send(`/app/meeting/${meetingId}/state`, {}, JSON.stringify({
                    action: 'JOIN',
                    userId: userProfile?.id,
                    userName: userProfile?.name || userProfile?.email,
                    userRole: userProfile?.role
                }));
            }, (err) => {
                console.error("STOMP connection error, retrying...", err);
                setTimeout(connectWebSocket, 5000);
            });
        } catch (e) {
            console.error("Error connecting WebSocket:", e);
            setRenderError(e);
        }
    };

    const initiateCall = async (peerId) => {
        try {
            console.log(`Initiating WebRTC offer to peer ${peerId}`);
            const pc = createPeerConnection(peerId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            
            if (stompClientRef.current) {
                stompClientRef.current.send(`/app/meeting/${meetingId}/signal`, {}, JSON.stringify({
                    senderId: userProfile.id,
                    receiverId: peerId,
                    type: 'offer',
                    sdp: offer.sdp
                }));
            }
        } catch (e) {
            console.error("Error initiating call to peer:", peerId, e);
        }
    };

    const handleSignalingData = async (data) => {
        const { senderId, receiverId, type, sdp, candidate } = data;

        // If the message is intended for a specific receiver and it's not us, ignore it.
        if (receiverId && receiverId !== userProfile?.id) return;

        let pc = peerConnectionsRef.current[senderId];

        if (type === 'offer') {
            if (!pc) {
                pc = createPeerConnection(senderId);
            }
            await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp }));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            if (stompClientRef.current) {
                stompClientRef.current.send(`/app/meeting/${meetingId}/signal`, {}, JSON.stringify({
                    senderId: userProfile.id,
                    receiverId: senderId,
                    type: 'answer',
                    sdp: answer.sdp
                }));
            }
        } else if (type === 'answer') {
            if (pc) {
                await pc.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp }));
            }
        } else if (type === 'candidate') {
            if (pc) {
                try {
                    await pc.addIceCandidate(new RTCIceCandidate(candidate));
                } catch (e) {
                    console.error("Error adding ice candidate:", e);
                }
            }
        }
    };

    const createPeerConnection = (peerId) => {
        const pc = new RTCPeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });

        pc.onicecandidate = (event) => {
            if (event.candidate && stompClientRef.current) {
                stompClientRef.current.send(`/app/meeting/${meetingId}/signal`, {}, JSON.stringify({
                    senderId: userProfile.id,
                    receiverId: peerId,
                    type: 'candidate',
                    candidate: event.candidate
                }));
            }
        };

        pc.ontrack = (event) => {
            setPeersList(prev => {
                const filtered = prev.filter(p => p.id !== peerId);
                return [...filtered, { id: peerId, name: `Peer ${peerId}`, stream: event.streams[0] }];
            });
        };

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                pc.addTrack(track, localStreamRef.current);
            });
        }

        peerConnectionsRef.current[peerId] = pc;
        return pc;
    };

    const fetchMeetingDetails = async () => {
        try {
            const res = await api.get(`/meetings/${meetingId}/participants`);
            setParticipants(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const loadHistory = async () => {
        try {
            const chatsRes = await api.get(`/meetings/${meetingId}/chats`);
            setChats(chatsRes.data);
            const matsRes = await api.get(`/meetings/${meetingId}/materials`);
            setMaterials(matsRes.data);
        } catch (err) {
            console.error(err);
        }
    };

    // Camera & Mic toggles
    const toggleCam = () => {
        setCamOn(!camOn);
        if (localStreamRef.current) {
            localStreamRef.current.getVideoTracks().forEach(track => {
                track.enabled = !camOn;
            });
        }
    };

    const toggleMic = () => {
        setMicOn(!micOn);
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !micOn;
            });
        }
    };

    const toggleScreenShare = async () => {
        try {
            if (!screenSharing) {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = screenStream;
                }
                screenStream.getVideoTracks()[0].onended = () => {
                    setScreenSharing(false);
                    if (localStreamRef.current && localVideoRef.current) {
                        localVideoRef.current.srcObject = localStreamRef.current;
                    }
                };
                setScreenSharing(true);
            } else {
                setScreenSharing(false);
                if (localStreamRef.current && localVideoRef.current) {
                    localVideoRef.current.srcObject = localStreamRef.current;
                }
            }
        } catch (err) {
            console.error("Screen sharing cancelled", err);
        }
    };

    // Reactions
    const sendReaction = (type) => {
        if (!stompClientRef.current) return;
        stompClientRef.current.send(`/app/meeting/${meetingId}/reaction`, {}, JSON.stringify({
            userId: userProfile.id,
            userName: userProfile.name || userProfile.email,
            reactionType: type
        }));
    };

    const triggerFloatingReaction = (type, sender) => {
        const id = Date.now() + Math.random();
        const emojis = {
            RAISE_HAND: '✋',
            CLAP: '👏',
            THUMBS_UP: '👍',
            CONGRATS: '🎉',
            HEART: '❤️',
            SMILE: '😊',
            THINKING: '🤔'
        };

        const newRx = {
            id,
            emoji: emojis[type] || '❓',
            sender,
            left: 10 + Math.random() * 80 // random horizontal position (percentage)
        };

        setReactions(prev => [...prev, newRx]);

        // Auto remove reaction after 3 seconds
        setTimeout(() => {
            setReactions(prev => prev.filter(r => r.id !== id));
        }, 3000);
    };

    // Attendance mark/enable
    const handleToggleAttendance = async () => {
        try {
            if (!attendanceEnabled) {
                await api.post(`/attendance/enable/${meetingId}`);
                if (stompClientRef.current) {
                    stompClientRef.current.send(`/app/meeting/${meetingId}/state`, {}, JSON.stringify({
                        action: 'ATTENDANCE_ENABLED'
                    }));
                }
                setAttendanceEnabled(true);
                toast.success("Attendance checking enabled!");
            } else {
                await api.post(`/attendance/disable/${meetingId}`);
                if (stompClientRef.current) {
                    stompClientRef.current.send(`/app/meeting/${meetingId}/state`, {}, JSON.stringify({
                        action: 'ATTENDANCE_DISABLED'
                    }));
                }
                setAttendanceEnabled(false);
                toast.success("Attendance checking disabled.");
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to toggle attendance.");
        }
    };

    const handleMarkAttendance = async () => {
        try {
            await api.post(`/attendance/mark/${meetingId}`);
            setAttendanceMarked(true);
            toast.success("Attendance marked successfully!");
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to mark attendance.");
        }
    };

    const handleEndMeeting = async () => {
        if (window.confirm("Are you sure you want to end this meeting for everyone?")) {
            try {
                await api.post(`/meetings/end/${meetingId}`);
                toast.success("Meeting ended for everyone.");
                onLeave();
            } catch (err) {
                console.error("Error ending meeting:", err);
                toast.error("Failed to end meeting.");
            }
        }
    };

    // Send Chat
    const handleSendChat = (e) => {
        e.preventDefault();
        if (!chatInput.trim() || !stompClientRef.current) return;

        stompClientRef.current.send(`/app/meeting/${meetingId}/chat`, {}, JSON.stringify({
            userId: userProfile.id,
            userName: userProfile.name || userProfile.email,
            userRole: isStaff ? 'STAFF' : 'STUDENT',
            message: chatInput
        }));

        setChatInput('');
    };

    // AI doubt clearing
    const handleAskAi = async (e) => {
        e.preventDefault();
        if (!aiInput.trim()) return;

        const userQ = aiInput;
        setAiInput('');
        setAiHistory(prev => [...prev, { role: 'user', content: userQ }]);
        setLoadingAi(true);

        try {
            const res = await api.post(`/meetings/${meetingId}/ai-doubt`, {
                question: userQ,
                history: aiHistory
            });
            setAiHistory(prev => [...prev, { role: 'model', content: res.data.answer }]);
        } catch (err) {
            console.error(err);
            toast.error("AI failed to answer.");
        } finally {
            setLoadingAi(false);
        }
    };

    // Share Material (Staff only)
    const handleShareMaterial = async (e) => {
        e.preventDefault();
        if (!materialTitle.trim()) {
            toast.error("Please provide a title.");
            return;
        }

        try {
            setSharingMaterial(true);
            let payload = {
                title: materialTitle,
                type: materialLink ? 'LINK' : 'FILE',
                linkUrl: materialLink
            };

            // If a file is selected, upload it first
            if (materialFile) {
                const formData = new FormData();
                formData.append('file', materialFile);
                formData.append('classroomId', meeting.classroomId); // auto saves to notes too

                const uploadRes = await api.post('/materials/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                payload.fileUrl = uploadRes.data.fileName;
                payload.type = 'FILE';
            }

            const res = await api.post(`/meetings/${meetingId}/materials`, payload);
            
            // Send WebSocket state broadcast
            if (stompClientRef.current) {
                stompClientRef.current.send(`/app/meeting/${meetingId}/state`, {}, JSON.stringify({
                    action: 'MATERIAL',
                    material: res.data
                }));
            }

            toast.success("Material shared successfully!");
            setMaterialTitle('');
            setMaterialLink('');
            setMaterialFile(null);
        } catch (err) {
            console.error(err);
            toast.error("Failed to share material.");
        } finally {
            setSharingMaterial(false);
        }
    };

    const handleDownloadMaterial = (fileName) => {
        window.open(`${API_BASE_URL}/api/materials/${fileName}`, '_blank');
    };

    // Recording Toggle
    const handleToggleRecording = async () => {
        if (!recording) {
            setRecording(true);
            setRecDuration(0);
            recInterval.current = setInterval(() => {
                setRecDuration(prev => prev + 1);
            }, 1000);
            toast.success("Meeting recording started.");
        } else {
            setRecording(false);
            clearInterval(recInterval.current);
            toast.success("Recording stopped. Saving metadata...");
            
            try {
                // Save simulated recording details
                await api.post(`/meetings/${meetingId}/recording`, {
                    recordingUrl: "https://www.w3schools.com/html/mov_bbb.mp4", // mock URL for replay
                    duration: recDuration
                });
                toast.success("Recording successfully saved to classroom.");
            } catch (err) {
                console.error(err);
                toast.error("Failed to save recording metadata.");
            }
        }
    };

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return [
            h > 0 ? String(h).padStart(2, '0') : null,
            String(m).padStart(2, '0'),
            String(s).padStart(2, '0')
        ].filter(Boolean).join(':');
    };

    // Add Mock student peers (to make UI alive in development testing)
    const addMockPeer = () => {
        const mockNames = ["Alex Smith", "Emma Watson", "Liam Neeson", "Sophia Loren", "David Beckham"];
        const randomName = mockNames[Math.floor(Math.random() * mockNames.length)];
        const id = Math.floor(Math.random() * 100000);

        setMockPeers(prev => [
            ...prev,
            { id, name: randomName, isMuted: Math.random() > 0.5, camOff: Math.random() > 0.5 }
        ]);
        toast(`Mock student ${randomName} joined the room.`);
    };

    const lowerStudentHand = (userName) => {
        if (stompClientRef.current) {
            stompClientRef.current.send(`/app/meeting/${meetingId}/state`, {}, JSON.stringify({
                action: 'LOWER_HAND',
                userName
            }));
        }
    };

    // Render local initials placeholder when camera is off
    const getInitials = (name) => {
        if (!name) return 'U';
        return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    };

    if (renderError) {
        return (
            <div className="fixed inset-0 z-50 bg-gray-950 text-white flex flex-col items-center justify-center p-6 text-center">
                <div className="bg-gray-900 border border-red-500/20 p-8 rounded-[2rem] max-w-lg w-full shadow-2xl">
                    <h2 className="text-lg font-black text-red-500 mb-2 uppercase tracking-wide">ClassMeet Load Error</h2>
                    <p className="text-xs text-gray-400 mb-6">We encountered an issue initializing the classroom meeting connection.</p>
                    <pre className="bg-gray-950 p-4 rounded-xl text-[10px] font-mono text-left overflow-auto max-h-48 text-red-400/80 border border-gray-800 leading-relaxed select-text">{renderError.stack || renderError.message}</pre>
                    <button 
                        onClick={onLeave} 
                        className="mt-6 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-red-650/10 transition-all active:scale-95"
                    >
                        Leave Meeting
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 bg-gray-950 text-white flex flex-col font-sans select-none overflow-hidden">
            
            {/* Reactions floating overlay */}
            <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
                {reactions.map((rx) => (
                    <div 
                        key={rx.id} 
                        className="absolute bottom-20 animate-bounce flex flex-col items-center" 
                        style={{
                            left: `${rx.left}%`,
                            animationName: 'floatUp',
                            animationDuration: '3s',
                            animationTimingFunction: 'ease-out',
                            animationFillMode: 'forwards'
                        }}
                    >
                        <div className="bg-emerald-600/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-full mb-1 shadow-md">
                            {rx.sender}
                        </div>
                        <span className="text-4xl">{rx.emoji}</span>
                    </div>
                ))}
            </div>

            {/* Header Toolbar */}
            <div className="h-16 px-6 bg-gray-900/60 backdrop-blur-md border-b border-gray-800 flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                    <div className="h-2.5 w-2.5 bg-red-600 rounded-full animate-ping" />
                    <div>
                        <h2 className="text-sm font-black tracking-tight">{meeting.meetingName}</h2>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{meeting.subject} Class Meet</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* Recording indicator */}
                    {recording && (
                        <div className="bg-red-950/40 border border-red-500/30 text-red-500 text-[10px] font-black px-3 py-1 rounded-xl flex items-center gap-1.5 animate-pulse">
                            <span className="w-2 h-2 bg-red-500 rounded-full" />
                            <span>REC {formatTime(recDuration)}</span>
                        </div>
                    )}

                    {/* Attendance Alert for Student */}
                    {attendanceEnabled && !isStaff && !attendanceMarked && (
                        <button
                            onClick={handleMarkAttendance}
                            className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl shadow-lg shadow-amber-600/10 flex items-center gap-1.5 animate-bounce"
                        >
                            <CheckCircle className="w-3.5 h-3.5" /> Mark Attendance
                        </button>
                    )}

                    {attendanceMarked && !isStaff && (
                        <span className="bg-emerald-950/40 border border-emerald-500/25 text-emerald-500 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl">
                            Attendance Marked ✓
                        </span>
                    )}

                    {/* Quick debug button */}
                    <button 
                        onClick={addMockPeer}
                        className="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 text-[9px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                        title="Simulate student joining"
                    >
                        <Plus className="w-3 h-3" /> Mock Student
                    </button>
                </div>
            </div>

            {/* Main Area */}
            <div className="flex-1 flex overflow-hidden">
                
                {/* Video / Screen Grid */}
                <div className="flex-1 p-6 flex flex-col justify-center items-center relative bg-gray-950 overflow-y-auto">
                    <div className="w-full max-w-6xl h-full flex flex-col justify-center">
                        <div className={`grid gap-4 w-full h-full p-2 max-h-[85vh] ${
                            (peersList.length + mockPeers.length + 1) === 1 ? 'grid-cols-1' :
                            (peersList.length + mockPeers.length + 1) <= 2 ? 'grid-cols-1 md:grid-cols-2' :
                            (peersList.length + mockPeers.length + 1) <= 4 ? 'grid-cols-2' :
                            'grid-cols-2 lg:grid-cols-3'
                        }`}>
                            
                            {/* Local Video Card */}
                            <div className="relative bg-gray-900 rounded-3xl overflow-hidden border border-gray-800 shadow-xl flex items-center justify-center aspect-video group">
                                {camOn ? (
                                    <video 
                                        ref={localVideoRef} 
                                        autoPlay 
                                        muted 
                                        playsInline 
                                        className="w-full h-full object-cover transform -scale-x-100"
                                    />
                                ) : (
                                    <div className="w-20 h-20 rounded-full bg-emerald-600 flex items-center justify-center text-2xl font-black shadow-lg">
                                        {getInitials(userProfile.name || userProfile.email)}
                                    </div>
                                )}
                                <div className="absolute bottom-4 left-4 bg-gray-950/60 backdrop-blur px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-white/5">
                                    <span>{userProfile.name || userProfile.email} (You)</span>
                                    {isStaff && <Shield className="w-3 h-3 text-emerald-400" />}
                                    {!micOn && <MicOff className="w-3 h-3 text-red-500" />}
                                </div>
                            </div>

                            {/* Active Peer Video Connections */}
                            {peersList.map((peer) => {
                                const participant = participants.find(p => p.userId === peer.id);
                                const displayName = participant?.name || peer.name || `User ${peer.id}`;
                                return (
                                    <div key={peer.id} className="relative bg-gray-900 rounded-3xl overflow-hidden border border-gray-800 shadow-xl flex items-center justify-center aspect-video">
                                        <video 
                                            autoPlay 
                                            playsInline 
                                            ref={(el) => { if(el && peer.stream) el.srcObject = peer.stream; }}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute bottom-4 left-4 bg-gray-950/60 backdrop-blur px-3 py-1.5 rounded-xl text-xs font-bold border border-white/5">
                                            {displayName}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Mock Simulated Peers */}
                            {mockPeers.map((peer) => (
                                <div key={peer.id} className={`relative bg-gray-900 rounded-3xl overflow-hidden shadow-xl flex items-center justify-center aspect-video border ${raisedHands.has(peer.name) ? 'border-amber-500 ring-2 ring-amber-500' : 'border-gray-800'}`}>
                                    {peer.camOff ? (
                                        <div className="w-16 h-16 rounded-full bg-gray-800 text-white flex items-center justify-center text-xl font-bold border border-gray-700 shadow-inner">
                                            {getInitials(peer.name)}
                                        </div>
                                    ) : (
                                        /* Mock static canvas video simulation */
                                        <div className="w-full h-full bg-gradient-to-tr from-gray-900 to-emerald-950/30 flex flex-col items-center justify-center p-4">
                                            <div className="w-14 h-14 rounded-full bg-indigo-600/90 text-white flex items-center justify-center text-lg font-bold shadow-lg border border-white/10 animate-pulse">
                                                {getInitials(peer.name)}
                                            </div>
                                            <span className="text-[10px] text-gray-400 mt-2 font-semibold">Streaming Active</span>
                                        </div>
                                    )}

                                    {/* Raised hand indicator on grid */}
                                    {raisedHands.has(peer.name) && (
                                        <div className="absolute top-4 right-4 bg-amber-500 text-white p-1.5 rounded-xl animate-bounce shadow-lg">
                                            <Hand className="w-4 h-4" />
                                        </div>
                                    )}

                                    <div className="absolute bottom-4 left-4 bg-gray-950/60 backdrop-blur px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-white/5">
                                        <span>{peer.name}</span>
                                        {peer.isMuted && <MicOff className="w-3 h-3 text-red-500" />}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Drawer Panels */}
                {activePanel && (
                    <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col z-10 animate-in slide-in-from-right duration-250">
                        
                        {/* PANEL CHAT */}
                        {activePanel === 'chat' && (
                            <>
                                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                                    <h3 className="text-sm font-black uppercase tracking-wider">Classroom Chat</h3>
                                    <button onClick={() => setActivePanel(null)} className="text-gray-400 hover:text-white text-xs font-bold">Close</button>
                                </div>
                                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                                    {chats.map((c, idx) => {
                                        const isMe = c.userId === userProfile.id;
                                        return (
                                            <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                                <span className="text-[9px] text-gray-500 mb-0.5 font-bold uppercase tracking-wider">
                                                    {c.userName} ({c.userRole === 'STAFF' ? 'Educator' : 'Student'})
                                                </span>
                                                <div className={`p-3 rounded-2xl max-w-[90%] text-xs ${
                                                    isMe ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-gray-800 text-gray-200 rounded-tl-none'
                                                }`}>
                                                    {c.message}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {chats.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center text-gray-500 py-12">
                                            <MessageSquare className="w-8 h-8 mb-2 opacity-50" />
                                            <span className="text-[10px] font-bold uppercase tracking-widest">No messages yet</span>
                                        </div>
                                    )}
                                </div>
                                <form onSubmit={handleSendChat} className="p-4 border-t border-gray-800 flex gap-2">
                                    <input
                                        type="text"
                                        required
                                        className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500 outline-none placeholder-gray-500"
                                        placeholder="Send to class..."
                                        value={chatInput}
                                        onChange={e => setChatInput(e.target.value)}
                                    />
                                    <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 p-2 rounded-xl text-white">
                                        <Send className="w-4 h-4" />
                                    </button>
                                </form>
                            </>
                        )}

                        {/* PANEL AI DOUBT ASSISTANT */}
                        {activePanel === 'ai' && (
                            <>
                                <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gradient-to-r from-gray-900 to-indigo-950/20">
                                    <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-1">
                                        <Sparkles className="w-4 h-4 text-indigo-400" /> AI Doubt Assistant
                                    </h3>
                                    <button onClick={() => setActivePanel(null)} className="text-gray-400 hover:text-white text-xs font-bold">Close</button>
                                </div>
                                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                                    <div className="bg-indigo-950/20 border border-indigo-900/30 p-3 rounded-2xl text-[10px] text-indigo-300 font-semibold leading-relaxed">
                                        💡 ask conceptual or code queries. Gemini generates answers in real-time.
                                    </div>
                                    
                                    {aiHistory.map((msg, idx) => (
                                        <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                            <span className="text-[9px] text-gray-550 mb-0.5 font-bold uppercase tracking-wider">
                                                {msg.role === 'user' ? 'You' : 'Gemini AI'}
                                            </span>
                                            <div className={`p-3 rounded-2xl max-w-[95%] text-xs whitespace-pre-line leading-relaxed ${
                                                msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-850 text-gray-250 border border-gray-800 rounded-tl-none font-sans'
                                            }`}>
                                                {msg.content}
                                            </div>
                                        </div>
                                    ))}
                                    
                                    {loadingAi && (
                                        <div className="flex items-center gap-2 text-xs text-indigo-400 font-bold p-3">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Gemini thinking...</span>
                                        </div>
                                    )}
                                </div>
                                <form onSubmit={handleAskAi} className="p-4 border-t border-gray-800 flex gap-2">
                                    <input
                                        type="text"
                                        required
                                        className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none placeholder-gray-500"
                                        placeholder="Explain polymorphism..."
                                        value={aiInput}
                                        onChange={e => setAiInput(e.target.value)}
                                    />
                                    <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 p-2 rounded-xl text-white">
                                        <Send className="w-4 h-4" />
                                    </button>
                                </form>
                            </>
                        )}

                        {/* PANEL MATERIALS */}
                        {activePanel === 'materials' && (
                            <>
                                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                                    <h3 className="text-sm font-black uppercase tracking-wider">Meeting Materials</h3>
                                    <button onClick={() => setActivePanel(null)} className="text-gray-400 hover:text-white text-xs font-bold">Close</button>
                                </div>
                                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                                    {/* Staff Share form */}
                                    {isStaff && (
                                        <form onSubmit={handleShareMaterial} className="bg-gray-955 p-3 rounded-2xl border border-gray-800 space-y-3">
                                            <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-500">Share Resource</h4>
                                            
                                            <input
                                                type="text"
                                                required
                                                placeholder="Material Title"
                                                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                                                value={materialTitle}
                                                onChange={e => setMaterialTitle(e.target.value)}
                                            />
                                            
                                            <input
                                                type="text"
                                                placeholder="YouTube/URL Link (Optional)"
                                                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                                                value={materialLink}
                                                onChange={e => setMaterialLink(e.target.value)}
                                            />

                                            <div className="flex flex-col gap-1.5">
                                                <span className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">Or upload PDF Note</span>
                                                <input
                                                    type="file"
                                                    accept=".pdf,.png,.jpg,.jpeg,.zip"
                                                    className="text-[10px] text-gray-400 file:bg-gray-800 file:border-none file:text-white file:px-2.5 file:py-1 file:rounded file:text-[9px] file:font-bold hover:file:bg-gray-700"
                                                    onChange={e => setMaterialFile(e.target.files[0])}
                                                />
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={sharingMaterial}
                                                className="w-full bg-emerald-600 hover:bg-emerald-700 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest text-white shadow flex items-center justify-center gap-1"
                                            >
                                                {sharingMaterial ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                                Share Now
                                            </button>
                                        </form>
                                    )}

                                    {/* Material List */}
                                    <div className="space-y-3">
                                        <h4 className="text-[10px] font-black uppercase tracking-wider text-gray-400">Shared Links & Files</h4>
                                        {materials.map((m) => (
                                            <div key={m.id} className="p-3 bg-gray-850 rounded-xl border border-gray-800 flex items-center justify-between gap-2">
                                                <div className="min-w-0 flex items-center gap-2">
                                                    {m.type === 'LINK' ? (
                                                        <LinkIcon className="w-4 h-4 text-blue-400 flex-shrink-0" />
                                                    ) : (
                                                        <FileText className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                                    )}
                                                    <div className="truncate">
                                                        <p className="text-xs font-bold truncate">{m.title}</p>
                                                        <p className="text-[8px] text-gray-500 uppercase mt-0.5 tracking-wider">Shared by {m.uploadedBy}</p>
                                                    </div>
                                                </div>
                                                
                                                {m.type === 'LINK' ? (
                                                    <a
                                                        href={m.linkUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1 bg-gray-800 hover:bg-gray-700 rounded text-blue-400"
                                                    >
                                                        <Play className="w-3.5 h-3.5" />
                                                    </a>
                                                ) : (
                                                    <button
                                                        onClick={() => handleDownloadMaterial(m.fileUrl)}
                                                        className="p-1 bg-gray-800 hover:bg-gray-700 rounded text-emerald-400"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                        {materials.length === 0 && (
                                            <div className="text-center py-8 text-gray-500 text-[10px] font-bold uppercase tracking-widest">No resources shared</div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* PANEL PARTICIPANTS */}
                        {activePanel === 'participants' && (
                            <>
                                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                                    <h3 className="text-sm font-black uppercase tracking-wider">Participants ({participants.length + mockPeers.length + 1})</h3>
                                    <button onClick={() => setActivePanel(null)} className="text-gray-400 hover:text-white text-xs font-bold">Close</button>
                                </div>
                                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                                    <div className="space-y-3">
                                        <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-500">Live Hand Raises</h4>
                                        {[...raisedHands].map((name, idx) => (
                                            <div key={idx} className="flex justify-between items-center bg-amber-950/30 border border-amber-500/20 p-2.5 rounded-xl">
                                                <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                                                    <Hand className="w-3.5 h-3.5 animate-bounce" /> {name}
                                                </span>
                                                {isStaff && (
                                                    <button
                                                        onClick={() => lowerStudentHand(name)}
                                                        className="text-[9px] bg-amber-600/30 hover:bg-amber-600 text-white px-2 py-1 rounded"
                                                    >
                                                        Lower
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                        {raisedHands.size === 0 && (
                                            <p className="text-[9px] text-gray-500 font-bold uppercase text-center py-2">No raised hands</p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-[10px] font-black uppercase tracking-wider text-gray-400">Class List</h4>
                                        
                                        {/* You */}
                                        <div className="flex justify-between items-center p-2 rounded hover:bg-gray-850">
                                            <span className="text-xs font-semibold">{userProfile.name || userProfile.email} (You)</span>
                                            <span className="text-[9px] text-gray-500 uppercase font-black">{isStaff ? 'Staff' : 'Student'}</span>
                                        </div>

                                        {/* Real participants from database */}
                                        {participants.filter(p => p.userId !== userProfile.id).map((p) => (
                                            <div key={p.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-850">
                                                <span className="text-xs font-semibold">{p.name}</span>
                                                <span className="text-[9px] text-gray-500 uppercase font-black">{p.role}</span>
                                            </div>
                                        ))}

                                        {/* Mock peers */}
                                        {mockPeers.map((p) => (
                                            <div key={p.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-850">
                                                <span className="text-xs font-semibold">{p.name}</span>
                                                <span className="text-[9px] text-gray-500 uppercase font-black">STUDENT</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                    </div>
                )}
            </div>

            {/* Bottom Actions Toolbar */}
            <div className="h-20 bg-gray-900 border-t border-gray-800 flex items-center justify-between px-8 z-10">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-400 hidden sm:inline">Meetings Controls:</span>
                    <button
                        onClick={toggleMic}
                        className={`p-3.5 rounded-2xl shadow border transition-all ${
                            micOn 
                            ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200' 
                            : 'bg-red-600 border-red-500 hover:bg-red-700 text-white'
                        }`}
                        title={micOn ? "Mute Microphone" : "Unmute Microphone"}
                    >
                        {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                    </button>
                    <button
                        onClick={toggleCam}
                        className={`p-3.5 rounded-2xl shadow border transition-all ${
                            camOn 
                            ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200' 
                            : 'bg-red-600 border-red-500 hover:bg-red-700 text-white'
                        }`}
                        title={camOn ? "Stop Camera" : "Start Camera"}
                    >
                        {camOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
                    </button>
                    <button
                        onClick={toggleScreenShare}
                        className={`p-3.5 rounded-2xl border hover:bg-gray-700 text-gray-200 transition-all ${
                            screenSharing ? 'bg-emerald-600 border-emerald-500 hover:bg-emerald-700' : 'bg-gray-800 border-gray-700'
                        }`}
                        title="Share Screen"
                    >
                        <Share2 className="w-5 h-5" />
                    </button>
                    
                    {/* Hand Raise for Student */}
                    {!isStaff && (
                        <button
                            onClick={() => sendReaction('RAISE_HAND')}
                            className="p-3.5 rounded-2xl bg-gray-800 border border-gray-700 hover:bg-gray-700 text-gray-200 transition-all"
                            title="Raise Hand"
                        >
                            <Hand className="w-5 h-5" />
                        </button>
                    )}

                    {/* Staff Attendance Toggler */}
                    {isStaff && (
                        <button
                            onClick={handleToggleAttendance}
                            className={`p-3.5 rounded-2xl border transition-all ${
                                attendanceEnabled ? 'bg-amber-600 border-amber-500 hover:bg-amber-700' : 'bg-gray-800 border-gray-700 hover:bg-gray-700'
                            }`}
                            title={attendanceEnabled ? "Disable Attendance Checks" : "Open Student Attendance"}
                        >
                            <CheckCircle className="w-5 h-5 text-white" />
                        </button>
                    )}

                    {/* Staff Recording Controls */}
                    {isStaff && (
                        <button
                            onClick={handleToggleRecording}
                            className={`p-3.5 rounded-2xl border transition-all ${
                                recording ? 'bg-red-600 border-red-500 hover:bg-red-700 animate-pulse' : 'bg-gray-800 border-gray-700 hover:bg-gray-700'
                            }`}
                            title={recording ? "Stop Recording" : "Record Class"}
                        >
                            <StopCircle className="w-5 h-5 text-white" />
                        </button>
                    )}
                </div>

                {/* Emojis Reactions Toolbar */}
                <div className="hidden lg:flex items-center gap-1.5 bg-gray-950/80 border border-gray-800 px-4 py-2 rounded-2xl">
                    {['CLAP', 'THUMBS_UP', 'CONGRATS', 'HEART', 'SMILE', 'THINKING'].map(type => {
                        const emojis = { CLAP: '👏', THUMBS_UP: '👍', CONGRATS: '🎉', HEART: '❤️', SMILE: '😊', THINKING: '🤔' };
                        return (
                            <button
                                key={type}
                                onClick={() => sendReaction(type)}
                                className="text-xl hover:scale-125 transition-transform p-1"
                            >
                                {emojis[type]}
                            </button>
                        );
                    })}
                </div>

                {/* Drawers Toggle Panel */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActivePanel(activePanel === 'chat' ? null : 'chat')}
                        className={`p-3.5 rounded-2xl border hover:bg-gray-750 text-gray-200 transition-all ${
                            activePanel === 'chat' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-gray-800 border-gray-700'
                        }`}
                        title="Chat Panel"
                    >
                        <MessageSquare className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setActivePanel(activePanel === 'ai' ? null : 'ai')}
                        className={`p-3.5 rounded-2xl border hover:bg-gray-750 text-gray-200 transition-all ${
                            activePanel === 'ai' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-800 border-gray-700'
                        }`}
                        title="AI assistant"
                    >
                        <Sparkles className="w-5 h-5 text-indigo-400" />
                    </button>
                    <button
                        onClick={() => setActivePanel(activePanel === 'materials' ? null : 'materials')}
                        className={`p-3.5 rounded-2xl border hover:bg-gray-750 text-gray-200 transition-all ${
                            activePanel === 'materials' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-gray-800 border-gray-700'
                        }`}
                        title="Shared Resources"
                    >
                        <FileText className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setActivePanel(activePanel === 'participants' ? null : 'participants')}
                        className={`p-3.5 rounded-2xl border hover:bg-gray-750 text-gray-200 transition-all ${
                            activePanel === 'participants' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-gray-800 border-gray-700'
                        }`}
                        title="Participants list"
                    >
                        <Users className="w-5 h-5" />
                    </button>
                    
                    <button
                        onClick={onLeave}
                        className="p-3.5 bg-red-650 hover:bg-red-700 border border-red-500 text-white rounded-2xl transition-all hover:scale-105"
                        title="Leave Class Meet"
                    >
                        <LogOut className="w-5 h-5" />
                    </button>

                    {isStaff && (
                        <button
                            onClick={handleEndMeeting}
                            className="p-3.5 bg-red-700 hover:bg-red-800 border border-red-600 text-white rounded-2xl transition-all hover:scale-105 flex items-center gap-1.5"
                            title="End Class Meet for All"
                        >
                            <StopCircle className="w-5 h-5" />
                            <span className="text-xs font-black uppercase tracking-wider hidden md:inline">End Meet</span>
                        </button>
                    )}
                </div>

            </div>

            {/* Custom reaction floating animations keyframes */}
            <style>{`
                @keyframes floatUp {
                    0% {
                        transform: translateY(0) scale(0.6);
                        opacity: 0;
                    }
                    10% {
                        opacity: 1;
                        transform: translateY(-20px) scale(1.2);
                    }
                    90% {
                        opacity: 0.8;
                    }
                    100% {
                        transform: translateY(-400px) scale(0.8);
                        opacity: 0;
                    }
                }
            `}</style>
        </div>
    );
}
