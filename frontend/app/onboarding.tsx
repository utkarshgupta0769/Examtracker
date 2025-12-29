import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

const QUALIFICATIONS = ['10th', '12th', 'Graduate', 'Post-Graduate'];
const CATEGORIES = [
  { id: 'SSC', name: 'SSC', icon: 'briefcase' },
  { id: 'Banking', name: 'Banking', icon: 'card' },
  { id: 'Railway', name: 'Railway', icon: 'train' },
  { id: 'Teaching', name: 'Teaching', icon: 'school' },
  { id: 'Defence', name: 'Defence', icon: 'shield' },
  { id: 'State', name: 'State Govt', icon: 'business' },
];

const STATES = [
  'All-India', 'Andhra Pradesh', 'Bihar', 'Gujarat', 'Haryana', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'West Bengal'
];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [qualification, setQualification] = useState('');
  const [state, setState] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter(i => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!name || !phone) {
        Alert.alert('Error', 'Please enter your name and phone number');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!qualification || !state) {
        Alert.alert('Error', 'Please select your qualification and state');
        return;
      }
      setStep(3);
    }
  };

  const handleComplete = async () => {
    if (interests.length === 0) {
      Alert.alert('Error', 'Please select at least one category');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          age: age ? parseInt(age) : null,
          qualification,
          state,
          interests,
        }),
      });

      if (!response.ok) throw new Error('Registration failed');
      
      const userData = await response.json();
      await AsyncStorage.setItem('user_data', JSON.stringify(userData));
      
      router.replace('/home');
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Error', 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.progressContainer}>
              <View style={[styles.progressDot, step >= 1 && styles.progressDotActive]} />
              <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
              <View style={[styles.progressDot, step >= 2 && styles.progressDotActive]} />
              <View style={[styles.progressLine, step >= 3 && styles.progressLineActive]} />
              <View style={[styles.progressDot, step >= 3 && styles.progressDotActive]} />
            </View>
            <Text style={styles.stepText}>Step {step} of 3</Text>
          </View>

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>Welcome to ExamTracker</Text>
              <Text style={styles.description}>Let's get to know you better</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  value={name}
                  onChangeText={setName}
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your phone number"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Age (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your age"
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholderTextColor="#999"
                />
              </View>
            </View>
          )}

          {/* Step 2: Qualification & State */}
          {step === 2 && (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>Your Eligibility</Text>
              <Text style={styles.description}>Help us show you relevant exams</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Highest Qualification *</Text>
                <View style={styles.chipsContainer}>
                  {QUALIFICATIONS.map((qual) => (
                    <TouchableOpacity
                      key={qual}
                      style={[
                        styles.chip,
                        qualification === qual && styles.chipSelected,
                      ]}
                      onPress={() => setQualification(qual)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          qualification === qual && styles.chipTextSelected,
                        ]}
                      >
                        {qual}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Preferred State *</Text>
                <ScrollView style={styles.stateList} nestedScrollEnabled>
                  {STATES.map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.stateItem,
                        state === st && styles.stateItemSelected,
                      ]}
                      onPress={() => setState(st)}
                    >
                      <Text
                        style={[
                          styles.stateText,
                          state === st && styles.stateTextSelected,
                        ]}
                      >
                        {st}
                      </Text>
                      {state === st && (
                        <Ionicons name="checkmark-circle" size={20} color="#2196F3" />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}

          {/* Step 3: Interests */}
          {step === 3 && (
            <View style={styles.stepContainer}>
              <Text style={styles.title}>Your Interests</Text>
              <Text style={styles.description}>Select exam categories you're interested in</Text>

              <View style={styles.categoriesContainer}>
                {CATEGORIES.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryCard,
                      interests.includes(category.id) && styles.categoryCardSelected,
                    ]}
                    onPress={() => toggleInterest(category.id)}
                  >
                    <View
                      style={[
                        styles.categoryIconContainer,
                        interests.includes(category.id) && styles.categoryIconContainerSelected,
                      ]}
                    >
                      <Ionicons
                        name={category.icon as any}
                        size={32}
                        color={interests.includes(category.id) ? '#FFF' : '#2196F3'}
                      />
                    </View>
                    <Text
                      style={[
                        styles.categoryName,
                        interests.includes(category.id) && styles.categoryNameSelected,
                      ]}
                    >
                      {category.name}
                    </Text>
                    {interests.includes(category.id) && (
                      <View style={styles.checkMark}>
                        <Ionicons name="checkmark" size={16} color="#FFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer Buttons */}
        <View style={styles.footer}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setStep(step - 1)}
            >
              <Ionicons name="arrow-back" size={20} color="#2196F3" />
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.nextButton, step === 1 && styles.nextButtonFull]}
            onPress={step === 3 ? handleComplete : handleNext}
            disabled={loading}
          >
            <Text style={styles.nextText}>
              {loading ? 'Loading...' : step === 3 ? 'Complete' : 'Next'}
            </Text>
            {!loading && <Ionicons name="arrow-forward" size={20} color="#FFF" />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    marginTop: 24,
    marginBottom: 32,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E0E0E0',
  },
  progressDotActive: {
    backgroundColor: '#2196F3',
  },
  progressLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },
  progressLineActive: {
    backgroundColor: '#2196F3',
  },
  stepText: {
    fontSize: 14,
    color: '#666',
  },
  stepContainer: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1A1A1A',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFF',
  },
  chipSelected: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  chipText: {
    fontSize: 14,
    color: '#666',
  },
  chipTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
  stateList: {
    maxHeight: 300,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
  },
  stateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  stateItemSelected: {
    backgroundColor: '#E3F2FD',
  },
  stateText: {
    fontSize: 16,
    color: '#1A1A1A',
  },
  stateTextSelected: {
    fontWeight: '600',
    color: '#2196F3',
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  categoryCard: {
    width: '47%',
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
  },
  categoryCardSelected: {
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  categoryIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryIconContainerSelected: {
    backgroundColor: '#2196F3',
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  categoryNameSelected: {
    color: '#2196F3',
  },
  checkMark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2196F3',
    gap: 8,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2196F3',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2196F3',
    gap: 8,
  },
  nextButtonFull: {
    flex: 1,
  },
  nextText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
