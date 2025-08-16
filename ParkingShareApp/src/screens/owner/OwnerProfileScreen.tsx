import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { setUser } from '../../store/store';
import { RootState } from '../../store/store';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

export default function OwnerProfileScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.app.user);
  const [activeTab, setActiveTab] = useState<'profile' | 'revenue'>('profile');

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>ユーザー情報が見つかりません</Text>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert(
      'ログアウト',
      'ログアウトしますか？',
      [
        {
          text: 'キャンセル',
          style: 'cancel',
        },
        {
          text: 'ログアウト',
          style: 'destructive',
          onPress: () => {
            dispatch(setUser(null));
            navigation.reset({
              index: 0,
              routes: [{ name: 'Auth' }],
            });
          },
        },
      ]
    );
  };

  const handleRoleChange = () => {
    navigation.navigate('RoleSelection');
  };

  // ダミーの収益データ
  const revenueData = {
    today: 15000,
    thisWeek: 85000,
    thisMonth: 320000,
    total: 1250000,
  };

  const renderProfile = () => (
    <View style={styles.profileContent}>
      <Card style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          <LinearGradient
            colors={['#FF9800', '#F57C00']}
            style={styles.avatar}
          >
            <Ionicons name="business" size={40} color="#fff" />
          </LinearGradient>
        </View>
        
        <Text style={styles.userName}>{currentUser.nickname}</Text>
        <Text style={styles.userEmail}>{currentUser.email}</Text>
        <Text style={styles.userRole}>駐車場オーナー</Text>
        
        <View style={styles.userStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>3</Text>
            <Text style={styles.statLabel}>登録駐車場</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>156</Text>
            <Text style={styles.statLabel}>総予約数</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>4.8</Text>
            <Text style={styles.statLabel}>評価</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.settingsCard}>
        <Text style={styles.sectionTitle}>設定</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleRoleChange}>
          <View style={styles.settingLeft}>
            <Ionicons name="swap-horizontal-outline" size={20} color="#666" />
            <Text style={styles.settingText}>ユーザータイプ変更</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="notifications-outline" size={20} color="#666" />
            <Text style={styles.settingText}>通知設定</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="card-outline" size={20} color="#666" />
            <Text style={styles.settingText}>決済設定</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="help-circle-outline" size={20} color="#666" />
            <Text style={styles.settingText}>ヘルプ・サポート</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
      </Card>

      <Button
        title="ログアウト"
        onPress={handleLogout}
        variant="outline"
        style={styles.logoutButton}
      />
    </View>
  );

  const renderRevenue = () => (
    <View style={styles.revenueContent}>
      {/* 収益サマリー */}
      <Card style={styles.revenueCard}>
        <Text style={styles.sectionTitle}>収益サマリー</Text>
        
        <View style={styles.revenueGrid}>
          <View style={styles.revenueItem}>
            <Text style={styles.revenueLabel}>今日</Text>
            <Text style={styles.revenueValue}>¥{revenueData.today.toLocaleString()}</Text>
          </View>
          
          <View style={styles.revenueItem}>
            <Text style={styles.revenueLabel}>今週</Text>
            <Text style={styles.revenueValue}>¥{revenueData.thisWeek.toLocaleString()}</Text>
          </View>
          
          <View style={styles.revenueItem}>
            <Text style={styles.revenueLabel}>今月</Text>
            <Text style={styles.revenueValue}>¥{revenueData.thisMonth.toLocaleString()}</Text>
          </View>
          
          <View style={styles.revenueItem}>
            <Text style={styles.revenueLabel}>総収益</Text>
            <Text style={styles.revenueValue}>¥{revenueData.total.toLocaleString()}</Text>
          </View>
        </View>
      </Card>

      {/* 収益チャート（ダミー） */}
      <Card style={styles.chartCard}>
        <Text style={styles.sectionTitle}>収益推移</Text>
        <View style={styles.chartPlaceholder}>
          <Ionicons name="bar-chart-outline" size={60} color="#ccc" />
          <Text style={styles.chartText}>収益チャート</Text>
          <Text style={styles.chartSubtext}>詳細な収益分析は開発中です</Text>
        </View>
      </Card>

      {/* 収益アクション */}
      <Card style={styles.actionCard}>
        <Text style={styles.sectionTitle}>収益管理</Text>
        
        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionLeft}>
            <Ionicons name="download-outline" size={20} color="#007AFF" />
            <Text style={styles.actionText}>収益レポートをダウンロード</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionLeft}>
            <Ionicons name="card-outline" size={20} color="#4CAF50" />
            <Text style={styles.actionText}>出金申請</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionLeft}>
            <Ionicons name="receipt-outline" size={20} color="#FF9800" />
            <Text style={styles.actionText}>請求書・領収書</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
      </Card>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ヘッダー */}
      <LinearGradient
        colors={['#FF9800', '#F57C00']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>オーナー管理</Text>
      </LinearGradient>

      {/* タブ */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'profile' && styles.activeTab]}
          onPress={() => setActiveTab('profile')}
        >
          <Ionicons 
            name="person-outline" 
            size={20} 
            color={activeTab === 'profile' ? '#FF9800' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'profile' && styles.activeTabText]}>
            プロフィール
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'revenue' && styles.activeTab]}
          onPress={() => setActiveTab('revenue')}
        >
          <Ionicons 
            name="trending-up-outline" 
            size={20} 
            color={activeTab === 'revenue' ? '#FF9800' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'revenue' && styles.activeTabText]}>
            収益管理
          </Text>
        </TouchableOpacity>
      </View>

      {/* コンテンツ */}
      <ScrollView style={styles.content}>
        {activeTab === 'profile' ? renderProfile() : renderRevenue()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#fff3e0',
  },
  tabText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#FF9800',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  profileContent: {
    gap: 16,
  },
  profileCard: {
    alignItems: 'center',
    padding: 24,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: '#FF9800',
    fontWeight: '600',
    marginBottom: 20,
  },
  userStats: {
    flexDirection: 'row',
    gap: 40,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  settingsCard: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  logoutButton: {
    marginTop: 20,
  },
  revenueContent: {
    gap: 16,
  },
  revenueCard: {
    marginBottom: 16,
  },
  revenueGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  revenueItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  revenueLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  revenueValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  chartCard: {
    marginBottom: 16,
  },
  chartPlaceholder: {
    alignItems: 'center',
    padding: 40,
  },
  chartText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  chartSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  actionCard: {
    gap: 8,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
});
