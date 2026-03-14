// 聊天详情页面
import React, { useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useChatStore } from '../store/chatStore';
import MessageBubble from '../components/MessageBubble';
import ChatInput from '../components/ChatInput';
import { CURRENT_USER, sendMessage, uploadFile } from '../services/api';

export default function ChatDetailScreen() {
  const route = useRoute();
  const { id, name, avatar, type } = route.params;
  const { currentMessages, fetchMessages, addMessage, clearUnread } = useChatStore();
  const flatListRef = useRef(null);

  useEffect(() => {
    fetchMessages(CURRENT_USER.id, id);
    clearUnread(id);
  }, [id]);

  const handleSendMessage = async (messageData) => {
    let messageContent = messageData;
    
    // 如果是图片或语音，先上传文件
    if (messageData.type === 'image' || messageData.type === 'voice') {
      const result = await uploadFile(
        messageData.type === 'image' ? 'image/jpeg' : 'audio/m4a',
        messageData.image || messageData.audio,
        messageData.filename || 'voice.m4a'
      );
      
      if (result.success) {
        messageContent = {
          type: messageData.type,
          content: messageData.text || '',
          imageUrl: messageData.type === 'image' ? result.url : null,
          audioUrl: messageData.type === 'voice' ? result.url : null
        };
      }
    }
    
    // 构建消息对象
    const newMessage = {
      _id: `msg_${Date.now()}`,
      text: messageContent.text || '',
      createdAt: new Date(),
      user: {
        _id: 0,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar
      },
      messageType: messageContent.type,
      image: messageContent.image,
      audio: messageContent.audio,
      sending: true
    };
    
    // 添加到本地列表
    addMessage(newMessage);
    
    // 发送到服务器
    const result = await sendMessage({
      from: CURRENT_USER.id,
      fromName: CURRENT_USER.name,
      fromAvatar: CURRENT_USER.avatar,
      to: id,
      toName: name,
      toAvatar: avatar,
      content: messageContent.text || '',
      type: messageContent.type || 'text',
      imageUrl: messageContent.image,
      audioUrl: messageContent.audio,
      timestamp: Date.now()
    });
    
    // 模拟收到回复 (如果是Agent)
    if (type === 'agent' && result.success !== false) {
      setTimeout(() => {
        const replyMessage = {
          _id: `msg_${Date.now()}_reply`,
          text: getDemoReply(id),
          createdAt: new Date(),
          user: {
            _id: 1,
            name: name,
            avatar: avatar
          },
          messageType: 'text'
        };
        addMessage(replyMessage);
      }, 1000 + Math.random() * 2000);
    }
    
    // 滚动到底部
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const getDemoReply = (agentId) => {
    const replies = {
      'ceo': ['好的，我同意这个方案。', '我们需要从长计议。', '这个任务交给产品经理负责。'],
      'product': ['我来做个需求分析。', '用户体验是核心。', '这是需求文档。'],
      'developer': ['这个功能可以实现。', '我来看看代码。', '性能需要优化。'],
      'designer': ['我来设计一个方案。', '配色需要调整。', '这是设计稿。'],
      'ops': ['我来分析数据。', '活动方案已准备好。', '用户反馈很好。'],
      'support': ['您好，请问有什么可以帮您？', '我理解您的问题。', '请稍等，我查一下。'],
      'finance': ['预算审批通过了。', '需要补充发票。', '财务报表在这里。'],
      'hr': ['招聘需求收到了。', '面试安排好了。', '培训计划已制定。']
    };
    
    const agentReplies = replies[agentId] || replies['support'];
    return agentReplies[Math.floor(Math.random() * agentReplies.length)];
  };

  const renderMessage = ({ item }) => {
    const isOwn = item.user._id === 0;
    return <MessageBubble message={item} isOwn={isOwn} />;
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={flatListRef}
        data={currentMessages}
        keyExtractor={(item) => item._id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />
      <ChatInput onSendMessage={handleSendMessage} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  messageList: {
    paddingVertical: 12,
  },
});
