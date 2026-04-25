import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { colors, spacing, typography } from '../../theme';
import ShimmerLogo from '../../components/common/ShimmerLogo';

const { width } = Dimensions.get('window');
const logo = require('../../assets/images/LegacyApp_AppIconnn.png');

interface WelcomeScreenProps {
  navigation: any;
}

const features = [
  {
    icon: '\u{1F4D6}',
    title: 'Preserve Your LetterLegacy',
    text: 'Create meaningful stories that will last a lifetime',
    color: colors.primary,
    bgColor: colors.primaryLight + '30',
  },
  {
    icon: '\u{270F}\u{FE0F}',
    title: 'Easy Story Creation',
    text: 'Use templates and AI prompts to guide your storytelling',
    color: colors.secondary,
    bgColor: colors.secondaryLight + '30',
  },
  {
    icon: '\u{1F49C}',
    title: 'Share with Loved Ones',
    text: 'Schedule delivery for special moments or legacy access',
    color: colors.accent,
    bgColor: colors.accentLight + '30',
  },
];

const WelcomeScreen = ({ navigation }: WelcomeScreenProps) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Hero section with colored background */}
      <View style={styles.heroBg}>
        <View style={styles.heroInner}>
          <View style={styles.logoContainer}>
            <ShimmerLogo source={logo} size={110} borderRadius={28} />
          </View>
          <Text style={styles.title}>LetterLegacy</Text>
          <Text style={styles.tagline}>
            Preserve your stories.{'\n'}Share them with the ones you love.
          </Text>
        </View>
      </View>

      {/* Feature cards */}
      <View style={styles.features}>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureCard}>
            <View style={[styles.featureIconContainer, { backgroundColor: feature.bgColor }]}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { color: feature.color }]}>{feature.title}</Text>
              <Text style={styles.featureText}>{feature.text}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate('Signup')}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryButtonText}>Get Started</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryButtonText}>I already have an account</Text>
        </TouchableOpacity>
      </View>

      {/* Footer slogan */}
      <Text style={styles.footer}>Powered by Unending Souls</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  heroBg: {
    backgroundColor: colors.primary,
    paddingTop: 70,
    paddingBottom: 40,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroInner: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  logoContainer: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  title: {
    fontSize: 38,
    fontWeight: typography.fontWeight.bold,
    color: colors.surface,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: typography.fontSize.base,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    lineHeight: 24,
  },
  features: {
    paddingHorizontal: spacing.lg,
    marginTop: 32,
    marginBottom: 8,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  featureIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  featureIcon: {
    fontSize: 24,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: 3,
  },
  featureText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 0.3,
  },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  footer: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: typography.fontSize.xs,
    marginTop: 28,
    letterSpacing: 0.5,
  },
});

export default WelcomeScreen;
