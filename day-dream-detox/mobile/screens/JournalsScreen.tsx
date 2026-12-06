import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { BookOpen, Plus, Clock } from "lucide-react-native";
import { API_URL } from "../constants";

export default function JournalsScreen() {
    const [user, setUser] = useState<any>(null);
    const [journals, setJournals] = useState<any[]>([]);
    const [newContent, setNewContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadUserAndJournals();
    }, []);

    const loadUserAndJournals = async () => {
        try {
            const userData = await AsyncStorage.getItem("user");
            if (userData) {
                const u = JSON.parse(userData);
                setUser(u);
                fetchJournals(u.email);
            } else {
                setLoading(false);
            }
        } catch (error) {
            console.error("Error loading user:", error);
            setLoading(false);
        }
    };

    const fetchJournals = async (email: string) => {
        try {
            const response = await axios.get(`${API_URL}/journal/${email}`);
            setJournals(response.data.journals || []);
        } catch (error) {
            console.error("Error fetching journals:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddJournal = async () => {
        if (!newContent.trim()) return;
        if (!user) {
            Alert.alert("Error", "You must be logged in to save a journal.");
            return;
        }

        setSaving(true);
        try {
            await axios.post(`${API_URL}/journal`, {
                email: user.email,
                content: newContent.trim()
            });
            setNewContent("");
            fetchJournals(user.email); // Refresh the list
        } catch (error) {
            console.error("Error saving journal:", error);
            Alert.alert("Error", "Failed to save journal entry.");
        } finally {
            setSaving(false);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                className="flex-1"
                keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
            >
                {/* Header */}
                <View className="p-6 pb-2">
                    <Text className="text-3xl font-bold text-gray-900">Your Journal</Text>
                    <Text className="text-gray-500 mt-1">Reflect on your thoughts and track triggers</Text>
                </View>

                {/* Input Area */}
                <View className="px-6 py-4">
                    <View className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                        <TextInput
                            className="bg-gray-50 p-4 rounded-lg text-gray-800 text-base"
                            placeholder="What's on your mind today?"
                            placeholderTextColor="#9ca3af"
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                            value={newContent}
                            onChangeText={setNewContent}
                            editable={!saving}
                        />
                        <View className="flex-row justify-end mt-3">
                            <TouchableOpacity
                                onPress={handleAddJournal}
                                disabled={saving || !newContent.trim()}
                                className={`flex-row items-center px-4 py-2 rounded-lg ${saving || !newContent.trim() ? "bg-blue-300" : "bg-blue-600"
                                    }`}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                                ) : (
                                    <Plus size={18} color="#ffffff" className="mr-2" />
                                )}
                                <Text className="text-white font-medium">{saving ? "Saving..." : "Save Entry"}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Journal Feed */}
                <ScrollView className="flex-1 px-6 pt-2">
                    <View className="flex-row items-center mb-4">
                        <BookOpen size={20} color="#4b5563" />
                        <Text className="text-lg font-bold text-gray-800 ml-2">Recent Entries</Text>
                    </View>

                    {loading ? (
                        <View className="py-8 items-center">
                            <ActivityIndicator size="large" color="#3b82f6" />
                        </View>
                    ) : journals.length === 0 ? (
                        <View className="py-12 items-center bg-white rounded-xl border border-gray-100 border-dashed">
                            <BookOpen size={40} color="#d1d5db" className="mb-3" />
                            <Text className="text-gray-500 text-center px-4">
                                You haven't written any journal entries yet. Start reflecting above!
                            </Text>
                        </View>
                    ) : (
                        <View className="space-y-4 pb-10">
                            {journals.map((entry) => (
                                <View key={entry._id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <Text className="text-gray-800 text-base leading-relaxed mb-3">
                                        {entry.content}
                                    </Text>
                                    <View className="flex-row items-center text-gray-400">
                                        <Clock size={12} color="#9ca3af" />
                                        <Text className="text-xs text-gray-400 ml-1">
                                            {formatDate(entry.timestamp)}
                                        </Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
