import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Play, Pause, RotateCcw, CheckCircle2, Circle, Clock, Sparkles, Plus, RefreshCw, Brain, Lightbulb } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "../constants";

const TASK_TYPE_COLORS: Record<string, string> = {
    mindfulness: "#9333ea",
    focus: "#2563eb",
    journaling: "#16a34a",
    breathing: "#0284c7",
    grounding: "#ea580c",
};

function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TherapyScreen() {
    const [user, setUser] = useState<any>(null);
    const [routine, setRoutine] = useState<any>(null);
    const [routineLoading, setRoutineLoading] = useState(true);
    const [tasks, setTasks] = useState<any[]>([]);
    const [timerRunning, setTimerRunning] = useState(false);
    const [focusMinutes, setFocusMinutes] = useState(15);
    const [secondsLeft, setSecondsLeft] = useState(15 * 60);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [newTaskDuration, setNewTaskDuration] = useState("");
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        loadUserAndTasks();
    }, []);

    const loadUserAndTasks = async () => {
        try {
            const userData = await AsyncStorage.getItem("user");
            if (userData) {
                const u = JSON.parse(userData);
                setUser(u);
                fetchTasks(u.email);
                fetchRoutine(u.email);
            }
        } catch (error) {
            console.error("Error loading user:", error);
        }
    };

    const fetchRoutine = async (email: string, force = false) => {
        setRoutineLoading(true);
        try {
            const url = `${API_URL}/routine/${email}${force ? "?force=true" : ""}`;
            const response = await axios.get(url);
            setRoutine(response.data);
        } catch (error) {
            console.error("Error fetching routine:", error);
        } finally {
            setRoutineLoading(false);
        }
    };

    const fetchTasks = async (email: string) => {
        try {
            const response = await axios.get(`${API_URL}/tasks/${email}`);
            // Add 'running' state to each fetched task
            const tasksWithRunningState = (response.data.tasks || []).map((t: any) => ({
                ...t,
                running: false
            }));
            setTasks(tasksWithRunningState);
        } catch (error) {
            console.error("Error fetching tasks:", error);
        }
    };

    const handleAddTask = async () => {
        if (!newTaskTitle.trim() || !user) return;

        const duration = newTaskDuration.trim() || "5 min";
        try {
            await axios.post(`${API_URL}/tasks`, {
                email: user.email,
                title: newTaskTitle.trim(),
                duration: duration
            });
            setNewTaskTitle("");
            setNewTaskDuration("");
            fetchTasks(user.email);
        } catch (error) {
            console.error("Error adding task:", error);
        }
    };

    // Countdown effect
    useEffect(() => {
        if (timerRunning) {
            intervalRef.current = setInterval(() => {
                setSecondsLeft((prev) => {
                    if (prev <= 1) {
                        if (intervalRef.current) clearInterval(intervalRef.current);
                        setTimerRunning(false);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [timerRunning]);

    const handleSetMinutes = (mins: number) => {
        setFocusMinutes(mins);
        setSecondsLeft(mins * 60);
        setTimerRunning(false);
    };

    const handleReset = () => {
        setSecondsLeft(focusMinutes * 60);
        setTimerRunning(false);
    };

    const toggleTask = (id: number) => {
        setTasks((prev) =>
            prev.map((t) =>
                t.id === id
                    ? { ...t, running: !t.running, completed: !t.running ? false : t.completed }
                    : t
            )
        );
    };

    const completeTask = async (id: string, currentlyCompleted: boolean) => {
        if (!user) return;

        // Optimistically update UI
        setTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, completed: !currentlyCompleted, running: false } : t))
        );

        try {
            await axios.put(`${API_URL}/tasks/toggle`, {
                email: user.email,
                task_id: id,
                completed: !currentlyCompleted
            });
        } catch (error) {
            console.error("Error toggling task:", error);
            // Revert if failed
            fetchTasks(user.email);
        }
    };

    const timerDone = secondsLeft === 0 && focusMinutes > 0;
    const progressPercent = ((focusMinutes * 60 - secondsLeft) / (focusMinutes * 60)) * 100;

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <ScrollView className="flex-1 p-6">
                {/* Header */}
                <View className="mb-6">
                    <Text className="text-3xl font-bold text-gray-900">AI Therapy</Text>
                    <Text className="text-gray-500 mt-1">Your personalized path to mindful living</Text>
                </View>

                {/* AI-Generated Routine Card */}
                <View className="bg-blue-50 rounded-xl p-5 border border-blue-100 shadow-sm mb-6">
                    <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                            <Brain size={20} color="#3b82f6" />
                            <Text className="text-lg font-bold text-gray-900 ml-2 flex-1" numberOfLines={2}>
                                {routineLoading ? "Generating Your Plan..." : (routine?.title || "AI Therapy Plan")}
                            </Text>
                        </View>
                        <TouchableOpacity
                            onPress={() => user && fetchRoutine(user.email, true)}
                            disabled={routineLoading}
                            className="ml-2 px-3 py-1.5 bg-white rounded-lg border border-blue-200"
                        >
                            <Text className="text-xs text-blue-600 font-medium">↺ Refresh</Text>
                        </TouchableOpacity>
                    </View>

                    {routineLoading ? (
                        <View className="py-6 items-center">
                            <ActivityIndicator color="#3b82f6" />
                            <Text className="text-sm text-gray-500 mt-2 text-center">
                                Analyzing your emotion history...
                            </Text>
                        </View>
                    ) : routine ? (
                        <View>
                            {routine.description && (
                                <Text className="text-sm text-gray-600 mb-4 leading-5">{routine.description}</Text>
                            )}

                            {/* Plan type badge */}
                            {routine.plan_type && (
                                <View className="flex-row mb-4 gap-2">
                                    <View className="bg-blue-100 px-3 py-1 rounded-full">
                                        <Text className="text-xs text-blue-700 font-medium">{routine.plan_type}</Text>
                                    </View>
                                    <View className="bg-gray-100 px-3 py-1 rounded-full">
                                        <Text className="text-xs text-gray-600 font-medium">AI-Generated</Text>
                                    </View>
                                </View>
                            )}

                            {/* AI Insights */}
                            {routine.insights && (
                                <View className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 flex-row gap-2">
                                    <Lightbulb size={16} color="#d97706" />
                                    <View className="flex-1">
                                        <Text className="text-xs font-semibold text-amber-800 mb-1">Personal Insights</Text>
                                        <Text className="text-sm text-amber-700 leading-5">{routine.insights}</Text>
                                    </View>
                                </View>
                            )}

                            {/* AI Recommended Tasks */}
                            {routine.tasks && routine.tasks.length > 0 && (
                                <View>
                                    <Text className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">
                                        Recommended Today
                                    </Text>
                                    <View className="space-y-2">
                                        {routine.tasks.map((task: any, idx: number) => (
                                            <View key={idx} className="flex-row items-center bg-white rounded-lg px-3 py-2 border border-gray-100">
                                                <Sparkles size={14} color={TASK_TYPE_COLORS[task.type] || "#6b7280"} />
                                                <Text className="flex-1 text-sm font-medium text-gray-800 ml-2">{task.title}</Text>
                                                <View className="flex-row items-center gap-1">
                                                    <Clock size={11} color="#9ca3af" />
                                                    <Text className="text-xs text-gray-500">{task.duration}</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </View>
                    ) : (
                        <Text className="text-sm text-red-500">Could not load AI routine. Check your backend connection.</Text>
                    )}
                </View>

                {/* Focus Session Timer */}
                <View className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm mb-6">
                    <View className="mb-6">
                        <Text className="text-lg font-bold text-gray-900">Focus Session Timer</Text>
                        <Text className="text-sm text-gray-500 mt-1">Practice staying present</Text>
                    </View>

                    <View className="items-center mb-8">
                        <Text className={`text-6xl font-bold tracking-tight mb-4 tabular-nums ${timerDone ? "text-green-500" : timerRunning ? "text-blue-600" : "text-gray-900"}`}>
                            {formatTime(secondsLeft)}
                        </Text>
                        {timerDone && <Text className="text-green-600 font-bold mb-4">🎉 Session complete! Great work.</Text>}

                        <View className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-6">
                            <View
                                className="h-full bg-blue-500 rounded-full transition-all duration-1000"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </View>

                        <View className="flex-row gap-4">
                            <TouchableOpacity
                                onPress={() => setTimerRunning(!timerRunning)}
                                disabled={timerDone}
                                className={`flex-row items-center justify-center px-8 py-3 rounded-lg w-36 ${timerDone ? "bg-gray-200" : "bg-blue-600"
                                    }`}
                            >
                                {timerRunning ? (
                                    <>
                                        <Pause size={20} color="white" className="mr-2" />
                                        <Text className="text-white font-bold text-lg">Pause</Text>
                                    </>
                                ) : (
                                    <>
                                        <Play size={20} color={timerDone ? "#9ca3af" : "white"} className="mr-2" />
                                        <Text className={`font-bold text-lg ${timerDone ? "text-gray-400" : "text-white"}`}>Start</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleReset}
                                className="flex-row items-center justify-center px-6 py-3 rounded-lg border border-gray-300 bg-white"
                            >
                                <RotateCcw size={20} color="#4b5563" className="mr-2" />
                                <Text className="text-gray-700 font-bold text-lg">Reset</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="flex-row gap-2">
                        {[5, 15, 25, 45].map((mins) => (
                            <TouchableOpacity
                                key={mins}
                                onPress={() => handleSetMinutes(mins)}
                                className={`flex-1 py-2 rounded-lg items-center ${focusMinutes === mins ? "bg-blue-600" : "bg-gray-100"
                                    }`}
                            >
                                <Text className={`font-medium ${focusMinutes === mins ? "text-white" : "text-gray-700"}`}>
                                    {mins} min
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Mindfulness Tasks */}
                <View className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm mb-8">
                    <View className="mb-4">
                        <Text className="text-lg font-bold text-gray-900">Your Tasks</Text>
                        <Text className="text-sm text-gray-500 mt-1">Manage your custom therapy tasks</Text>
                    </View>

                    {/* Add New Task Form */}
                    <View className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
                        <Text className="font-medium text-gray-700 mb-2">Create New Task</Text>
                        <View className="space-y-3">
                            <TextInput
                                className="bg-white px-4 py-2 rounded-md border border-gray-200"
                                placeholder="Task title (e.g. Box Breathing)"
                                value={newTaskTitle}
                                onChangeText={setNewTaskTitle}
                            />
                            <View className="flex-row gap-2">
                                <TextInput
                                    className="flex-1 bg-white px-4 py-2 rounded-md border border-gray-200"
                                    placeholder="Duration (e.g. 10 min)"
                                    value={newTaskDuration}
                                    onChangeText={setNewTaskDuration}
                                />
                                <TouchableOpacity
                                    onPress={handleAddTask}
                                    disabled={!newTaskTitle.trim()}
                                    className={`px-4 py-2 rounded-md items-center justify-center ${!newTaskTitle.trim() ? "bg-blue-300" : "bg-blue-600"}`}
                                >
                                    <View className="flex-row items-center">
                                        <Plus size={16} color="white" className="mr-1" />
                                        <Text className="text-white font-medium">Add</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    {tasks.length === 0 ? (
                        <View className="p-6 items-center">
                            <Text className="text-gray-500 text-center">No tasks yet. Create one above!</Text>
                        </View>
                    ) : (
                        <View className="space-y-3">
                            {tasks.map((task) => (
                                <View key={task.id} className="flex-row items-center bg-gray-50 rounded-lg p-4 border border-gray-100">
                                    <TouchableOpacity onPress={() => completeTask(task.id, task.completed)} className="mr-3">
                                        {task.completed ? (
                                            <CheckCircle2 size={24} color="#22c55e" />
                                        ) : (
                                            <Circle size={24} color="#9ca3af" />
                                        )}
                                    </TouchableOpacity>

                                    <View className="flex-1">
                                        <Text className={`font-bold text-base ${task.completed ? "text-gray-400 line-through" : "text-gray-800"}`}>
                                            {task.title}
                                        </Text>
                                        <View className="flex-row items-center mt-1">
                                            <Clock size={12} color="#9ca3af" />
                                            <Text className="text-xs text-gray-500 ml-1">{task.duration}</Text>
                                            {task.running && !task.completed && (
                                                <Text className="text-xs text-blue-600 font-bold ml-2">● Running...</Text>
                                            )}
                                        </View>
                                    </View>

                                    {!task.completed && (
                                        <View className="flex-row items-center gap-2">
                                            <TouchableOpacity
                                                onPress={() => toggleTask(task.id)}
                                                className={`px-3 py-1.5 rounded-md border ${task.running ? "bg-blue-600 border-blue-600" : "bg-white border-gray-300"
                                                    }`}
                                            >
                                                <View className="flex-row items-center">
                                                    {task.running ? (
                                                        <Pause size={12} color="white" />
                                                    ) : (
                                                        <Play size={12} color="#4b5563" />
                                                    )}
                                                </View>
                                            </TouchableOpacity>
                                            {task.running && (
                                                <TouchableOpacity
                                                    onPress={() => completeTask(task.id, false)}
                                                    className="px-3 py-1.5 rounded-md bg-green-50 border border-green-200"
                                                >
                                                    <Text className="text-xs font-bold text-green-700">Done</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    )}
                                </View>
                            ))}
                        </View>
                    )}
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}
