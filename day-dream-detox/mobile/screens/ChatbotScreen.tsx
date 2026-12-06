import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../constants";
import { Send, Bot, User } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Message = {
    role: "user" | "bot";
    content: string;
    timestamp?: string;
};

export default function ChatbotScreen() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState<any>(null);
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        getUser();
    }, []);

    const getUser = async () => {
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
            const u = JSON.parse(userData);
            setUser(u);
            fetchHistory(u.email);
        }
    };

    const fetchHistory = async (email: string) => {
        try {
            const response = await fetch(`${API_URL}/chat/history/${email}`);
            const data = await response.json();
            if (data.history && data.history.length > 0) {
                setMessages(data.history);
            }
        } catch (e) {
            console.log("Error fetching history", e);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || !user) return;

        const userMsg: Message = { role: "user", content: input, timestamp: new Date().toISOString() };
        setMessages(prev => [...prev, userMsg]);
        const currentInput = input;
        setInput("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: user.email,
                    message: currentInput,
                    history: messages.map(m => ({ role: m.role, content: m.content }))
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || `Server error: ${response.status}`);
            }

            const text = await response.text();

            // Parse NDJSON: backend sends {"chunk": "..."}\n lines
            let fullContent = "";
            const lines = text.split("\n");
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                    const json = JSON.parse(trimmed);
                    if (json.chunk) fullContent += json.chunk;
                    if (json.error) throw new Error(json.error);
                } catch (e) {
                    // Skip malformed lines
                }
            }

            if (!fullContent) fullContent = "I received your message but couldn't generate a response. Please try again.";

            const botMsg: Message = { role: "bot", content: fullContent, timestamp: new Date().toISOString() };
            setMessages(prev => [...prev, botMsg]);

        } catch (error: any) {
            setMessages(prev => [...prev, {
                role: "bot",
                content: `Sorry, I encountered an error: ${error.message || "Please check your connection."}`,
                timestamp: new Date().toISOString()
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
            <View className="p-4 border-b border-gray-200 flex-row items-center space-x-3">
                <View className="bg-blue-100 p-2 rounded-full">
                    <Bot size={24} color="#2563eb" />
                </View>
                <View>
                    <Text className="text-lg font-bold text-gray-900">AI Companion</Text>
                    <Text className="text-xs text-gray-500">Always here to help</Text>
                </View>
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(_, index) => index.toString()}
                className="flex-1 px-4"
                contentContainerStyle={{ paddingVertical: 20, flexGrow: 1 }}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                ListEmptyComponent={
                    <View className="flex-1 justify-center items-center opacity-40" style={{ minHeight: 200 }}>
                        <Bot size={48} color="#6b7280" />
                        <Text className="text-gray-500 mt-2 text-center">Start a conversation{"\n"}with your AI companion</Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <View className={`flex-row mb-4 ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                        {item.role === "bot" && (
                            <View className="bg-blue-100 h-8 w-8 rounded-full items-center justify-center mr-2 mt-1">
                                <Bot size={16} color="#2563eb" />
                            </View>
                        )}
                        <View className={`rounded-2xl px-4 py-3 max-w-[80%] ${item.role === "user" ? "bg-blue-600 rounded-tr-none" : "bg-gray-100 rounded-tl-none"}`}>
                            <Text className={`${item.role === "user" ? "text-white" : "text-gray-900"} leading-5`}>{item.content}</Text>
                        </View>
                        {item.role === "user" && (
                            <View className="bg-gray-200 h-8 w-8 rounded-full items-center justify-center ml-2 mt-1">
                                <User size={16} color="#4b5563" />
                            </View>
                        )}
                    </View>
                )}
            />

            {loading && (
                <View className="px-4 pb-2 flex-row items-center space-x-2">
                    <View className="bg-blue-100 h-8 w-8 rounded-full items-center justify-center mr-2">
                        <Bot size={16} color="#2563eb" />
                    </View>
                    <View className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3">
                        <ActivityIndicator size="small" color="#2563eb" />
                    </View>
                </View>
            )}

            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={100}>
                <View className="p-4 bg-white border-t border-gray-200 flex-row items-center space-x-2">
                    <TextInput
                        className="flex-1 bg-gray-100 rounded-full px-4 py-3 text-gray-900"
                        placeholder="Type a message..."
                        value={input}
                        onChangeText={setInput}
                        onSubmitEditing={sendMessage}
                        returnKeyType="send"
                        editable={!loading}
                    />
                    <TouchableOpacity
                        onPress={sendMessage}
                        disabled={loading || !input.trim()}
                        className={`bg-blue-600 p-3 rounded-full ${(loading || !input.trim()) ? "opacity-50" : ""}`}
                    >
                        <Send size={20} color="white" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
