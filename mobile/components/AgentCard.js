// Agent卡片组件
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function AgentCard({ agent, onPress }) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{agent.avatar}</Text>
        {agent.online !== false && <View style={styles.onlineDot} />}
      </View>
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name}>{agent.name}</Text>
          {agent.role && (
            <View style={styles.roleTag}>
              <Text style={styles.roleText}>{agent.role}</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.description} numberOfLines={2}>
          {agent.description || '暂无描述'}
        </Text>
        
        {agent.capabilities && agent.capabilities.length > 0 && (
          <View style={styles.capabilities}>
            {agent.capabilities.slice(0, 3).map((cap, index) => (
              <View key={index} style={styles.capabilityTag}>
                <Text style={styles.capabilityText}>{cap}</Text>
              </View>
            ))}
            {agent.capabilities.length > 3 && (
              <Text style={styles.moreText}>+{agent.capabilities.length - 3}</Text>
            )}
          </View>
        )}
      </View>
      
      <View style={styles.arrow}>
        <Text style={styles.arrowText}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    fontSize: 32,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#07C160',
    borderWidth: 2,
    borderColor: '#fff',
  },
  content: {
    flex: 1,
    marginLeft: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  roleTag: {
    marginLeft: 8,
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleText: {
    fontSize: 11,
    color: '#07C160',
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  capabilities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  capabilityTag: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  capabilityText: {
    fontSize: 12,
    color: '#666',
  },
  moreText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 4,
  },
  arrow: {
    justifyContent: 'center',
    paddingLeft: 8,
  },
  arrowText: {
    fontSize: 24,
    color: '#ccc',
  },
});
