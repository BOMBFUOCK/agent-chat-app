// 创建群聊页面
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useChatStore } from '../store/chatStore';
import { createGroup, CURRENT_USER } from '../services/api';

export default function CreateGroupScreen() {
  const navigation = useNavigation();
  const { agents, fetchAgents, addGroup } = useChatStore();
  const [groupName, setGroupName] = useState('');
  const [selectedAgents, setSelectedAgents] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, []);

  const toggleAgent = (agent) => {
    setSelectedAgents(prev => {
      const isSelected = prev.some(a => a.id === agent.id);
      if (isSelected) {
        return prev.filter(a => a.id !== agent.id);
      } else {
        return [...prev, agent];
      }
    });
  };

  const handleCreate = async () => {
    if (!groupName.trim()) {
      Alert.alert('提示', '请输入群名称');
      return;
    }
    
    if (selectedAgents.length === 0) {
      Alert.alert('提示', '请选择至少一个群成员');
      return;
    }
    
    setIsCreating(true);
    
    try {
      const memberIds = selectedAgents.map(a => a.id);
      const result = await createGroup(groupName.trim(), memberIds);
      
      if (result.success) {
        // 更新本地状态
        addGroup(result.group);
        
        Alert.alert('成功', '群聊创建成功', [
          {
            text: '确定',
            onPress: () => navigation.goBack()
          }
        ]);
      } else {
        Alert.alert('错误', result.error || '创建失败');
      }
    } catch (error) {
      Alert.alert('错误', '创建群聊失败');
    } finally {
      setIsCreating(false);
    }
  };

  const renderAgentItem = ({ item }) => {
    const isSelected = selectedAgents.some(a => a.id === item.id);
    return (
      <TouchableOpacity
        style={[styles.agentItem, isSelected && styles.agentItemSelected]}
        onPress={() => toggleAgent(item)}
      >
        <View style={styles.agentAvatar}>
          <Text style={styles.agentAvatarText}>{item.avatar}</Text>
        </View>
        <View style={styles.agentInfo}>
          <Text style={styles.agentName}>{item.name}</Text>
          <Text style={styles.agentDesc} numberOfLines={1}>
            {item.description || item.role}
          </Text>
        </View>
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* 群名称输入 */}
      <View style={styles.nameInputContainer}>
        <Text style={styles.label}>群名称</Text>
        <TextInput
          style={styles.nameInput}
          placeholder="请输入群名称"
          value={groupName}
          onChangeText={setGroupName}
          maxLength={20}
          placeholderTextColor="#999"
        />
      </View>
      
      {/* 成员选择 */}
      <View style={styles.memberContainer}>
        <View style={styles.memberHeader}>
          <Text style={styles.label}>选择成员</Text>
          <Text style={styles.memberCount}>
            已选择 {selectedAgents.length} 人
          </Text>
        </View>
        
        <FlatList
          data={agents}
          keyExtractor={(item) => item.id}
          renderItem={renderAgentItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>暂无Agent</Text>
            </View>
          }
        />
      </View>
      
      {/* 创建按钮 */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.createButton,
            (!groupName.trim() || selectedAgents.length === 0 || isCreating) && styles.createButtonDisabled
          ]}
          onPress={handleCreate}
          disabled={!groupName.trim() || selectedAgents.length === 0 || isCreating}
        >
          <Text style={styles.createButtonText}>
            {isCreating ? '创建中...' : '创建群聊'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  nameInputContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  nameInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  memberContainer: {
    flex: 1,
    marginTop: 16,
    backgroundColor: '#fff',
  },
  memberHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  memberCount: {
    fontSize: 14,
    color: '#07C160',
  },
  listContent: {
    paddingBottom: 20,
  },
  agentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  agentItemSelected: {
    backgroundColor: '#e8f5e9',
  },
  agentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  agentAvatarText: {
    fontSize: 24,
  },
  agentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  agentName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  agentDesc: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#07C160',
    borderColor: '#07C160',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 68,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  footer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  createButton: {
    backgroundColor: '#07C160',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
