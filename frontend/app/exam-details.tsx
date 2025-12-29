import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ExamDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [exam, setExam] = useState<any>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user && id) {
      fetchExamDetails();
      checkSubscription();
    }
  }, [user, id]);

  const loadUser = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const fetchExamDetails = async () => {
    try {
      const examResponse = await fetch(`${BACKEND_URL}/api/exams/${id}`);
      if (!examResponse.ok) throw new Error('Failed to fetch exam');
      const examData = await examResponse.json();
      setExam(examData);

      const noticesResponse = await fetch(`${BACKEND_URL}/api/exams/${id}/notices`);
      if (!noticesResponse.ok) throw new Error('Failed to fetch notices');
      const noticesData = await noticesResponse.json();
      setNotices(noticesData);
    } catch (error) {
      console.error('Error fetching exam details:', error);
      Alert.alert('Error', 'Failed to load exam details');
    } finally {
      setLoading(false);
    }
  };

  const checkSubscription = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/user/${user.id}/subscriptions`);
      if (!response.ok) throw new Error('Failed to fetch subscriptions');
      const data = await response.json();
      setIsSubscribed(data.some((sub: any) => sub._id === id));
    } catch (error) {
      console.error('Error checking subscription:', error);
    }
  };

  const handleSubscribe = async () => {
    try {
      if (isSubscribed) {
        const response = await fetch(`${BACKEND_URL}/api/subscriptions/${user.id}/${id}`, {
          method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to unsubscribe');
        setIsSubscribed(false);
        Alert.alert('Success', 'Unsubscribed successfully');
      } else {
        const response = await fetch(`${BACKEND_URL}/api/subscriptions?user_id=${user.id}&exam_id=${id}`, {
          method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to subscribe');
        setIsSubscribed(true);
        Alert.alert('Success', 'Subscribed successfully! You will receive notifications.');
      }
    } catch (error) {
      console.error('Error toggling subscription:', error);
      Alert.alert('Error', 'Failed to update subscription');
    }
  };

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open link');
    });
  };

  if (loading || !exam) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Exam Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Exam Header */}
        <View style={styles.examHeader}>
          <View style={styles.examIcon}>
            <Ionicons name="school" size={40} color="#2196F3" />
          </View>
          <Text style={styles.examName}>{exam.name}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{exam.category}</Text>
          </View>
        </View>

        {/* Exam Info */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Exam Information</Text>
          
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="school" size={20} color="#666" />
              <Text style={styles.infoLabel}>Qualification Required</Text>
              <Text style={styles.infoValue}>{exam.qualification_required}</Text>
            </View>

            {exam.age_limit && (
              <View style={styles.infoRow}>
                <Ionicons name="person" size={20} color="#666" />
                <Text style={styles.infoLabel}>Age Limit</Text>
                <Text style={styles.infoValue}>{exam.age_limit}</Text>
              </View>
            )}

            <View style={styles.infoRow}>
              <Ionicons name="location" size={20} color="#666" />
              <Text style={styles.infoLabel}>State</Text>
              <Text style={styles.infoValue}>{exam.state}</Text>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="link" size={20} color="#666" />
              <Text style={styles.infoLabel}>Official Website</Text>
              <TouchableOpacity onPress={() => handleOpenLink(exam.official_url)}>
                <Text style={styles.linkText}>Visit</Text>
              </TouchableOpacity>
            </View>
          </View>

          {exam.description && (
            <View style={styles.descriptionCard}>
              <Text style={styles.description}>{exam.description}</Text>
            </View>
          )}
        </View>

        {/* Notices */}
        <View style={styles.noticesSection}>
          <Text style={styles.sectionTitle}>Recent Notices</Text>
          
          {notices.length === 0 ? (
            <View style={styles.emptyNotices}>
              <Ionicons name="document-text-outline" size={48} color="#CCC" />
              <Text style={styles.emptyText}>No notices available</Text>
            </View>
          ) : (
            <View style={styles.noticesList}>
              {notices.map((notice) => (
                <TouchableOpacity
                  key={notice._id}
                  style={styles.noticeCard}
                  onPress={() => handleOpenLink(notice.url)}
                >
                  <View style={styles.noticeHeader}>
                    <View style={[styles.noticeTypeBadge, { backgroundColor: getNoticeColor(notice.type) }]}>
                      <Text style={styles.noticeTypeBadgeText}>{formatNoticeType(notice.type)}</Text>
                    </View>
                    <Text style={styles.noticeDate}>
                      {format(new Date(notice.published_at), 'MMM dd, yyyy')}
                    </Text>
                  </View>
                  <Text style={styles.noticeTitle}>{notice.title}</Text>
                  <View style={styles.noticeFooter}>
                    <Ionicons name="open-outline" size={16} color="#2196F3" />
                    <Text style={styles.viewLink}>View Details</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Subscribe Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.subscribeButton, isSubscribed && styles.subscribedButton]}
          onPress={handleSubscribe}
        >
          <Ionicons
            name={isSubscribed ? 'bookmark' : 'bookmark-outline'}
            size={24}
            color="#FFF"
          />
          <Text style={styles.subscribeButtonText}>
            {isSubscribed ? 'Subscribed' : 'Subscribe to Notifications'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const getNoticeColor = (type: string) => {
  const colors: { [key: string]: string } = {
    form_open: '#4CAF50',
    last_date: '#FF9800',
    admit_card: '#2196F3',
    exam_date: '#9C27B0',
    result: '#F44336',
  };
  return colors[type] || '#666';
};

const formatNoticeType = (type: string) => {
  const formatted: { [key: string]: string } = {
    form_open: 'Form Open',
    last_date: 'Last Date',
    admit_card: 'Admit Card',
    exam_date: 'Exam Date',
    result: 'Result',
  };
  return formatted[type] || type;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  content: {
    flex: 1,
  },
  examHeader: {
    backgroundColor: '#FFF',
    paddingVertical: 32,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  examIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  examName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  categoryBadge: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFF',
  },
  infoSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  descriptionCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  noticesSection: {
    padding: 20,
    paddingTop: 0,
  },
  emptyNotices: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
  noticesList: {
    gap: 12,
  },
  noticeCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
  },
  noticeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  noticeTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  noticeTypeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFF',
  },
  noticeDate: {
    fontSize: 12,
    color: '#999',
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  noticeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  footer: {
    padding: 20,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2196F3',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  subscribedButton: {
    backgroundColor: '#4CAF50',
  },
  subscribeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
