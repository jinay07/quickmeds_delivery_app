import React from 'react';
import { View, Text, StyleSheet, Platform, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import BackButton from '../../components/BackButton';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';

export default function Ratings() {
  const navigation = useNavigation();
  const { userData, currentUser } = useAuth();
  const [reviews, setReviews] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    navigation.setOptions({
      headerTitle: 'My Ratings',
      headerTitleAlign: 'center',
      headerShown: true,
      headerStyle: {
        backgroundColor: '#fff',
        ...(Platform.OS === 'ios' && {
          shadowColor: 'transparent',
          shadowOpacity: 0,
        }),
      },
      headerTitleStyle: {
        fontSize: 18,
        fontFamily: 'sora_sbold',
        color: Colors.primary
      },
      headerLeft: () => <BackButton customStyle={{ marginLeft: 0 }} />,
    });
  }, [navigation]);

  React.useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, 'deliveryPartners', currentUser.uid, 'reviews'),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setReviews(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [currentUser]);

  const rating = userData?.averageRating || 0;

  const renderReview = ({ item }: { item: any }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <Text style={styles.reviewName}>{item.customerName}</Text>
        <Text style={styles.reviewDate}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <View style={styles.reviewStars}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons 
            key={star} 
            name={star <= item.rating ? "star" : "star-outline"} 
            size={16} 
            color="#FF9800" 
          />
        ))}
      </View>
      {item.message ? (
        <Text style={styles.reviewMessage}>{item.message}</Text>
      ) : (
        <Text style={[styles.reviewMessage, { fontStyle: 'italic', color: '#999' }]}>
          No written feedback provided.
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.ratingCard}>
        <Text style={styles.ratingScore}>{rating > 0 ? rating.toFixed(1) : 'New'}</Text>
        <View style={styles.starsContainer}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Ionicons 
              key={star} 
              name={star <= rating ? "star" : (star - 0.5 <= rating ? "star-half" : "star-outline")} 
              size={32} 
              color="#FF9800" 
            />
          ))}
        </View>
        <Text style={styles.ratingLabel}>Overall Average Rating ({userData?.ratingCount || 0} reviews)</Text>
      </View>

      <Text style={styles.sectionTitle}>Recent Reviews</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 20 }} />
      ) : reviews.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubble-ellipses-outline" size={48} color="#ddd" />
          <Text style={styles.emptyTitle}>No Reviews Yet</Text>
          <Text style={styles.emptySubtitle}>
            Customer reviews will appear here once you complete more deliveries.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item.id}
          renderItem={renderReview}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  ratingCard: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#eee',
  },
  ratingScore: {
    fontFamily: 'sora_sbold',
    fontSize: 48,
    color: '#333',
    marginBottom: 10,
  },
  starsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  ratingLabel: {
    fontFamily: 'sora',
    fontSize: 14,
    color: '#666',
  },
  sectionTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 18,
    color: '#333',
    marginBottom: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  reviewCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reviewName: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: '#333',
  },
  reviewDate: {
    fontFamily: 'sora',
    fontSize: 12,
    color: '#999',
  },
  reviewStars: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  reviewMessage: {
    fontFamily: 'sora',
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  }
});
