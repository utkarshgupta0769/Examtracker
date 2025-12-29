import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

const ALERT_TYPES = {
  form_open: { icon: 'document-text', color: '#4CAF50', label: 'Form Open' },
  last_date: { icon: 'time', color: '#FF9800', label: 'Last Date' },
  admit_card: { icon: 'card', color: '#2196F3', label: 'Admit Card' },
  exam_date: { icon: 'calendar', color: '#9C27B0', label: 'Exam Date' },
  result: { icon: 'trophy', color: '#F44336', label: 'Result' },
};

export default function Alerts() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchAlerts();
    }
  }, [user]);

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

  const fetchAlerts = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/user/${user.id}/alerts`);
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      setAlerts(data);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarkAsRead = async (alertId: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/alerts/${alertId}/read`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to mark as read');
      setAlerts(alerts.map(alert => 
        alert._id === alertId ? { ...alert, is_read: true } : alert
      ));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open link');
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Text style={styles.headerSubtitle}>
          {alerts.filter(a => !a.is_read).length} unread
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2196F3']} />
        }
      >
        {alerts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No notifications</Text>
            <Text style={styles.emptySubText}>You'll see exam updates here</Text>
          </View>
        ) : (
          <View style={styles.alertsList}>
            {alerts.map((alert) => {
              const alertType = ALERT_TYPES[alert.notice_type as keyof typeof ALERT_TYPES] || ALERT_TYPES.form_open;
              return (
                <TouchableOpacity
                  key={alert._id}
                  style={[
                    styles.alertCard,
                    !alert.is_read && styles.alertCardUnread,
                  ]}
                  onPress={() => handleMarkAsRead(alert._id)}
                >
                  <View style={[styles.alertIcon, { backgroundColor: alertType.color + '20' }]}>
                    <Ionicons name={alertType.icon as any} size={24} color={alertType.color} />
                  </View>

                  <View style={styles.alertContent}>
                    <View style={styles.alertHeader}>
                      <View style={[styles.alertTypeBadge, { backgroundColor: alertType.color }]}>
                        <Text style={styles.alertTypeBadgeText}>{alertType.label}</Text>
                      </View>
                      {!alert.is_read && <View style={styles.unreadDot} />}
                    </View>

                    <Text style={styles.alertExamName}>{alert.exam_name}</Text>
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                    <Text style={styles.alertMessage} numberOfLines={2}>
                      {alert.message}
                    </Text>

                    <View style={styles.alertFooter}>
                      <Text style={styles.alertTime}>
                        {format(new Date(alert.created_at), 'MMM dd, yyyy')}
                      </Text>
                      <TouchableOpacity
                        style={styles.viewButton}
                        onPress={() => handleOpenLink(alert.url)}
                      >
                        <Text style={styles.viewButtonText}>View Details</Text>
                        <Ionicons name="arrow-forward" size={14} color="#2196F3" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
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
    backgroundColor: '#FFF',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 20,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  alertsList: {
    padding: 20,
    gap: 12,
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  alertCardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  alertIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  alertTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  alertTypeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2196F3',
  },
  alertExamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
    marginBottom: 8,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTime: {
    fontSize: 12,
    color: '#999',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2196F3',
  },
});
