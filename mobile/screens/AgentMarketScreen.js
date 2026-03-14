// Agent市场页面
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useChatStore } from '../store/chatStore';
import AgentCard from '../components/AgentCard';

export default function AgentMarketScreen() {
  const navigation = useNavigation();
  const { agents, agentsLoading, fetchAgents } = useChatStore();
  const [searchText, setSearchText] = useState('');
  const [selectedRole, setSelectedRole] = useState('');

  useEffect(() => {
    fetchAgents();
  }, []);

  const filteredAgents = agents.filter(agent => {
    const matchesSearch = !searchText || 
      agent.name.toLowerCase().includes(searchText.toLowerCase()) ||
      agent.description?.toLowerCase().includes(searchText.toLowerCase());
    
    const matchesRole = !selectedRole || agent.role === selectedRole;
    
    return matchesSearch && matchesRole;
  });

  const roles = [
    { key: '', label: '全部' },
    { key: 'ceo', label: 'CEO' },
    { key: 'product', label: '产品' },
    { key: 'developer', label: '开发' },
    { key: 'designer', label: '设计' },
    { key: 'ops', label: '运营' },
    { key: 'support', label: '客服' },
  ];

  const renderAgent = ({ item }) => (
    <AgentCard 
      agent={item}
      onPress={() => navigation.navigate('ChatDetail', {
        id: item.id,
        name: item.name,
        avatar: item.avatar,
        type: 'agent'
      })}
    />
  );

  return (
    <View style={styles.container}>
      {/* 搜索框 */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="搜索Agent..."
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#999"
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      
      {/* 角色筛选 */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={roles}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterTag,
                selectedRole === item.key && styles.filterTagActive
              ]}
              onPress={() => setSelectedRole(item.key)}
            >
              <Text style={[
                styles.filterText,
                selectedRole === item.key && styles.filterTextActive
              ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filterList}
        />
      </View>
      
      {/* Agent列表 */}
      <FlatList
        data={filteredAgents}
        keyExtractor={(item) => item.id}
        renderItem={renderAgent}
        contentContainerStyle={styles.listContent}
        refreshing={agentsLoading}
        onRefresh={fetchAgents}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🤖</Text>
            <Text style={styles.emptyText}>暂无Agent</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 36,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#333',
  },
  clearIcon: {
    fontSize: 14,
    color: '#999',
    padding: 4,
  },
  filterContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  filterList: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterTag: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
  },
  filterTagActive: {
    backgroundColor: '#07C160',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
  },
});
