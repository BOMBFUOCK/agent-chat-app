// 消息气泡组件
import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Audio } from 'expo-av';

export default function MessageBubble({ message, isOwn }) {
  const [sound, setSound] = React.useState(null);
  
  const playAudio = async () => {
    if (message.audio) {
      try {
        const { sound: audioSound } = await Audio.Sound.createAsync(
          { uri: message.audio }
        );
        setSound(audioSound);
        await audioSound.playAsync();
        audioSound.setOnPlaybackStatusUpdate((status) => {
          if (status.didJustFinish) {
            audioSound.unloadAsync();
          }
        });
      } catch (error) {
        console.error('播放语音失败:', error);
      }
    }
  };

  const renderContent = () => {
    // 图片消息
    if (message.messageType === 'image' || message.image) {
      return (
        <Image
          source={{ uri: message.image }}
          style={styles.imageMessage}
          resizeMode="cover"
        />
      );
    }
    
    // 语音消息
    if (message.messageType === 'voice' || message.audio) {
      return (
        <TouchableOpacity onPress={playAudio} style={styles.voiceMessage}>
          <Text style={styles.voiceIcon}>🎤</Text>
          <Text style={styles.voiceText}>
            {message.audio ? '点击播放语音' : '语音消息'}
          </Text>
        </TouchableOpacity>
      );
    }
    
    // 文本消息
    return (
      <Text style={[
        styles.messageText,
        isOwn ? styles.ownText : styles.otherText
      ]}>
        {message.text}
      </Text>
    );
  };

  return (
    <View style={[
      styles.container,
      isOwn ? styles.ownContainer : styles.otherContainer
    ]}>
      {!isOwn && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {message.user?.avatar || '🤖'}
          </Text>
        </View>
      )}
      
      <View style={[
        styles.bubble,
        isOwn ? styles.ownBubble : styles.otherBubble
      ]}>
        {renderContent()}
      </View>
      
      {isOwn && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {message.user?.avatar || CURRENT_USER.avatar}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 4,
    paddingHorizontal: 12,
    alignItems: 'flex-end',
  },
  ownContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  avatarText: {
    fontSize: 24,
  },
  bubble: {
    maxWidth: '70%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  ownBubble: {
    backgroundColor: '#07C160',
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  ownText: {
    color: '#fff',
  },
  otherText: {
    color: '#333',
  },
  imageMessage: {
    width: 200,
    height: 150,
    borderRadius: 8,
  },
  voiceMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 100,
  },
  voiceIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  voiceText: {
    fontSize: 14,
    color: '#666',
  },
});
