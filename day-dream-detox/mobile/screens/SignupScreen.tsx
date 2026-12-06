import React, { useState, useEffect } from "react";
import {
    View, Text, TextInput, TouchableOpacity, Alert,
    SafeAreaView, KeyboardAvoidingView, Platform, ScrollView,
    ActivityIndicator,
} from "react-native";
import axios from "axios";
import { API_URL } from "../constants";

function PasswordStrength({ password }: { password: string }) {
    if (!password) return null;
    const hasLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const strength = [hasLength, hasUpper, hasNumber].filter(Boolean).length;
    const strengthLabels = ["Weak", "Fair", "Strong"];
    const strengthColors = ["#ef4444", "#f59e0b", "#22c55e"];

    return (
        <View className="mt-2">
            <View className="flex-row space-x-1 mb-1">
                {[0, 1, 2].map((i) => (
                    <View
                        key={i}
                        style={{ backgroundColor: i < strength ? strengthColors[strength - 1] : "#e5e7eb" }}
                        className="flex-1 h-1 rounded-full"
                    />
                ))}
            </View>
            {strength > 0 && (
                <Text style={{ color: strengthColors[strength - 1] }} className="text-xs">
                    {strengthLabels[strength - 1]}
                </Text>
            )}
            {!hasLength && <Text className="text-xs text-red-500 mt-1">• At least 8 characters required</Text>}
        </View>
    );
}

