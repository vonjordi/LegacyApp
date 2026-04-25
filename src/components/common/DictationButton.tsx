import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import Voice, {
  SpeechResultsEvent,
  SpeechErrorEvent,
} from '@react-native-voice/voice';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, spacing } from '../../theme';

interface DictationButtonProps {
  onDictationStart: () => void;
  onDictationUpdate: (fullSessionText: string) => void;
}

const DictationButton: React.FC<DictationButtonProps> = ({
  onDictationStart,
  onDictationUpdate,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [displayText, setDisplayText] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);
  const latestText = useRef('');

  const onSpeechResults = useCallback(
    (e: SpeechResultsEvent) => {
      const text = e.value?.[0] || '';
      latestText.current = text;
      setDisplayText(text);
      if (text) {
        onDictationUpdate(text);
      }
    },
    [onDictationUpdate],
  );

  const onSpeechPartialResults = useCallback(
    (e: SpeechResultsEvent) => {
      const text = e.value?.[0] || '';
      latestText.current = text;
      setDisplayText(text);
      if (text) {
        onDictationUpdate(text);
      }
    },
    [onDictationUpdate],
  );

  const onSpeechError = useCallback((_e: SpeechErrorEvent) => {
    setIsListening(false);
    setDisplayText('');
    latestText.current = '';
  }, []);

  const onSpeechEnd = useCallback(() => {
    setIsListening(false);
    setDisplayText('');
    latestText.current = '';
  }, []);

  useEffect(() => {
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechPartialResults = onSpeechPartialResults;
    Voice.onSpeechError = onSpeechError;
    Voice.onSpeechEnd = onSpeechEnd;

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, [onSpeechResults, onSpeechPartialResults, onSpeechError, onSpeechEnd]);

  useEffect(() => {
    if (isListening) {
      startPulse();
    } else {
      stopPulse();
    }
  }, [isListening]);

  const startPulse = () => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1.35,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.2,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    pulseLoop.current.start();
  };

  const stopPulse = () => {
    pulseLoop.current?.stop();
    pulseAnim.setValue(1);
    glowAnim.setValue(0);
  };

  const toggleListening = async () => {
    try {
      if (isListening) {
        await Voice.stop();
        setIsListening(false);
        setDisplayText('');
        latestText.current = '';
      } else {
        latestText.current = '';
        setDisplayText('');
        onDictationStart();
        await Voice.start('en-US');
        setIsListening(true);
      }
    } catch {
      setIsListening(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Live transcript preview */}
      {isListening && displayText ? (
        <View style={styles.transcriptRow}>
          <Text style={styles.transcriptText} numberOfLines={2}>
            {displayText}
          </Text>
        </View>
      ) : null}

      {/* Main toolbar row */}
      <TouchableOpacity
        style={[styles.toolbar, isListening && styles.toolbarActive]}
        onPress={toggleListening}
        activeOpacity={0.7}
      >
        <View style={styles.micWrapper}>
          {isListening && (
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: pulseAnim }],
                  opacity: glowAnim,
                },
              ]}
            />
          )}
          <View style={[styles.micCircle, isListening && styles.micCircleActive]}>
            <Icon
              name={isListening ? 'mic' : 'mic-outline'}
              size={26}
              color={isListening ? '#FFFFFF' : colors.primary}
            />
          </View>
        </View>

        <Text style={[styles.label, isListening && styles.labelActive]}>
          {isListening ? 'Tap to stop' : 'Tap to dictate'}
        </Text>

        {isListening && (
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  transcriptRow: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  transcriptText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  toolbarActive: {
    backgroundColor: colors.error + '08',
  },
  micWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
  },
  pulseRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.error,
  },
  micCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  micCircleActive: {
    backgroundColor: colors.error,
    borderColor: colors.error,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
    marginLeft: 12,
    flex: 1,
  },
  labelActive: {
    color: colors.error,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error + '18',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.error,
    marginRight: 4,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.error,
    letterSpacing: 1,
  },
});

export default DictationButton;
