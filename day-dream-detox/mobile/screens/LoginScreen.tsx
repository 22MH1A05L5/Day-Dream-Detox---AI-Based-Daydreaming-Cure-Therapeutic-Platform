import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "../constants";
import { Brain } from "lucide-react-native";

export default function LoginScreen({ navigation, setIsAuthenticated }: any) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Please fill in all fields");
            return;
        }

        // Email validation: must be @gmail.com
        if (!email.toLowerCase().endsWith("@gmail.com")) {
            Alert.alert("Invalid Email", "Only @gmail.com email addresses are allowed");
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}/login`, { email, password });
            const user = response.data;
            await AsyncStorage.setItem("user", JSON.stringify(user));
            if (setIsAuthenticated) setIsAuthenticated(true);
        } catch (error: any) {
            if (error.response?.status === 404) {
                Alert.alert("Login Failed", "Email not found. Please check your email or sign up.");
            } else if (error.response?.status === 401) {
                Alert.alert("Login Failed", "Incorrect password. Please try again.");
            } else {
                Alert.alert("Login Failed", error.response?.data?.detail || "Something went wrong. Please check your connection.");
            }
        } finally {
            setLoading(false);
        }
    };

    const emailValid = !email || email.toLowerCase().endsWith("@gmail.com");

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
                <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} className="px-6">
                    <View className="items-center mb-8">
                        <View className="h-12 w-12 items-center justify-center rounded-xl bg-blue-600 mb-4">
                            <Brain size={24} color="white" />
                        </View>
                        <Text className="text-2xl font-bold text-gray-900">Day Dream Detox</Text>
                    </View>

                    <View className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <View className="mb-6">
                            <Text className="text-xl font-bold text-gray-900 text-center">Welcome back</Text>
                            <Text className="text-center text-gray-500 mt-1">Enter your credentials to access your account</Text>
                        </View>

                        <View className="space-y-4">
                            <View>
                                <Text className="text-gray-700 mb-1.5 font-medium text-sm">Email</Text>
                                <TextInput
                                    className={`w-full border rounded-lg px-4 py-3 bg-white text-gray-900 text-base ${!emailValid ? "border-red-400" : "border-gray-300"}`}
                                    placeholder="you@gmail.com"
                                    placeholderTextColor="#9CA3AF"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                                {!emailValid && (
                                    <Text className="text-red-500 text-xs mt-1">Only @gmail.com addresses are allowed</Text>
                                )}
                            </View>

                            <View>
                                <View className="flex-row justify-between items-center mb-1.5">
                                    <Text className="text-gray-700 font-medium text-sm">Password</Text>
                                </View>
                                <TextInput
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white text-gray-900 text-base"
                                    placeholder="••••••••"
                                    placeholderTextColor="#9CA3AF"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>

                            <TouchableOpacity
                                className={`w-full bg-blue-600 py-3.5 rounded-lg items-center mt-2 ${loading ? "opacity-70" : ""}`}
                                onPress={handleLogin}
                                disabled={loading}
                            >
                                <Text className="text-white font-bold text-base">{loading ? "Signing in..." : "Sign In"}</Text>
                            </TouchableOpacity>

                            <View className="flex-row justify-center mt-4">
                                <Text className="text-gray-500 text-sm">{"Don't have an account? "}</Text>
                                <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
                                    <Text className="text-blue-600 font-bold text-sm">Sign up</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
