import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIES = [
  { id: 'All', name: 'All', icon: 'apps' },
  { id: 'SSC', name: 'SSC', icon: 'briefcase' },
  { id: 'Banking', name: 'Banking', icon: 'card' },
  { id: 'Railway', name: 'Railway', icon: 'train' },
  { id: 'Teaching', name: 'Teaching', icon: 'school' },
  { id: 'Defence', name: 'Defence', icon: 'shield' },
  { id: 'State', name: 'State', icon: 'business' },
];

export default function Home() {
  const router = useRouter();
  const [exams, setExams] = useState<any[]>([]);
  const [filteredExams, setFilteredExams] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<string[]>([]);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchExams();
      fetchSubscriptions();
    }
  }, [user]);

  useEffect(() => {
    filterExams();
  }, [selectedCategory, searchQuery, exams]);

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

  const fetchExams = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/exams`);
      if (!response.ok) throw new Error('Failed to fetch exams');
      const data = await response.json();
      setExams(data);
      setFilteredExams(data);
    } catch (error) {
      console.error('Error fetching exams:', error);
      Alert.alert('Error', 'Failed to load exams');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchSubscriptions = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/user/${user.id}/subscriptions`);
      if (!response.ok) throw new Error('Failed to fetch subscriptions');
      const data = await response.json();
      setSubscriptions(data.map((exam: any) => exam._id));
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
    }
  };

  const filterExams = () => {
    let filtered = exams;

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(exam => exam.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(exam =>
        exam.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredExams(filtered);
  };

  const handleSubscribe = async (examId: string) => {
    try {
      const isSubscribed = subscriptions.includes(examId);
      
      if (isSubscribed) {
        const response = await fetch(`${BACKEND_URL}/api/subscriptions/${user.id}/${examId}`, {
          method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to unsubscribe');
        setSubscriptions(subscriptions.filter(id => id !== examId));
      } else {
        const response = await fetch(`${BACKEND_URL}/api/subscriptions?user_id=${user.id}&exam_id=${examId}`, {
          method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to subscribe');
        setSubscriptions([...subscriptions, examId]);
      }
    } catch (error) {
      console.error('Error toggling subscription:', error);
      Alert.alert('Error', 'Failed to update subscription');
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchExams();
    fetchSubscriptions();
  };

  if (loading) {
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
        <View>
          <Text style={styles.greeting}>Hello, {user?.name}!</Text>
          <Text style={styles.subGreeting}>Find your next opportunity</Text>
        </View>
        <TouchableOpacity style={styles.filterButton}>
          <Ionicons name="options" size={24} color="#1A1A1A" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search exams..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
        contentContainerStyle={styles.categoriesContent}
      >
        {CATEGORIES.map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryChip,
              selectedCategory === category.id && styles.categoryChipSelected,
            ]}
            onPress={() => setSelectedCategory(category.id)}
          >
            <Ionicons
              name={category.icon as any}
              size={18}
              color={selectedCategory === category.id ? '#FFF' : '#666'}
            />
            <Text
              style={[
                styles.categoryChipText,
                selectedCategory === category.id && styles.categoryChipTextSelected,
              ]}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Exams List */}
      <ScrollView
        style={styles.examsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2196F3']} />
        }
      >
        <View style={styles.examsGrid}>
          {filteredExams.map((exam) => (
            <View key={exam._id} style={styles.examCard}>
              <View style={styles.examHeader}>
                <View style={styles.examIconContainer}>
                  <Ionicons name="school" size={24} color="#2196F3" />
                </View>
                <View style={styles.examBadge}>
                  <Text style={styles.examBadgeText}>{exam.category}</Text>
                </View>
              </View>

              <Text style={styles.examName}>{exam.name}</Text>
              <Text style={styles.examDescription} numberOfLines={2}>
                {exam.description || 'No description available'}
              </Text>

              <View style={styles.examDetails}>
                <View style={styles.examDetailItem}>
                  <Ionicons name="school" size={14} color="#666" />
                  <Text style={styles.examDetailText}>{exam.qualification_required}</Text>
                </View>
                <View style={styles.examDetailItem}>
                  <Ionicons name="location" size={14} color="#666" />
                  <Text style={styles.examDetailText}>{exam.state}</Text>
                </View>
              </View>

              <View style={styles.examFooter}>
                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={() => router.push(`/exam-details?id=${exam._id}`)}
                >
                  <Text style={styles.detailsButtonText}>Details</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.subscribeButton,
                    subscriptions.includes(exam._id) && styles.subscribedButton,
                  ]}
                  onPress={() => handleSubscribe(exam._id)}
                >
                  <Ionicons
                    name={subscriptions.includes(exam._id) ? 'bookmark' : 'bookmark-outline'}
                    size={20}
                    color={subscriptions.includes(exam._id) ? '#FFF' : '#2196F3'}
                  />
                  <Text
                    style={[
                      styles.subscribeButtonText,
                      subscriptions.includes(exam._id) && styles.subscribedButtonText,
                    ]}
                  >
                    {subscriptions.includes(exam._id) ? 'Subscribed' : 'Subscribe'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {filteredExams.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="search" size={64} color="#CCC" />
            <Text style={styles.emptyText}>No exams found</Text>
            <Text style={styles.emptySubText}>Try adjusting your filters</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFF',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  subGreeting: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
  },
  categoriesScroll: {
    maxHeight: 60,
  },
  categoriesContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    gap: 6,
  },
  categoryChipSelected: {
    backgroundColor: '#2196F3',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#666',
  },
  categoryChipTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
  examsList: {
    flex: 1,
    marginTop: 16,
  },
  examsGrid: {
    paddingHorizontal: 20,
    gap: 16,
    paddingBottom: 20,
  },
  examCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  examIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  examBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  examBadgeText: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
  },
  examName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  examDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  examDetails: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  examDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  examDetailText: {
    fontSize: 12,
    color: '#666',
  },
  examFooter: {
    flexDirection: 'row',
    gap: 8,
  },
  detailsButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2196F3',
    alignItems: 'center',
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  subscribeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    gap: 6,
  },
  subscribedButton: {
    backgroundColor: '#2196F3',
  },
  subscribeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  subscribedButtonText: {
    color: '#FFF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
});
