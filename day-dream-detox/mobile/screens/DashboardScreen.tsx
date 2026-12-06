import React, { useState, useEffect, useRef } from "react";
import {
    View, Text, ScrollView, TouchableOpacity, Alert, Linking, Animated
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "../constants";
import { Smile, Target, TrendingUp, Lightbulb, Camera, Upload, LogOut, Music, ExternalLink } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Emotion-based Suggestions ────────────────────────────────────────────────
const EMOTION_SUGGESTIONS: Record<string, { title: string; desc: string; color: string }[]> = {
    happy: [
        { title: "Ride the Wave 🌊", desc: "Your positive mood is great for deep work. Try a 25-min focused session now.", color: "bg-green-50 border-green-100" },
        { title: "Share the Joy", desc: "Connect with someone you care about — anchor yourself in the present.", color: "bg-emerald-50 border-emerald-100" },
    ],
    sad: [
        { title: "Gentle Breathing 💙", desc: "Box breathing: inhale 4s, hold 4s, exhale 4s. Repeat 5 times.", color: "bg-blue-50 border-blue-100" },
        { title: "Body Scan", desc: "Notice where you feel sadness physically. Observe without judgment for 2 minutes.", color: "bg-indigo-50 border-indigo-100" },
    ],
    angry: [
        { title: "Cool Down First ❄️", desc: "Step away for 5 minutes. Splash cold water and take 10 deep breaths.", color: "bg-red-50 border-red-100" },
        { title: "Journaling Release", desc: "Write down what triggered your anger. This helps process emotions.", color: "bg-orange-50 border-orange-100" },
    ],
    fear: [
        { title: "Ground Yourself 🌍", desc: "Name 5 things you can see, 4 you can touch, 3 you can hear. Stay present.", color: "bg-purple-50 border-purple-100" },
        { title: "Opposite Action", desc: "Do one small manageable task to regain a sense of control.", color: "bg-violet-50 border-violet-100" },
    ],
    surprise: [
        { title: "Pause & Reflect 🤔", desc: "Take a moment to process this feeling. Journal what surprised you.", color: "bg-yellow-50 border-yellow-100" },
        { title: "Stay Curious", desc: "Channel surprise into curiosity — explore one new topic for 10 minutes.", color: "bg-amber-50 border-amber-100" },
    ],
    disgust: [
        { title: "Reset Your Space 🧹", desc: "A small act of tidying your environment can reset your emotional state.", color: "bg-teal-50 border-teal-100" },
        { title: "Pleasant Distraction", desc: "Engage briefly with something you genuinely enjoy for a positive reset.", color: "bg-cyan-50 border-cyan-100" },
    ],
    neutral: [
        { title: "Morning Mindfulness 🌅", desc: "Start with 5 mins of breathing to maintain emotional balance.", color: "bg-yellow-50 border-yellow-100" },
        { title: "Focus Session", desc: "Try a 15-min focus block — neutral is the perfect headspace for deep work.", color: "bg-blue-50 border-blue-100" },
    ],
};

// ─── Adaptive UI Theme Config ─────────────────────────────────────────────────
interface EmotionTheme {
    bg: string;         // page background
    card: string;       // card background
    header: string;     // hero header color
    accent: string;     // primary accent
    accentText: string; // accent text color
    badge: string;      // emotion badge bg
    badgeText: string;
    btnBg: string;
    btnText: string;
}

const EMOTION_THEMES: Record<string, EmotionTheme> = {
    happy: {
        bg: "#f0fdf4", card: "#ffffff", header: "#16a34a",
        accent: "#16a34a", accentText: "#fff",
        badge: "#dcfce7", badgeText: "#15803d",
        btnBg: "#22c55e", btnText: "#fff",
    },
    sad: {
        bg: "#eff6ff", card: "#ffffff", header: "#3b82f6",
        accent: "#3b82f6", accentText: "#fff",
        badge: "#dbeafe", badgeText: "#1d4ed8",
        btnBg: "#3b82f6", btnText: "#fff",
    },
    angry: {
        bg: "#fff7ed", card: "#ffffff", header: "#d97706",
        accent: "#b45309", accentText: "#fff",
        badge: "#fef3c7", badgeText: "#92400e",
        btnBg: "#d97706", btnText: "#fff",
    },
    fear: {
        bg: "#faf5ff", card: "#ffffff", header: "#7c3aed",
        accent: "#7c3aed", accentText: "#fff",
        badge: "#ede9fe", badgeText: "#5b21b6",
        btnBg: "#8b5cf6", btnText: "#fff",
    },
    surprise: {
        bg: "#fffbeb", card: "#ffffff", header: "#d97706",
        accent: "#f59e0b", accentText: "#fff",
        badge: "#fef9c3", badgeText: "#92400e",
        btnBg: "#f59e0b", btnText: "#fff",
    },
    disgust: {
        bg: "#f0fdfa", card: "#ffffff", header: "#0f766e",
        accent: "#0f766e", accentText: "#fff",
        badge: "#ccfbf1", badgeText: "#115e59",
        btnBg: "#0d9488", btnText: "#fff",
    },
    neutral: {
        bg: "#f9fafb", card: "#ffffff", header: "#4b5563",
        accent: "#6366f1", accentText: "#fff",
        badge: "#e0e7ff", badgeText: "#3730a3",
        btnBg: "#6366f1", btnText: "#fff",
    },
};

function getTheme(emotion: string | null): EmotionTheme {
    return EMOTION_THEMES[emotion || "neutral"] || EMOTION_THEMES.neutral;
}

// ─── Music Playlists ──────────────────────────────────────────────────────────
interface Track { title: string; artist: string; duration: string }
interface Playlist { mood: string; emoji: string; vibe: string; tracks: Track[] }

const MUSIC_PLAYLISTS: Record<string, Playlist> = {
    angry: {
        mood: "Soothing Calm", emoji: "🌿", vibe: "Gentle music to release tension & restore peace",
        tracks: [
            { title: "Weightless", artist: "Marconi Union", duration: "8:10" },
            { title: "Claire de Lune", artist: "Claude Debussy", duration: "5:02" },
            { title: "Breathe (2 AM)", artist: "Anna Nalick", duration: "4:00" },
            { title: "Gymnopédie No. 1", artist: "Erik Satie", duration: "3:06" },
        ],
    },
    sad: {
        mood: "Gentle Uplift", emoji: "🌸", vibe: "Soft melodies to comfort & lift your spirits",
        tracks: [
            { title: "Fix You", artist: "Coldplay", duration: "4:55" },
            { title: "Bloom", artist: "The Paper Kites", duration: "3:18" },
            { title: "Rainbow", artist: "Kacey Musgraves", duration: "3:42" },
            { title: "Holocene", artist: "Bon Iver", duration: "5:37" },
        ],
    },
    neutral: {
        mood: "Focus & Enthusiasm", emoji: "⚡", vibe: "Energizing beats to keep you sharp & motivated",
        tracks: [
            { title: "On Top of the World", artist: "Imagine Dragons", duration: "3:11" },
            { title: "Thunder", artist: "Imagine Dragons", duration: "3:07" },
            { title: "Stronger", artist: "Kanye West", duration: "4:18" },
            { title: "Digital Love", artist: "Daft Punk", duration: "4:58" },
        ],
    },
    happy: {
        mood: "Joyful Vibes", emoji: "☀️", vibe: "Upbeat tracks to celebrate your great mood",
        tracks: [
            { title: "Happy", artist: "Pharrell Williams", duration: "3:53" },
            { title: "Good as Hell", artist: "Lizzo", duration: "2:39" },
            { title: "Can't Stop the Feeling!", artist: "Justin Timberlake", duration: "3:57" },
            { title: "Shake It Off", artist: "Taylor Swift", duration: "3:39" },
        ],
    },
    fear: {
        mood: "Grounding Calm", emoji: "🌙", vibe: "Safe, steady sounds to ease anxiety",
        tracks: [
            { title: "River Flows in You", artist: "Yiruma", duration: "3:36" },
            { title: "The Sound of Silence", artist: "Simon & Garfunkel", duration: "3:05" },
            { title: "Peaceful Easy Feeling", artist: "Eagles", duration: "4:15" },
            { title: "Skinny Love", artist: "Bon Iver", duration: "3:58" },
        ],
    },
    surprise: {
        mood: "Curious Adventures", emoji: "✨", vibe: "Playful, exploratory tunes to channel your energy",
        tracks: [
            { title: "Electric Feel", artist: "MGMT", duration: "3:49" },
            { title: "Dog Days Are Over", artist: "Florence & The Machine", duration: "4:13" },
            { title: "Here Comes the Sun", artist: "The Beatles", duration: "3:05" },
            { title: "On Top of the World", artist: "Imagine Dragons", duration: "3:11" },
        ],
    },
    disgust: {
        mood: "Fresh Start", emoji: "🌱", vibe: "Cleansing sounds to reset your perspective",
        tracks: [
            { title: "Let It Be", artist: "The Beatles", duration: "3:50" },
            { title: "Clean", artist: "Taylor Swift", duration: "4:31" },
            { title: "Better Days", artist: "OneRepublic", duration: "3:37" },
            { title: "New Soul", artist: "Yael Naim", duration: "3:45" },
        ],
    },
};

function openSpotify(title: string, artist: string) {
    const query = encodeURIComponent(`${title} ${artist}`);
    const spotifyUrl = `https://open.spotify.com/search/${query}`;
    Linking.openURL(spotifyUrl).catch(() =>
        Linking.openURL(`https://www.youtube.com/results?search_query=${query}`)
    );
}

function MusicPlaylistCard({ emotion, theme }: { emotion: string; theme: EmotionTheme }) {
    const playlist = MUSIC_PLAYLISTS[emotion] || MUSIC_PLAYLISTS.neutral;

    return (
        <View style={{ backgroundColor: theme.card, borderColor: theme.accent + "33", borderWidth: 1 }}
            className="rounded-2xl p-4 mb-6 shadow-sm">
            {/* Header */}
            <View className="flex-row items-center mb-1">
                <Music size={20} color={theme.accent} />
                <Text style={{ color: theme.accent }} className="text-base font-bold ml-2">
                    {playlist.emoji} {playlist.mood}
                </Text>
            </View>
            <Text className="text-gray-400 text-xs mb-4">{playlist.vibe}</Text>

            {/* Track list */}
            <View className="space-y-2">
                {playlist.tracks.map((track, i) => (
                    <TouchableOpacity
                        key={i}
                        onPress={() => openSpotify(track.title, track.artist)}
                        activeOpacity={0.7}
                        style={{ backgroundColor: theme.bg }}
                        className="flex-row items-center justify-between px-3 py-3 rounded-xl border border-gray-100"
                    >
                        <View className="flex-row items-center flex-1">
                            <View style={{ backgroundColor: theme.accent + "1a" }}
                                className="h-7 w-7 rounded-full items-center justify-center mr-3">
                                <Text style={{ color: theme.accent }} className="text-xs font-bold">{i + 1}</Text>
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-800 text-sm font-medium" numberOfLines={1}>{track.title}</Text>
                                <Text className="text-gray-400 text-xs">{track.artist}</Text>
                            </View>
                        </View>
                        <View className="flex-row items-center gap-1">
                            <Text className="text-gray-400 text-xs mr-1">{track.duration}</Text>
                            <ExternalLink size={12} color={theme.accent} />
                        </View>
                    </TouchableOpacity>
                ))}
            </View>

            <Text className="text-center text-gray-400 text-xs mt-3">
                Tap any track to open in Spotify 🎧
            </Text>
        </View>
    );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardScreen({ navigation }: any) {
    const [permission, requestPermission] = useCameraPermissions();
    const [user, setUser] = useState<any>(null);
    const [emotion, setEmotion] = useState<string | null>(null);
    const [emotionData, setEmotionData] = useState<any>(null);
    const [detecting, setDetecting] = useState(false);
    const [showCamera, setShowCamera] = useState(false);
    const [focusScore, setFocusScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [statsLoaded, setStatsLoaded] = useState(false);
    const cameraRef = useRef<CameraView>(null);

    const theme = getTheme(emotion);

    useEffect(() => {
        getUser();
    }, []);

    const getUser = async () => {
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
            const u = JSON.parse(userData);
            setUser(u);
            fetchStats(u.email);
            // Restore last emotion theme
            const savedEmotion = await AsyncStorage.getItem("currentEmotion");
            if (savedEmotion) setEmotion(savedEmotion);
        }
    };

    const fetchStats = async (email: string) => {
        try {
            const response = await axios.get(`${API_URL}/user/stats/${email}`);
            setStreak(response.data.streak);
            setFocusScore(response.data.focus_score);
        } catch (err) {
            // silently fail — new user
        } finally {
            setStatsLoaded(true);
        }
    };

    const handleLogout = async () => {
        await AsyncStorage.removeItem("user");
        await AsyncStorage.removeItem("currentEmotion");
        Alert.alert("Logged Out", "Please restart the app to login again.");
    };

    const detectEmotionFromUri = async (uri: string) => {
        setDetecting(true);
        try {
            const formData = new FormData();
            const filename = uri.split("/").pop();
            const match = /\.(\w+)$/.exec(filename || "");
            const type = match ? `image/${match[1]}` : `image`;

            formData.append("file", { uri, name: filename, type } as any);
            if (user?.email) formData.append("email", user.email);

            const response = await axios.post(`${API_URL}/detect-emotion`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            const detectedEmotion = response.data.dominant_emotion;
            setEmotion(detectedEmotion);
            setEmotionData(response.data.all_emotions);
            // Persist emotion for adaptive UI
            await AsyncStorage.setItem("currentEmotion", detectedEmotion);
            if (user?.email) fetchStats(user.email);
        } catch (error) {
            Alert.alert("Error", "Failed to detect emotion");
        } finally {
            setDetecting(false);
        }
    };

    const handleCameraBtn = async () => {
        if (!permission?.granted) {
            const { granted } = await requestPermission();
            if (!granted) return;
        }
        setShowCamera(true);
    };

    const takePictureUri = async () => {
        if (cameraRef.current) {
            const photo = await cameraRef.current.takePictureAsync();
            if (photo?.uri) {
                setShowCamera(false);
                detectEmotionFromUri(photo.uri);
            }
        }
    };

    if (!user) return (
        <View className="flex-1 justify-center items-center bg-gray-50">
            <Text className="text-gray-400">Loading...</Text>
        </View>
    );

    if (showCamera) {
        return (
            <View className="flex-1 bg-black">
                <CameraView style={{ flex: 1 }} facing="front" ref={cameraRef}>
                    <View className="flex-1 justify-end pb-10 px-6">
                        <TouchableOpacity onPress={takePictureUri} className="bg-white p-4 rounded-full items-center">
                            <Camera size={32} color="black" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setShowCamera(false)} className="mt-4 items-center">
                            <Text className="text-white font-bold">Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </CameraView>
            </View>
        );
    }

    const isNewAccount = statsLoaded && streak === 0 && !emotion;
    const suggestions = EMOTION_SUGGESTIONS[emotion || "neutral"] || EMOTION_SUGGESTIONS.neutral;

    return (
        // Adaptive background changes with emotion
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
            <ScrollView className="p-4" showsVerticalScrollIndicator={false}>

                {/* Header */}
                <View className="flex-row justify-between items-center mb-5">
                    <View>
                        <Text className="text-2xl font-bold text-gray-900">Hi, {user.username}! 👋</Text>
                        <Text className="text-gray-500 text-sm">
                            {isNewAccount ? "Scan your face to get started" : "How are you feeling?"}
                        </Text>
                    </View>
                    <TouchableOpacity onPress={handleLogout} className="p-2">
                        <LogOut size={22} color="#ef4444" />
                    </TouchableOpacity>
                </View>

                {/* Emotion badge (shown once scanned) */}
                {emotion && !detecting && (
                    <View style={{ backgroundColor: theme.badge }}
                        className="rounded-xl px-4 py-3 flex-row items-center justify-center mb-5">
                        <Smile size={18} color={theme.header} />
                        <Text style={{ color: theme.header }} className="ml-2 font-bold text-base capitalize">
                            Current mood: {emotion}
                        </Text>
                    </View>
                )}

                {/* Emotion Detection Card */}
                <View style={{ backgroundColor: theme.card, borderColor: theme.accent + "22", borderWidth: 1 }}
                    className="rounded-2xl p-4 mb-5 shadow-sm">
                    <View className="flex-row items-center mb-4">
                        <Smile size={22} color={theme.accent} />
                        <Text className="text-base font-bold ml-2 text-gray-800">Emotion Detection</Text>
                    </View>

                    <View className="flex-row justify-center gap-3 mb-4">
                        <TouchableOpacity
                            onPress={handleCameraBtn}
                            style={{ backgroundColor: theme.btnBg }}
                            className="px-5 py-2.5 rounded-xl flex-row items-center"
                        >
                            <Camera size={16} color={theme.btnText} />
                            <Text style={{ color: theme.btnText }} className="ml-2 font-semibold">Camera</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={async () => {
                                const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images });
                                if (!result.canceled) detectEmotionFromUri(result.assets[0].uri);
                            }}
                            className="bg-gray-100 px-5 py-2.5 rounded-xl flex-row items-center border border-gray-200"
                        >
                            <Upload size={16} color="#374151" />
                            <Text className="text-gray-700 ml-2 font-semibold">Upload</Text>
                        </TouchableOpacity>
                    </View>

                    {detecting && (
                        <Text style={{ color: theme.accent }} className="text-center my-2 font-medium">
                            Analyzing your emotion...
                        </Text>
                    )}

                    {!detecting && emotion && (
                        <View style={{ backgroundColor: theme.bg }} className="items-center p-4 rounded-xl">
                            <Text className="text-gray-500 text-xs uppercase tracking-wide mb-1">Detected Emotion</Text>
                            <Text style={{ color: theme.header }} className="text-3xl font-bold capitalize">{emotion}</Text>
                        </View>
                    )}

                    {emotionData && (
                        <View className="mt-4 space-y-2">
                            {Object.entries(emotionData).slice(0, 3).map(([k, v]: any) => (
                                <View key={k} className="flex-row justify-between items-center">
                                    <Text className="capitalize text-gray-600 text-sm w-20">{k}</Text>
                                    <View className="flex-1 bg-gray-100 h-2 rounded-full overflow-hidden mx-2">
                                        <View style={{ width: `${v}%`, backgroundColor: theme.accent }} className="h-full rounded-full" />
                                    </View>
                                    <Text className="text-xs text-gray-400 w-8 text-right">{Math.round(v)}%</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {isNewAccount && !detecting && (
                        <View style={{ backgroundColor: theme.badge }} className="mt-3 p-3 rounded-xl">
                            <Text style={{ color: theme.header }} className="text-sm text-center">
                                👆 Use Camera or Upload to detect your emotion and unlock personalized insights & music
                            </Text>
                        </View>
                    )}
                </View>

                {/* Stats Row */}
                {!isNewAccount && (
                    <View className="flex-row gap-3 mb-5">
                        <View style={{ backgroundColor: theme.card, borderColor: theme.accent + "22", borderWidth: 1 }}
                            className="flex-1 p-4 rounded-2xl shadow-sm">
                            <View className="flex-row justify-between items-center mb-1">
                                <Text className="text-xs font-bold text-gray-400 uppercase">Focus</Text>
                                <Target size={14} color={theme.accent} />
                            </View>
                            <Text style={{ color: theme.header }} className="text-2xl font-bold">{focusScore}%</Text>
                            <Text className="text-xs text-gray-400 mt-1">Based on your scans</Text>
                        </View>
                        <View style={{ backgroundColor: theme.card, borderColor: theme.accent + "22", borderWidth: 1 }}
                            className="flex-1 p-4 rounded-2xl shadow-sm">
                            <View className="flex-row justify-between items-center mb-1">
                                <Text className="text-xs font-bold text-gray-400 uppercase">Streak</Text>
                                <TrendingUp size={14} color={theme.accent} />
                            </View>
                            <Text style={{ color: theme.header }} className="text-2xl font-bold">
                                {streak} {streak === 1 ? "Day" : "Days"}
                            </Text>
                            <Text className="text-xs text-gray-400 mt-1">{streak > 0 ? "Keep it up!" : "Start scanning"}</Text>
                        </View>
                    </View>
                )}

                {/* Music Playlist — shown after emotion detected */}
                {emotion && <MusicPlaylistCard emotion={emotion} theme={theme} />}

                {/* AI Suggestions */}
                {emotion && (
                    <View style={{ backgroundColor: theme.card, borderColor: theme.accent + "22", borderWidth: 1 }}
                        className="rounded-2xl p-4 mb-6 shadow-sm">
                        <View className="flex-row items-center mb-4">
                            <Lightbulb size={22} color="#f59e0b" />
                            <Text className="text-base font-bold ml-2 text-gray-800">
                                Suggestions for "{emotion.charAt(0).toUpperCase() + emotion.slice(1)}"
                            </Text>
                        </View>
                        <View className="space-y-3">
                            {suggestions.map((s, i) => (
                                <View key={i} className={`p-3 rounded-xl border ${s.color}`}>
                                    <Text className="font-semibold text-gray-800 mb-1">{s.title}</Text>
                                    <Text className="text-gray-600 text-sm">{s.desc}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
