import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { setUser } from '../../store/store';
import { RootState } from '../../store/store';
import { User } from '../../types';
import Card from '../../components/common/Card';

export default function RoleSelectionScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.app.user);

  const handleRoleSelection = (role: 'user' | 'owner') => {
    if (currentUser) {
      const updatedUser: User = {
        ...currentUser,
        role,
      };
      dispatch(setUser(updatedUser));
      
      if (role === 'user') {
        navigation.replace('UserTabs');
      } else {
        navigation.replace('OwnerTabs');
      }
    }
  };

  return (
    <ScrollView style={styles.container}>
      <LinearGradient
        colors={['#007AFF', '#0056CC']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Ionicons name="person-circle-outline" size={60} color="#fff" />
          <Text style={styles.headerTitle}>ユーザータイプを選択</Text>
          <Text style={styles.headerSubtitle}>
            {currentUser?.nickname}さん、どのようにご利用されますか？
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.roleCard}
          onPress={() => handleRoleSelection('user')}
          activeOpacity={0.8}
        >
          <Card style={styles.card}>
            <View style={styles.roleIconContainer}>
              <LinearGradient
                colors={['#4CAF50', '#45A049']}
                style={styles.roleIcon}
              >
                <Ionicons name="car-outline" size={40} color="#fff" />
              </LinearGradient>
            </View>
            
            <Text style={styles.roleTitle}>駐車場を借りる</Text>
            <Text style={styles.roleDescription}>
              空いている駐車場を検索して予約できます
            </Text>
            
            <View style={styles.features}>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.featureText}>地図で駐車場を検索</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.featureText}>簡単予約・決済</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.featureText}>予約履歴管理</Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.roleCard}
          onPress={() => handleRoleSelection('owner')}
          activeOpacity={0.8}
        >
          <Card style={styles.card}>
            <View style={styles.roleIconContainer}>
              <LinearGradient
                colors={['#FF9800', '#F57C00']}
                style={styles.roleIcon}
              >
                <Ionicons name="business-outline" size={40} color="#fff" />
              </LinearGradient>
            </View>
            
            <Text style={styles.roleTitle}>駐車場を貸す</Text>
            <Text style={styles.roleDescription}>
              空いている駐車場を登録して収益を得られます
            </Text>
            
            <View style={styles.features}>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#FF9800" />
                <Text style={styles.featureText}>駐車場を簡単登録</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#FF9800" />
                <Text style={styles.featureText}>予約管理・収益確認</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkmark-circle" size={16} color="#FF9800" />
                <Text style={styles.featureText}>料金設定の自由</Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            ※ 後からユーザータイプを変更することも可能です
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  content: {
    padding: 20,
  },
  roleCard: {
    marginBottom: 20,
  },
  card: {
    alignItems: 'center',
    padding: 24,
  },
  roleIconContainer: {
    marginBottom: 16,
  },
  roleIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  roleDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  features: {
    width: '100%',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
  },
  infoContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  infoText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
