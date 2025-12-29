import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DOCUMENT_TYPES = [
  { id: 'photo', name: 'Photo', icon: 'image', color: '#4CAF50' },
  { id: 'signature', name: 'Signature', icon: 'create', color: '#2196F3' },
  { id: 'certificate', name: 'Certificates', icon: 'document-text', color: '#FF9800' },
  { id: 'other', name: 'Other', icon: 'folder', color: '#9C27B0' },
];

export default function Documents() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const storedDocs = await AsyncStorage.getItem('user_documents');
      if (storedDocs) {
        setDocuments(JSON.parse(storedDocs));
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveDocuments = async (docs: any[]) => {
    try {
      await AsyncStorage.setItem('user_documents', JSON.stringify(docs));
      setDocuments(docs);
    } catch (error) {
      console.error('Error saving documents:', error);
      Alert.alert('Error', 'Failed to save document');
    }
  };

  const handleAddPhoto = async (type: string) => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please allow access to photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        const newDoc = {
          id: Date.now().toString(),
          type,
          name: `${type}_${Date.now()}`,
          data: `data:image/jpeg;base64,${result.assets[0].base64}`,
          createdAt: new Date().toISOString(),
        };
        saveDocuments([...documents, newDoc]);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleTakePhoto = async (type: string) => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please allow camera access');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        const newDoc = {
          id: Date.now().toString(),
          type,
          name: `${type}_${Date.now()}`,
          data: `data:image/jpeg;base64,${result.assets[0].base64}`,
          createdAt: new Date().toISOString(),
        };
        saveDocuments([...documents, newDoc]);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const handleDeleteDocument = (docId: string) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this document?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updatedDocs = documents.filter(doc => doc.id !== docId);
            saveDocuments(updatedDocs);
          },
        },
      ]
    );
  };

  const showAddOptions = (type: string) => {
    Alert.alert(
      'Add Document',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: () => handleTakePhoto(type) },
        { text: 'Choose from Gallery', onPress: () => handleAddPhoto(type) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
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
        <Text style={styles.headerTitle}>Document Vault</Text>
        <Text style={styles.headerSubtitle}>Store your documents securely</Text>
      </View>

      <ScrollView style={styles.content}>
        {DOCUMENT_TYPES.map((docType) => {
          const typeDocuments = documents.filter(doc => doc.type === docType.id);
          return (
            <View key={docType.id} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <View style={[styles.sectionIcon, { backgroundColor: docType.color + '20' }]}>
                    <Ionicons name={docType.icon as any} size={20} color={docType.color} />
                  </View>
                  <Text style={styles.sectionTitle}>{docType.name}</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{typeDocuments.length}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: docType.color }]}
                  onPress={() => showAddOptions(docType.id)}
                >
                  <Ionicons name="add" size={20} color="#FFF" />
                </TouchableOpacity>
              </View>

              {typeDocuments.length === 0 ? (
                <View style={styles.emptySection}>
                  <Text style={styles.emptySectionText}>No {docType.name.toLowerCase()} added</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.documentsScroll}>
                  {typeDocuments.map((doc) => (
                    <View key={doc.id} style={styles.documentCard}>
                      <Image source={{ uri: doc.data }} style={styles.documentImage} />
                      <View style={styles.documentOverlay}>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDeleteDocument(doc.id)}
                        >
                          <Ionicons name="trash" size={18} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          );
        })}

        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#2196F3" />
          <Text style={styles.infoText}>
            All documents are stored locally on your device and are not uploaded to any server.
          </Text>
        </View>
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
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  countBadge: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySection: {
    backgroundColor: '#FFF',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptySectionText: {
    fontSize: 14,
    color: '#999',
  },
  documentsScroll: {
    marginLeft: -20,
    paddingLeft: 20,
  },
  documentCard: {
    width: 120,
    height: 160,
    marginRight: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFF',
  },
  documentImage: {
    width: '100%',
    height: '100%',
  },
  documentOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 8,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(244, 67, 54, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1976D2',
    lineHeight: 20,
  },
});
