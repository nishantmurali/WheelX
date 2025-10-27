import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import BackgroundWrapper from '../components/BackgroundWrapper';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');
const loadingThreshold = Platform.OS === 'ios' ? 0.88 : 0.78;

// Prevent zoom in WebView
const JAVASCRIPT_TO_DISABLE_ZOOM = `
  (function() {
    const meta = document.createElement('meta');
    meta.setAttribute('content', 'width=${width}, user-scalable=no');
    meta.setAttribute('name', 'viewport');
    document.getElementsByTagName('head')[0].appendChild(meta);
  })();
`;

// ✅ Fixed IPs
const ESP32_S3_IP = 'http://192.168.4.1';  // ESP32-S3 AP
const ESP32_CAM_IP = 'http://192.168.4.10'; // ESP32-CAM stream

export function RemoteControlScreen() {
  const [statusMessage, setStatusMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [isError, setIsError] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Send movement commands via GET request
  const sendCommand = async (command: string) => {
    try {
      await fetch(`${ESP32_S3_IP}/command?cmd=${command}`, { method: 'GET' });
      const pretty: Record<string, string> = {
        Forward: 'Moving forward',
        Backward: 'Moving backward',
        Left: 'Turning left',
        Right: 'Turning right',
        Stop: 'Stopping motors',
      };
      setStatusMessage(pretty[command] || `Sent: ${command}`);
    } catch (error) {
      console.error('Error sending command:', error);
      setStatusMessage('Failed to send command');
    }
  };

  const handleCommandPressIn = (command: string) => sendCommand(command);
  const handleCommandPressOut = () => sendCommand('Stop');

  if (isError) {
    return (
      <Text style={{ color: 'red', fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginTop: 50 }}>
        Error loading stream
      </Text>
    );
  }

  return (
    <BackgroundWrapper>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={[styles.title, { color: isDark ? 'white' : 'black' }]}>
          Wheelchair Camera
        </Text>

        {/* ESP32-CAM stream */}
        <View style={styles.streamContainer}>
          <WebView
            source={{ uri: `${ESP32_CAM_IP}/` }}
            style={styles.streamVideo}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            mixedContentMode="always"
            onError={() => setIsError(true)}
            onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
            renderLoading={() =>
              progress < loadingThreshold ? <Text>Loading...</Text> : <></>
            }
            onLoad={() => console.log('Stream loaded successfully')}
            startInLoadingState
            bounces={false}
            scrollEnabled={false}
            injectedJavaScript={JAVASCRIPT_TO_DISABLE_ZOOM}
          />
        </View>

        <Text style={[styles.title, { color: isDark ? 'white' : 'black' }]}>
          Remote Controls
        </Text>

        {/* Control buttons */}
        {['↑', '← →', '↓'].map((labelRow, i) => (
          <View key={i} style={styles.buttonRow}>
            {labelRow.split(' ').map((label, j) => (
              <TouchableOpacity
                key={j}
                style={[styles.button, isDark ? styles.darkButton : styles.lightButton]}
                onPressIn={() => {
                  switch (label) {
                    case '↑': handleCommandPressIn('forward'); break;
                    case '↓': handleCommandPressIn('backward'); break;
                    case '←': handleCommandPressIn('left'); break;
                    case '→': handleCommandPressIn('right'); break;
                  }

                }}
                onPressOut={handleCommandPressOut}
              >
                <Text style={[styles.buttonText, { color: isDark ? 'white' : 'black' }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {/* Status Message */}
        <View style={{ paddingBottom: 40 }}>
          <Text
            style={{
              fontSize: 16,
              padding: 10,
              textAlign: 'center',
              backgroundColor: isDark ? '#444' : '#eee',
              color: isDark ? '#fff' : '#000',
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            {statusMessage || 'Waiting for command...'}
          </Text>
        </View>
      </ScrollView>
    </BackgroundWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingBottom: 100,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  streamContainer: {
    width: width * 0.8,
    height: height * 0.35,
    marginBottom: 20,
    overflow: 'hidden',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'gray',
  },
  streamVideo: {
    flex: 1,
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: 'gray',
    backgroundColor: 'black',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  button: {
    padding: 10,
    borderRadius: 50,
    marginVertical: -7.5,
    marginHorizontal: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  darkButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  lightButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  buttonText: {
    fontSize: 25,
  },
});

export default RemoteControlScreen;
