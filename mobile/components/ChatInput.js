// 聊天输入框组件
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, Modal, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

export default function ChatInput({ onSendMessage }) {
  const [text, setText] = useState('');
  const [showExtra, setShowExtra] = useState(false);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const handleSend = () => {
    if (text.trim()) {
      onSendMessage({
        text: text.trim(),
        type: 'text'
      });
      setText('');
    }
  };

  // 选择图片
  const pickImage = async () => {
    setShowExtra(false);
    
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!permissionResult.granted) {
      Alert.alert('权限不足', '需要访问相册权限才能发送图片');
      return;
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    });
    
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base64 = `data:image/jpeg;base64,${asset.base64}`;
      
      onSendMessage({
        type: 'image',
        image: base64,
        filename: asset.fileName || 'image.jpg'
      });
    }
  };

  // 拍照
  const takePhoto = async () => {
    setShowExtra(false);
    
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (!permissionResult.granted) {
      Alert.alert('权限不足', '需要访问相机权限才能拍照');
      return;
    }
    
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      base64: true,
    });
    
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base64 = `data:image/jpeg;base64,${asset.base64}`;
      
      onSendMessage({
        type: 'image',
        image: base64,
        filename: 'photo.jpg'
      });
    }
  };

  // 开始录音
  const startRecording = async () => {
    setShowExtra(false);
    
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('权限不足', '需要麦克风权限才能录音');
        return;
      }
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(newRecording);
      setIsRecording(true);
      Alert.alert('录音中', '点击停止按钮结束录音', [
        { text: '停止', onPress: stopRecording }
      ]);
    } catch (error) {
      console.error('开始录音失败:', error);
      Alert.alert('错误', '无法开始录音');
    }
  };

  // 停止录音
  const stopRecording = async () => {
    if (!recording) return;
    
    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      
      const uri = recording.getURI();
      setRecording(null);
      
      // 读取音频文件并转为base64
      if (uri) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64
        });
        
        const audioBase64 = `data:audio/m4a;base64,${base64}`;
        
        onSendMessage({
          type: 'voice',
          audio: audioBase64,
          duration: 0 // 可以通过recording.getStatusAsync()获取时长
        });
      }
    } catch (error) {
      console.error('停止录音失败:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* 扩展功能面板 */}
      <Modal
        visible={showExtra}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExtra(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowExtra(false)}
        >
          <View style={styles.extraPanel}>
            <TouchableOpacity style={styles.extraItem} onPress={takePhoto}>
              <Text style={styles.extraIcon}>📷</Text>
              <Text style={styles.extraText}>拍照</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.extraItem} onPress={pickImage}>
              <Text style={styles.extraIcon}>🖼️</Text>
              <Text style={styles.extraText}>相册</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.extraItem} 
              onPress={isRecording ? stopRecording : startRecording}
            >
              <Text style={styles.extraIcon}>{isRecording ? '⏹️' : '🎤'}</Text>
              <Text style={styles.extraText}>{isRecording ? '录音中' : '语音'}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
      
      <View style={styles.inputRow}>
        {/* 更多功能按钮 */}
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={() => setShowExtra(!showExtra)}
        >
          <Text style={styles.actionIcon}>➕</Text>
        </TouchableOpacity>
        
        {/* 文本输入框 */}
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="发送消息..."
          multiline
          maxLength={500}
        />
        
        {/* 发送按钮 */}
        <TouchableOpacity 
          style={[styles.sendBtn, text.trim() ? styles.sendBtnActive : null]}
          onPress={handleSend}
          disabled={!text.trim()}
        >
          <Text style={[styles.sendText, text.trim() ? styles.sendTextActive : null]}>
            发送
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f8f8',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  actionBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  actionIcon: {
    fontSize: 24,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    maxHeight: 100,
    minHeight: 36,
  },
  sendBtn: {
    marginLeft: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
  },
  sendBtnActive: {
    backgroundColor: '#07C160',
  },
  sendText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '600',
  },
  sendTextActive: {
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  extraPanel: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  extraItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  extraIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  extraText: {
    fontSize: 12,
    color: '#666',
  },
});