export default function SignupScreen({ navigation }: any) {
    // Step 1 state
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // Step 2 — OTP
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState<"form" | "otp">("form");

    const [loading, setLoading] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    // Countdown timer for resend button
    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    // ── Step 1: Validate & send OTP ──────────────────────────────────────
    const handleSendOtp = async () => {
        if (!username || !email || !password) {
            Alert.alert("Error", "Please fill in all fields");
            return;
        }
        if (!email.toLowerCase().endsWith("@gmail.com")) {
            Alert.alert("Invalid Email", "Only @gmail.com email addresses are allowed");
            return;
        }
        if (password.length < 8) {
            Alert.alert("Weak Password", "Password must be at least 8 characters long");
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_URL}/send-otp`, { email });
            setStep("otp");
            setResendCooldown(30);
        } catch (error: any) {
            Alert.alert(
                "Failed to Send Code",
                error.response?.data?.detail || "Could not send verification email. Check your connection."
            );
        } finally {
            setLoading(false);
        }
    };

    // ── Resend OTP ────────────────────────────────────────────────────────
    const handleResend = async () => {
        if (resendCooldown > 0) return;
        setLoading(true);
        try {
            await axios.post(`${API_URL}/send-otp`, { email });
            setResendCooldown(30);
            Alert.alert("Code Sent", "A new verification code was sent to your email.");
        } catch (error: any) {
            Alert.alert("Error", error.response?.data?.detail || "Failed to resend code.");
        } finally {
            setLoading(false);
        }
    };

    // ── Step 2: Verify OTP then create account ────────────────────────────
    const handleVerifyAndSignup = async () => {
        if (otp.length !== 6) {
            Alert.alert("Invalid Code", "Please enter the 6-digit verification code.");
            return;
        }

        setLoading(true);
        try {
            // 1. Verify OTP
            await axios.post(`${API_URL}/verify-otp`, { email, otp });

            // 2. Create account
            await axios.post(`${API_URL}/signup`, { username, email, password });

            Alert.alert(
                "✅ Account Created!",
                "Your email is verified and account is ready. Please login.",
                [{ text: "Go to Login", onPress: () => navigation.navigate("Login") }]
            );
        } catch (error: any) {
            Alert.alert(
                "Failed",
                error.response?.data?.detail || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const emailValid = email.toLowerCase().endsWith("@gmail.com");

    // ── STEP 1: Registration Form ─────────────────────────────────────────
    if (step === "form") {
        return (
            <SafeAreaView className="flex-1 bg-gray-50">
                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
                    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} className="px-6">
                        <View className="items-center mb-8">
                            <Text className="text-3xl font-bold text-blue-600 mb-2">Create Account</Text>
                            <Text className="text-gray-500 text-base">Sign up to start your journey.</Text>
                        </View>

                        <View className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                            <View>
                                <Text className="text-gray-700 mb-1 font-medium">Username</Text>
                                <TextInput
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-900"
                                    placeholder="Choose a username"
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                />
                            </View>

                            <View>
                                <Text className="text-gray-700 mb-1 font-medium">Email</Text>
                                <TextInput
                                    className={`w-full border rounded-lg px-4 py-3 bg-gray-50 text-gray-900 ${email && !emailValid ? "border-red-400" : "border-gray-300"}`}
                                    placeholder="you@gmail.com"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                                {email && !emailValid && (
                                    <Text className="text-red-500 text-xs mt-1">Only @gmail.com addresses are allowed</Text>
                                )}
                            </View>

                            <View>
                                <Text className="text-gray-700 mb-1 font-medium">Password</Text>
                                <TextInput
                                    className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-900"
                                    placeholder="Create a password (min 8 chars)"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                                <PasswordStrength password={password} />
                            </View>

                            <TouchableOpacity
                                className={`w-full bg-blue-600 py-4 rounded-lg items-center mt-2 flex-row justify-center ${loading ? "opacity-70" : ""}`}
                                onPress={handleSendOtp}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="white" style={{ marginRight: 8 }} />
                                ) : null}
                                <Text className="text-white font-bold text-lg">
                                    {loading ? "Sending Code..." : "Send Verification Code"}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => navigation.navigate("Login")} className="mt-2 items-center">
                                <Text className="text-gray-600">
                                    Already have an account?{" "}
                                    <Text className="text-blue-600 font-bold">Login</Text>
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        );
    }

    // ── STEP 2: OTP Verification ──────────────────────────────────────────
    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
                <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} className="px-6">
                    <View className="items-center mb-8">
                        <View className="h-16 w-16 bg-blue-100 rounded-full items-center justify-center mb-4">
                            <Text style={{ fontSize: 32 }}>✉️</Text>
                        </View>
                        <Text className="text-2xl font-bold text-gray-900 mb-2">Verify Your Email</Text>
                        <Text className="text-gray-500 text-sm text-center">
                            We sent a 6-digit code to{"\n"}
                            <Text className="text-blue-600 font-medium">{email}</Text>
                        </Text>
                    </View>

                    <View className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                        <View>
                            <Text className="text-gray-700 mb-1 font-medium text-center">Verification Code</Text>
                            <TextInput
                                className="w-full border border-gray-300 rounded-lg px-4 py-4 bg-gray-50 text-gray-900 text-center text-3xl font-bold tracking-widest"
                                placeholder="——————"
                                placeholderTextColor="#d1d5db"
                                value={otp}
                                onChangeText={(t) => setOtp(t.replace(/\D/g, "").slice(0, 6))}
                                keyboardType="number-pad"
                                maxLength={6}
                                autoFocus
                            />
                            <Text className="text-gray-400 text-xs text-center mt-2">
                                Check your inbox (and spam folder)
                            </Text>
                        </View>

                        <TouchableOpacity
                            className={`w-full bg-blue-600 py-4 rounded-lg items-center mt-2 flex-row justify-center ${(loading || otp.length !== 6) ? "opacity-60" : ""}`}
                            onPress={handleVerifyAndSignup}
                            disabled={loading || otp.length !== 6}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" style={{ marginRight: 8 }} />
                            ) : null}
                            <Text className="text-white font-bold text-lg">
                                {loading ? "Verifying..." : "Verify & Create Account"}
                            </Text>
                        </TouchableOpacity>

                        {/* Resend + Change email */}
                        <View className="flex-row items-center justify-center space-x-4 mt-2">
                            <TouchableOpacity onPress={handleResend} disabled={resendCooldown > 0 || loading}>
                                <Text className={`text-sm font-medium ${resendCooldown > 0 ? "text-gray-400" : "text-blue-600"}`}>
                                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
                                </Text>
                            </TouchableOpacity>
                            <Text className="text-gray-300">|</Text>
                            <TouchableOpacity onPress={() => { setStep("form"); setOtp(""); }}>
                                <Text className="text-sm text-gray-500 font-medium">Change Email</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
