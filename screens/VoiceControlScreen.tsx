import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Alert,
  Animated,
  Easing,
  Vibration,
  TouchableOpacity,
} from "react-native";
import Voice from "@react-native-voice/voice";

const ESP32_URL = "http://192.168.4.1/command";

const VoiceDirectionScreen: React.FC = () => {
  const [status, setStatus] = useState("Press button to start listening...");
  const [recognizedText, setRecognizedText] = useState("");
  const [currentCommand, setCurrentCommand] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const sendLoop = useRef<NodeJS.Timeout | null>(null);

  // 🟢 Brighter pulse animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.5, // brighter/larger
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Initialize voice engine
  useEffect(() => {
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechError = onSpeechError;

    return () => {
      stopSendLoop();
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  // 🎤 Toggle listening button
  const toggleListening = async () => {
    if (listening) {
      await stopListening();
    } else {
      await startListening();
    }
    setListening(!listening);
  };

  const startListening = async () => {
    try {
      await Voice.start("en-US");
      setStatus("Listening for direction...");
      console.log("🎧 Listening for commands...");
    } catch (e) {
      console.error("Start listening error:", e);
    }
  };

  const stopListening = async () => {
    try {
      await Voice.stop();
      console.log("🛑 Stopped listening");
      setStatus("Press button to start listening...");
    } catch (e) {
      console.error("Stop listening error:", e);
    }
  };

  // 🗣️ Speech handlers
  const onSpeechResults = (event: any) => {
    if (!event.value || event.value.length === 0) return;
    const text = event.value[0].toLowerCase().trim();
    const lastWord = text.split(" ").slice(-1)[0];

    setRecognizedText(lastWord);

    const cmd = extractCommand(lastWord);
    if (cmd) handleCommand(cmd);
  };

  const onSpeechError = async (err: any) => {
    console.error("Voice error:", err);
    await stopListening();
    setListening(false);
  };

  // 🧠 Command recognition
  const extractCommand = (text: string): string | null => {
    if (text.includes("forward")) return "forward";
    if (text.includes("backward")) return "backward";
    if (text.includes("left")) return "left";
    if (text.includes("right")) return "right";
    if (text.includes("stop")) return "stop";
    return null;
  };

  // 🏎 Command handler
  const handleCommand = (cmd: string) => {
    if (cmd === "stop") {
      console.log("🟥 Stop detected");
      setStatus("🟥 Stopping...");
      stopSendLoop();
      sendCommand("stop");
      setCurrentCommand(null);
      return;
    }

    if (cmd !== currentCommand) {
      console.log(`🟩 Moving ${cmd}`);
      setStatus(`🟩 Moving ${cmd}...`);
      setCurrentCommand(cmd);
      startSendLoop(cmd);
    }
  };

  // 🔁 ESP32 control loop
  const startSendLoop = (cmd: string) => {
    stopSendLoop();
    sendCommand(cmd);
    sendLoop.current = setInterval(() => sendCommand(cmd), 1000);
  };

  const stopSendLoop = () => {
    if (sendLoop.current) clearInterval(sendLoop.current);
    sendLoop.current = null;
  };

  const sendCommand = async (cmd: string) => {
    try {
      const res = await fetch(ESP32_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: cmd,
      });
      if (!res.ok) throw new Error("ESP32 error");
      console.log(`✅ Sent: ${cmd}`);
    } catch (err) {
      console.error("❌ ESP32 connection error:", err);
      Alert.alert("Connection Error", "Could not reach ESP32. Check Wi-Fi.");
    }
  };

  // 💅 UI
  return (
    <ImageBackground
      source={require("../assets/Loginbp.jpg")}
      style={styles.background}
      blurRadius={2}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.circle,
            {
              transform: [{ scale: pulseAnim }],
              backgroundColor: "rgba(0, 255, 200, 0.4)", // brighter
            },
          ]}
        />
        <View style={styles.card}>
          <Text style={styles.status}>{status}</Text>
          <Text style={styles.recognized}>{recognizedText}</Text>
          {currentCommand && (
            <Text style={styles.subtext}>
              ↻ Sending "{currentCommand}" continuously
            </Text>
          )}
          <Text style={styles.tip}>
            💡 Press button and say “Forward”, “Left”, “Right”, or “Stop”.
          </Text>

          <TouchableOpacity style={styles.button} onPress={toggleListening}>
            <Text style={styles.buttonText}>
              {listening ? "Stop Listening" : "Start Listening"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
};

export default VoiceDirectionScreen;

const styles = StyleSheet.create({
  background: { flex: 1, resizeMode: "cover" },
  overlay: { flex: 1, justifyContent: "center", alignItems: "center" },
  circle: { width: 200, height: 200, borderRadius: 100, position: "absolute" },
  card: {
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 20,
    padding: 25,
    width: "80%",
    alignItems: "center",
    position: "absolute",
  },
  status: {
    color: "#00ffcc",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  recognized: { color: "#ffd700", fontSize: 16, marginTop: 10, textAlign: "center" },
  subtext: { color: "#ccc", fontSize: 14, marginTop: 5 },
  tip: { color: "#aaa", fontSize: 14, marginTop: 15, textAlign: "center", fontStyle: "italic" },
  button: {
    marginTop: 15,
    backgroundColor: "#171717ff",
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});
