import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';

export default function App() {
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef(null);

  useEffect(() => {
    let subscription;

    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        alert('Joylashuvga ruxsat berilmagan!');
        return;
      }

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5, 
          timeInterval: 5000,   
        },
        (location) => {
          const { latitude, longitude } = location.coords;
          
          const updateJS = `
            (function() {
              const coords = {
                latitude: ${latitude},
                longitude: ${longitude},
                accuracy: 10,
                heading: null,
                speed: null
              };
              
              // Navigatorni overwrite qilish
              navigator.geolocation.getCurrentPosition = function(success) {
                success({ coords, timestamp: Date.now() });
              };

              // WatchPosition'ni overwrite qilish (bu eng muhimi!)
              navigator.geolocation.watchPosition = function(success) {
                success({ coords, timestamp: Date.now() });
                return "fake-id";
              };

              // Agar web saytda socket ulanishi bo'lsa, unga event yuborish
              window.dispatchEvent(new MessageEvent('message', {
                data: JSON.stringify({ type: 'LOCATION_UPDATE', coords })
              }));
            })();
            true;
          `;

          if (webViewRef.current) {
            webViewRef.current.injectJavaScript(updateJS);
          }
        }
      );
    })();

    return () => {
      if (subscription) subscription.remove();
    };
  }, []);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: 'https://bus-track-w81v.onrender.com/login' }}
        onLoadEnd={() => setLoading(false)}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        geolocationEnabled={true} 
        mediaPlaybackRequiresUserAction={false}
        originWhitelist={['*']}
      />
      
      {loading && (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#0000ff" />
          <Text>BusTrack yuklanmoqda...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    zIndex: 10,
  },
});