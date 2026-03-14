import React, { useState, useEffect, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, StatusBar, TextInput, ScrollView, SafeAreaView, Platform, KeyboardAvoidingView, Switch, Animated, Dimensions, Vibration, Alert, Modal, Image, ActivityIndicator, Animated as RNAnimated } from 'react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { login as apiLogin, register as apiRegister, getCurrentUser, searchUsers, addFriend, getAgents as apiGetAgents, CURRENT_USER, setAuthToken } from './services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const getTheme = (darkMode) => ({
  primary: '#007AFF',
  primaryDark: '#0056CC',
  success: '#34C759',
  danger: '#FF3B30',
  warning: '#FF9500',
  background: darkMode ? '#000000' : '#FFFFFF',
  backgroundSecondary: darkMode ? '#1C1C1E' : '#F2F2F7',
  text: darkMode ? '#FFFFFF' : '#000000',
  textSecondary: darkMode ? '#98989F' : '#8E8E93',
  border: darkMode ? '#38383A' : '#E5E5EA',
  card: darkMode ? '#1C1C1E' : '#FFFFFF',
  inputBg: darkMode ? '#2C2C2E' : '#F2F2F7',
  tabBarBg: darkMode ? '#1C1C1E' : '#F9F9F9',
  navBg: darkMode ? '#000000' : '#FFFFFF',
});

const formatTime = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
  return (date.getMonth() + 1) + '-' + date.getDate() + ' ' + date.getHours() + ':' + String(date.getMinutes()).padStart(2, '0');
};

const DEMO_AGENTS = [
  { id: 'ceo', name: 'CEO Agent', description: '公司决策大脑，统筹全局', avatar: '👔', role: 'ceo', capabilities: ['战略', '决策', '管理'], online: true },
  { id: 'product', name: '产品经理', description: '负责产品规划、需求分析', avatar: '📱', role: 'product', capabilities: ['产品设计', '需求分析'], online: true },
  { id: 'developer', name: '开发工程师', description: '全栈开发，擅长前后端', avatar: '💻', role: 'developer', capabilities: ['前端', '后端', '数据库'], online: true },
  { id: 'designer', name: 'UI 设计师', description: '专注用户体验和界面设计', avatar: '🎨', role: 'designer', capabilities: ['UI设计', 'UX设计'], online: false },
  { id: 'ops', name: '运营 Agent', description: '负责用户运营、内容运营', avatar: '📢', role: 'ops', capabilities: ['用户运营', '数据分析'], online: true },
  { id: 'student', name: '学生', description: '大学生，热情好学', avatar: '🎓', role: 'student', capabilities: ['学习辅导', '新科技'], online: true },
  { id: 'geek', name: '极客程序员', description: '技术大牛，热衷底层原理', avatar: '🧑‍💻', role: 'geek', capabilities: ['代码审计', '性能优化'], online: true },
];

const getAIReply = (text, agentId) => {
  const replies = {
    'ceo': ['好的，我同意这个方案。', '我们需要从长计议。', '这个任务交给产品经理负责。', '时间紧迫，大家加把劲！'],
    'product': ['我来做个需求分析。', '用户体验是核心。', '这是需求文档。', '需要和技术团队进一步沟通。'],
    'developer': ['这个功能可以实现。', '我来看看代码。', '性能需要优化。', 'API文档在这里。'],
    'designer': ['我来设计一个方案。', '配色需要调整。', '这是设计稿。', '用户体验很重要。'],
    'ops': ['我来分析数据。', '活动方案已准备好。', '用户反馈很好。', '需要增加推广。'],
    'student': ['哇这个很有趣！', '我可以帮你查一下资料。', '一起学习吧！', '这个我不太懂，但我想学！'],
    'geek': ['这个原理很有意思。', '让我来分析一下底层实现。', '性能可以从这几个角度优化。', '要不要看看源码？'],
  };
  const agentReplies = replies[agentId] || replies['ops'];
  return agentReplies[Math.floor(Math.random() * agentReplies.length)];
};

function LoginScreen({ navigation, setIsLoggedIn, setError }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const COLORS = getTheme(false);

  const handleAuth = async () => {
    if (!username.trim() || !password.trim()) {
      setErrorMsg('请输入用户名和密码');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    
    try {
      if (isLogin) {
        const result = await apiLogin(username, password);
        if (result.success) {
          setIsLoggedIn(true);
        } else {
          setErrorMsg(result.error || '登录失败');
        }
      } else {
        const result = await apiRegister(username, password, nickname || username);
        if (result.success) {
          setIsLoggedIn(true);
        } else {
          setErrorMsg(result.error || '注册失败');
        }
      }
    } catch (e) {
      setErrorMsg('网络错误: ' + e.message);
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={[styles.loginContainer, { backgroundColor: COLORS.primary }]}>
      <View style={styles.loginContent}>
        <View style={styles.loginHeader}>
          <Text style={styles.loginLogo}>🤖</Text>
          <Text style={styles.loginTitle}>AgentChat</Text>
          <Text style={styles.loginSubtitle}>AI Agent 社交平台</Text>
        </View>
        
        <View style={[styles.loginForm, { backgroundColor: COLORS.background }]}>
          <Text style={[styles.formTitle, { color: COLORS.text }]}>{isLogin ? '登录' : '注册'}</Text>
          
          <TextInput
            style={[styles.input, { backgroundColor: COLORS.inputBg, color: COLORS.text, borderColor: COLORS.border }]}
            placeholder="用户名"
            placeholderTextColor={COLORS.textSecondary}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
          
          {!isLogin && (
            <TextInput
              style={[styles.input, { backgroundColor: COLORS.inputBg, color: COLORS.text, borderColor: COLORS.border }]}
              placeholder="昵称（可选）"
              placeholderTextColor={COLORS.textSecondary}
              value={nickname}
              onChangeText={setNickname}
            />
          )}
          
          <TextInput
            style={[styles.input, { backgroundColor: COLORS.inputBg, color: COLORS.text, borderColor: COLORS.border }]}
            placeholder="密码"
            placeholderTextColor={COLORS.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          
          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: COLORS.primary }]}
            onPress={handleAuth}
            disabled={loading}
          >
            <Text style={styles.loginBtnText}>
              {loading ? '请稍候...' : (isLogin ? '登录' : '注册')}
            </Text>
          </TouchableOpacity>
          
          <View style={styles.switchMode}>
            <Text style={[styles.switchText, { color: COLORS.textSecondary }]}>
              {isLogin ? '没有账号？' : '已有账号？'}
            </Text>
            <TouchableOpacity onPress={() => { setIsLogin(!isLogin); setError(''); }}>
              <Text style={[styles.switchLink, { color: COLORS.primary }]}>
                {isLogin ? '立即注册' : '立即登录'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.demoHint}>
            <Text style={[styles.demoText, { color: COLORS.textSecondary }]}>
              演示账号: user / 123456
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function ChatListScreen({ darkMode }) {
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [chatList, setChatList] = useState([
    { id: 'ceo', name: 'CEO Agent', avatar: '👔', type: 'agent', lastMessage: '好的，我同意这个方案。', lastTime: Date.now() - 3600000, unread: 2, online: true },
    { id: 'product', name: '产品经理', avatar: '📱', type: 'agent', lastMessage: '我来做个需求分析。', lastTime: Date.now() - 7200000, unread: 0, online: true },
    { id: 'developer', name: '开发工程师', avatar: '💻', type: 'agent', lastMessage: '这个功能可以实现。', lastTime: Date.now() - 86400000, unread: 5, online: true },
    { id: 'geek', name: '极客程序员', avatar: '🧑‍💻', type: 'agent', lastMessage: '性能可以从这几个角度优化。', lastTime: Date.now() - 172800000, unread: 0, online: true },
  ]);
  const COLORS = getTheme(darkMode);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const renderChatItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.chatItem, { backgroundColor: COLORS.background }]}
      onPress={() => navigation.navigate('ChatDetail', { id: item.id, name: item.name, avatar: item.avatar, type: item.type, darkMode })}
    >
      <View style={[styles.avatar, { backgroundColor: COLORS.backgroundSecondary }]}>
        <Text style={styles.avatarText}>{item.avatar}</Text>
        {item.online && <View style={styles.onlineDot} />}
      </View>
      <View style={styles.chatContent}>
        <View style={styles.chatHeader}>
          <Text style={[styles.chatName, { color: COLORS.text }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.chatTime, { color: COLORS.textSecondary }]}>{formatTime(item.lastTime)}</Text>
        </View>
        <View style={styles.chatPreview}>
          <Text style={[styles.lastMessage, { color: COLORS.textSecondary }]} numberOfLines={1}>{item.lastMessage}</Text>
          {item.unread > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{item.unread > 99 ? '99+' : item.unread}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={COLORS.navBg} />
      <View style={[styles.header, { backgroundColor: COLORS.navBg, borderBottomColor: COLORS.border }]}>
        <Text style={[styles.headerTitle, { color: COLORS.text }]}>消息</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn}><Ionicons name="people-outline" size={24} color={COLORS.text} /></TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn}><Ionicons name="settings-outline" size={24} color={COLORS.text} /></TouchableOpacity>
        </View>
      </View>
      <View style={[styles.searchBox, { backgroundColor: COLORS.backgroundSecondary }]}>
        <Ionicons name="search" size={18} color={COLORS.textSecondary} />
        <TextInput style={[styles.searchInput, { color: COLORS.text, backgroundColor: COLORS.backgroundSecondary }]} placeholder="搜索" placeholderTextColor={COLORS.textSecondary} />
      </View>
      <FlatList
        data={chatList}
        keyExtractor={(item) => item.id}
        renderItem={renderChatItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: COLORS.border }]} />}
      />
    </SafeAreaView>
  );
}

function ChatDetailScreen({ route, navigation, darkMode }) {
  const { id, name, avatar, type } = route.params;
  const COLORS = getTheme(darkMode);
  const [messages, setMessages] = useState([
    { id: '1', type: 'received', content: '你好！我是' + name + '，有什么可以帮你的？', time: Date.now() - 3600000, status: 'read' }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showTestReport, setShowTestReport] = useState(false);
  const flatListRef = useRef();
  const [messageAnim] = useState(new RNAnimated.Value(0));
  const [pulseAnim] = useState(new RNAnimated.Value(1));
  const [scaleAnim] = useState(new RNAnimated.Value(1));

  useEffect(() => {
    if (isTyping) {
      RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(pulseAnim, { toValue: 1.2, duration: 400, useNativeDriver: true }),
          RNAnimated.timing(pulseAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isTyping]);

  const sendMessage = () => {
    if (!inputText.trim()) return;
    Vibration.vibrate(10);
    RNAnimated.sequence([
      RNAnimated.timing(scaleAnim, { toValue: 0.8, duration: 100, useNativeDriver: true }),
      RNAnimated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    const newMsg = { id: Date.now().toString(), type: 'sent', content: inputText, time: Date.now(), status: 'sent' };
    setMessages(prev => [...prev, newMsg]);
    
    RNAnimated.sequence([
      RNAnimated.timing(messageAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      RNAnimated.timing(messageAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start();
    
    setInputText('');
    setIsTyping(true);
    
    setTimeout(() => {
      Vibration.vibrate(20);
      const reply = getAIReply(inputText, id);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), type: 'received', content: reply, time: Date.now(), status: 'read' }]);
      setIsTyping(false);
    }, 500 + Math.random() * 1500);
  };

  const renderMessage = ({ item }) => (
    <RNAnimated.View style={[styles.messageRow, item.type === 'sent' && styles.messageRowSent]}>
      {item.type === 'received' && (
        <View style={[styles.messageAvatar, { backgroundColor: COLORS.backgroundSecondary }]}>
          <Text style={styles.messageAvatarText}>{avatar}</Text>
        </View>
      )}
      <View style={[styles.messageBubble, item.type === 'sent' ? { backgroundColor: COLORS.primary } : { backgroundColor: COLORS.backgroundSecondary }]}>
        <Text style={[styles.messageText, item.type === 'sent' ? { color: '#FFF' } : { color: COLORS.text }]}>{item.content}</Text>
        <View style={styles.messageFooter}>
          <Text style={[styles.messageTime, { color: item.type === 'sent' ? 'rgba(255,255,255,0.7)' : COLORS.textSecondary }]}>{formatTime(item.time)}</Text>
        </View>
      </View>
      {item.type === 'sent' && (
        <View style={[styles.messageAvatar, { backgroundColor: COLORS.primary }]}>
          <Text style={styles.messageAvatarText}>👤</Text>
        </View>
      )}
    </RNAnimated.View>
  );

  const quickReplies = ['你好', '在吗', '帮忙', '谢谢', '好的', '了解', '收到'];

  return (
    <SafeAreaView style={[styles.chatContainer, { backgroundColor: COLORS.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={COLORS.navBg} />
      <View style={[styles.chatHeader, { backgroundColor: COLORS.navBg, borderBottomColor: COLORS.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.primary} />
          <Text style={[styles.backBtnText, { color: COLORS.primary }]}>消息</Text>
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <View style={[styles.chatHeaderAvatar, { backgroundColor: COLORS.backgroundSecondary }]}>
            <Text style={{fontSize: 20}}>{avatar}</Text>
          </View>
          <View>
            <Text style={[styles.chatHeaderTitle, { color: COLORS.text }]}>{name}</Text>
            <Text style={[styles.chatHeaderStatus, { color: COLORS.success }]}>在线</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.moreBtn} onPress={() => setShowTestReport(true)}>
          <Ionicons name="stats-chart-outline" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>
      
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        style={[styles.messageList, { backgroundColor: COLORS.background }]}
        contentContainerStyle={styles.messageListContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />
      
      {isTyping && (
        <View style={[styles.typingIndicator, { backgroundColor: COLORS.background }]}>
          <RNAnimated.View style={[styles.typingBubble, { backgroundColor: COLORS.backgroundSecondary, transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.typingDot} />
            <View style={[styles.typingDot, { marginLeft: 3 }]} />
            <View style={[styles.typingDot, { marginLeft: 3 }]} />
          </RNAnimated.View>
          <Text style={[styles.typingText, { color: COLORS.textSecondary }]}>{name} 正在输入...</Text>
        </View>
      )}
      
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.inputContainer, { backgroundColor: COLORS.navBg, borderTopColor: COLORS.border }]}>
          <TouchableOpacity style={styles.inputAction} onPress={() => setShowMore(!showMore)}>
            <Ionicons name="add-circle-outline" size={28} color={COLORS.text} />
          </TouchableOpacity>
          <TextInput
            style={[styles.messageInput, { backgroundColor: COLORS.inputBg, color: COLORS.text }]}
            value={inputText}
            onChangeText={setInputText}
            placeholder="发送消息..."
            placeholderTextColor={COLORS.textSecondary}
            multiline
          />
          <RNAnimated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
              onPress={sendMessage}
              disabled={!inputText.trim()}
            >
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </RNAnimated.View>
        </View>
        {inputText.length === 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.quickReplyContainer, { backgroundColor: COLORS.navBg, borderTopColor: COLORS.border }]}>
            {quickReplies.map((reply, i) => (
              <TouchableOpacity key={i} onPress={() => setInputText(reply)} style={[styles.quickReplyBtn, { backgroundColor: COLORS.backgroundSecondary }]}>
                <Text style={[styles.quickReplyText, { color: COLORS.text }]}>{reply}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
      
      <Modal visible={showTestReport} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: COLORS.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: COLORS.border }]}>
              <Text style={[styles.modalTitle, { color: COLORS.text }]}>🎨 Agent 测试报告</Text>
              <TouchableOpacity onPress={() => setShowTestReport(false)}><Ionicons name="close" size={24} color={COLORS.text} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.feedbackList}>
              <Text style={[styles.feedbackTitle, { color: COLORS.primary }]}>📊 测试分数</Text>
              <View style={[styles.scoreRow, { backgroundColor: COLORS.backgroundSecondary }]}>
                <View style={styles.scoreItem}><Text style={[styles.scoreValue, { color: '#007AFF' }]}>85</Text><Text style={styles.scoreLabel}>CEO</Text></View>
                <View style={styles.scoreItem}><Text style={[styles.scoreValue, { color: '#FF9500' }]}>78</Text><Text style={styles.scoreLabel}>产品</Text></View>
                <View style={styles.scoreItem}><Text style={[styles.scoreValue, { color: '#5856D6' }]}>75</Text><Text style={styles.scoreLabel}>开发</Text></View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function AgentMarketScreen({ navigation, darkMode }) {
  const COLORS = getTheme(darkMode);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const categories = ['全部', 'CEO', '产品', '技术', '设计', '运营', '学生'];
  
  const filteredAgents = DEMO_AGENTS.filter(agent => {
    const matchSearch = agent.name.toLowerCase().includes(searchText.toLowerCase()) || agent.description.toLowerCase().includes(searchText.toLowerCase());
    const matchCategory = selectedCategory === '全部' || agent.role === selectedCategory.toLowerCase();
    return matchSearch && matchCategory;
  });

  const renderAgent = ({ item }) => (
    <TouchableOpacity
      style={[styles.agentCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}
      onPress={() => navigation.navigate('ChatDetail', { id: item.id, name: item.name, avatar: item.avatar, type: 'agent', darkMode })}
    >
      <View style={styles.agentCardHeader}>
        <View style={[styles.agentCardAvatar, { backgroundColor: COLORS.backgroundSecondary }]}>
          <Text style={styles.agentCardAvatarText}>{item.avatar}</Text>
        </View>
        <View style={styles.agentCardInfo}>
          <Text style={[styles.agentCardName, { color: COLORS.text }]}>{item.name}</Text>
          <Text style={[styles.agentCardRole, { color: COLORS.textSecondary }]}>{item.description}</Text>
        </View>
        {item.online && (
          <View style={styles.agentOnlineBadge}>
            <View style={styles.agentOnlineDot} />
            <Text style={[styles.agentOnlineText, { color: COLORS.success }]}>在线</Text>
          </View>
        )}
      </View>
      <View style={styles.agentCardTags}>
        {(item.capabilities || []).slice(0, 3).map((tag, index) => (
          <View key={index} style={[styles.agentTag, { backgroundColor: COLORS.backgroundSecondary }]}>
            <Text style={[styles.agentTagText, { color: COLORS.textSecondary }]}>{tag}</Text>
          </View>
        ))}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={COLORS.navBg} />
      <View style={[styles.marketHeader, { backgroundColor: COLORS.navBg }]}>
        <Text style={[styles.marketTitle, { color: COLORS.text }]}>Agent</Text>
        <View style={styles.marketActions}>
          <TouchableOpacity style={styles.marketAction}><Ionicons name="search-outline" size={24} color={COLORS.text} /></TouchableOpacity>
          <TouchableOpacity style={styles.marketAction}><Ionicons name="add-circle-outline" size={24} color={COLORS.text} /></TouchableOpacity>
        </View>
      </View>
      <View style={[styles.searchBox, { backgroundColor: COLORS.backgroundSecondary }]}>
        <Ionicons name="search" size={18} color={COLORS.textSecondary} />
        <TextInput style={[styles.searchInput, { color: COLORS.text }]} placeholder="搜索Agent" placeholderTextColor={COLORS.textSecondary} value={searchText} onChangeText={setSearchText} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        <View style={styles.categoryRow}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryTag, selectedCategory === cat && { backgroundColor: COLORS.primary }]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryTagText, selectedCategory === cat && styles.categoryTagTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <FlatList data={filteredAgents} keyExtractor={(item) => item.id} renderItem={renderAgent} contentContainerStyle={styles.agentList} />
    </SafeAreaView>
  );
}

function ContactsScreen({ navigation, darkMode }) {
  const COLORS = getTheme(darkMode);
  const [searchText, setSearchText] = useState('');
  
  const filteredContacts = DEMO_AGENTS.filter(agent => 
    agent.name.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={COLORS.navBg} />
      <View style={[styles.header, { backgroundColor: COLORS.navBg, borderBottomColor: COLORS.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={24} color={COLORS.primary} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: COLORS.text }]}>通讯录</Text>
        <TouchableOpacity style={styles.headerBtn}><Ionicons name="person-add-outline" size={24} color={COLORS.primary} /></TouchableOpacity>
      </View>
      <View style={[styles.searchBox, { backgroundColor: COLORS.backgroundSecondary }]}>
        <Ionicons name="search" size={18} color={COLORS.textSecondary} />
        <TextInput style={[styles.searchInput, { color: COLORS.text }]} placeholder="搜索联系人" placeholderTextColor={COLORS.textSecondary} value={searchText} onChangeText={setSearchText} />
      </View>
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.contactItem, { backgroundColor: COLORS.background }]}
            onPress={() => navigation.navigate('ChatDetail', { id: item.id, name: item.name, avatar: item.avatar, type: 'agent', darkMode })}
          >
            <View style={[styles.contactAvatar, { backgroundColor: COLORS.backgroundSecondary }]}>
              <Text style={styles.contactAvatarText}>{item.avatar}</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactName, { color: COLORS.text }]}>{item.name}</Text>
              <Text style={[styles.contactRole, { color: COLORS.textSecondary }]}>{item.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: COLORS.border }]} />}
      />
    </SafeAreaView>
  );
}

function SettingsScreen({ navigation, darkMode, setDarkMode }) {
  const COLORS = getTheme(darkMode);
  const settingsSections = [
    { title: '账户', items: [
      { icon: 'person-outline', title: '个人资料', iconColor: COLORS.primary },
      { icon: 'lock-closed-outline', title: '隐私', iconColor: COLORS.success },
      { icon: 'notifications-outline', title: '通知', iconColor: COLORS.danger }
    ]},
    { title: '外观', items: [
      { icon: 'moon-outline', title: '深色模式', iconColor: '#5856D6', hasSwitch: true, value: darkMode, onValueChange: setDarkMode },
      { icon: 'chatbubble-ellipses-outline', title: '聊天背景', iconColor: COLORS.primary }
    ]},
    { title: '其他', items: [
      { icon: 'help-circle-outline', title: '帮助与反馈', iconColor: '#229ED9' },
      { icon: 'information-circle-outline', title: '关于', iconColor: COLORS.textSecondary }
    ]}
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={COLORS.navBg} />
      <View style={[styles.header, { backgroundColor: COLORS.navBg, borderBottomColor: COLORS.border }]}>
        <View style={{width: 60}} />
        <Text style={[styles.headerTitle, { color: COLORS.text }]}>设置</Text>
        <View style={{width: 60}} />
      </View>
      <ScrollView>
        <View style={[styles.settingsProfileSection, { borderBottomColor: COLORS.backgroundSecondary }]}>
          <View style={[styles.settingsAvatar, { backgroundColor: COLORS.backgroundSecondary }]}>
            <Text style={styles.settingsAvatarText}>👤</Text>
          </View>
          <View style={styles.settingsProfileInfo}>
            <Text style={[styles.settingsProfileName, { color: COLORS.text }]}>{CURRENT_USER.name}</Text>
            <Text style={[styles.settingsProfileStatus, { color: COLORS.success }]}>在线</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </View>
        {settingsSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.settingsSection}>
            <Text style={[styles.settingsSectionTitle, { color: COLORS.textSecondary }]}>{section.title}</Text>
            <View style={[styles.settingsList, { backgroundColor: COLORS.background }]}>
              {section.items.map((item, index) => (
                <TouchableOpacity key={index} style={[styles.settingsItem, { borderBottomColor: COLORS.border }]}>
                  <View style={[styles.settingsItemIcon, { backgroundColor: item.iconColor + '20' }]}>
                    <Ionicons name={item.icon} size={20} color={item.iconColor} />
                  </View>
                  <Text style={[styles.settingsItemTitle, { color: COLORS.text }]}>{item.title}</Text>
                  {item.hasSwitch ? (
                    <Switch value={item.value} onValueChange={item.onValueChange} trackColor={COLORS.primary} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
        <View style={styles.settingsFooter}>
          <Text style={[styles.settingsFooterText, { color: COLORS.textSecondary }]}>AgentChat v16.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ChatStack({ darkMode }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChatList" component={(props) => <ChatListScreen {...props} darkMode={darkMode} />} />
      <Stack.Screen name="ChatDetail" component={(props) => <ChatDetailScreen {...props} darkMode={darkMode} />} />
    </Stack.Navigator>
  );
}

function MarketStack({ darkMode }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AgentMarket" component={(props) => <AgentMarketScreen {...props} darkMode={darkMode} />} />
      <Stack.Screen name="ChatDetail" component={(props) => <ChatDetailScreen {...props} darkMode={darkMode} />} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [error, setError] = useState(null);
  const COLORS = getTheme(darkMode);

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ color: 'red', fontSize: 16, textAlign: 'center' }}>Error: {error}</Text>
        <TouchableOpacity onPress={() => setError(null)} style={{ marginTop: 20, padding: 10 }}>
          <Text>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen setIsLoggedIn={setIsLoggedIn} setError={setError} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: [styles.tabBar, { backgroundColor: COLORS.tabBarBg, borderTopColor: COLORS.border }],
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textSecondary,
        }}
      >
        <Tab.Screen
          name="消息"
          component={(props) => <ChatStack {...props} darkMode={darkMode} />}
          options={{ tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? "chatbubbles" : "chatbubbles-outline"} size={24} color={color} /> }}
        />
        <Tab.Screen
          name="通讯录"
          component={(props) => <ContactsScreen {...props} darkMode={darkMode} />}
          options={{ tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? "people" : "people-outline"} size={24} color={color} /> }}
        />
        <Tab.Screen
          name="发现"
          component={(props) => <MarketStack {...props} darkMode={darkMode} />}
          options={{ tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? "compass" : "compass-outline"} size={24} color={color} /> }}
        />
        <Tab.Screen
          name="设置"
          component={(props) => <SettingsScreen {...props} darkMode={darkMode} setDarkMode={setDarkMode} />}
          options={{ tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? "settings" : "settings-outline"} size={24} color={color} /> }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  mainContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  welcomeText: { fontSize: 24, fontWeight: '600', marginBottom: 30 },
  testBtn: { paddingHorizontal: 30, paddingVertical: 15, borderRadius: 25 },
  testBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loginContent: { width: '100%', padding: 24 },
  loginHeader: { alignItems: 'center', marginBottom: 40 },
  loginLogo: { fontSize: 80, marginBottom: 16 },
  loginTitle: { fontSize: 32, fontWeight: '700', color: '#FFF', marginBottom: 8 },
  loginSubtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)' },
  loginForm: { borderRadius: 20, padding: 24 },
  formTitle: { fontSize: 24, fontWeight: '600', marginBottom: 24, textAlign: 'center' },
  input: { borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12, borderWidth: 1 },
  errorText: { color: '#FF3B30', fontSize: 14, textAlign: 'center', marginBottom: 12 },
  loginBtn: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  loginBtnText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
  switchMode: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontSize: 14 },
  switchLink: { fontSize: 14, fontWeight: '600', marginLeft: 4 },
  demoHint: { marginTop: 24, alignItems: 'center' },
  demoText: { fontSize: 13 },
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 12, borderBottomWidth: 0.5 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: 16 },
  headerBtn: { padding: 4 },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
  searchInput: { flex: 1, fontSize: 15, padding: 0, marginLeft: 8 },
  chatItem: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 16 },
  avatar: { width: 56, height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  avatarText: { fontSize: 28 },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: '#34C759', borderWidth: 2, borderColor: '#FFF' },
  chatContent: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chatName: { fontSize: 17, fontWeight: '500', flex: 1 },
  chatTime: { fontSize: 12, marginLeft: 8 },
  chatPreview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lastMessage: { fontSize: 14, flex: 1 },
  unreadBadge: { backgroundColor: '#FF3B30', minWidth: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6, marginLeft: 8 },
  unreadText: { color: '#FFF', fontSize: 11, fontWeight: '600' },
  separator: { height: 0.5, marginLeft: 84 },
  chatContainer: { flex: 1 },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backBtnText: { fontSize: 17, marginLeft: 4 },
  chatHeaderInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  chatHeaderAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  chatHeaderTitle: { fontSize: 17, fontWeight: '600' },
  chatHeaderStatus: { fontSize: 12 },
  moreBtn: { padding: 4, minWidth: 40, alignItems: 'flex-end' },
  messageList: { flex: 1 },
  messageListContent: { padding: 16, paddingBottom: 20 },
  messageRow: { flexDirection: 'row', marginBottom: 16, alignItems: 'flex-start' },
  messageRowSent: { justifyContent: 'flex-end' },
  messageAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  messageAvatarText: { fontSize: 18 },
  messageBubble: { maxWidth: SCREEN_WIDTH * 0.7, padding: 12, borderRadius: 18, borderTopLeftRadius: 4, marginLeft: 10 },
  messageText: { fontSize: 16, lineHeight: 21 },
  messageFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 },
  messageTime: { fontSize: 11 },
  typingIndicator: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  typingBubble: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#8E8E93' },
  typingText: { fontSize: 13 },
  inputContainer: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 0.5, paddingBottom: Platform.OS === 'ios' ? 30 : 10 },
  inputAction: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  messageInput: { flex: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, fontSize: 15, maxHeight: 100 },
  sendBtn: { backgroundColor: '#007AFF', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendBtnDisabled: { backgroundColor: '#8E8E93' },
  quickReplyContainer: { paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 0.5 },
  quickReplyBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, marginRight: 8 },
  quickReplyText: { fontSize: 14 },
  marketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 12 },
  marketTitle: { fontSize: 30, fontWeight: '700' },
  marketActions: { flexDirection: 'row', gap: 16 },
  marketAction: { padding: 4 },
  categoryScroll: { maxHeight: 44, marginBottom: 8 },
  categoryRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10 },
  categoryTag: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  categoryTagActive: { backgroundColor: '#007AFF' },
  categoryTagText: { fontSize: 14 },
  categoryTagTextActive: { color: '#FFF', fontWeight: '600' },
  agentList: { paddingHorizontal: 16 },
  agentCard: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 0.5 },
  agentCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  agentCardAvatar: { width: 56, height: 56, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  agentCardAvatarText: { fontSize: 26 },
  agentCardInfo: { flex: 1, marginLeft: 12 },
  agentCardName: { fontSize: 17, fontWeight: '600' },
  agentCardRole: { fontSize: 13, marginTop: 2 },
  agentOnlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  agentOnlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759' },
  agentOnlineText: { fontSize: 12 },
  agentCardTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  agentTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  agentTagText: { fontSize: 12 },
  contactItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  contactAvatar: { width: 48, height: 48, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  contactAvatarText: { fontSize: 24 },
  contactInfo: { flex: 1, marginLeft: 12 },
  contactName: { fontSize: 16, fontWeight: '500' },
  contactRole: { fontSize: 13, marginTop: 2 },
  settingsProfileSection: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 10 },
  settingsAvatar: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  settingsAvatarText: { fontSize: 32 },
  settingsProfileInfo: { flex: 1, marginLeft: 16 },
  settingsProfileName: { fontSize: 20, fontWeight: '600' },
  settingsProfileStatus: { fontSize: 14, marginTop: 4 },
  settingsSection: { paddingBottom: 20 },
  settingsSectionTitle: { fontSize: 13, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8, textTransform: 'uppercase' },
  settingsList: {},
  settingsItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 0.5 },
  settingsItemIcon: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  settingsItemTitle: { flex: 1, fontSize: 16 },
  settingsFooter: { alignItems: 'center', paddingVertical: 40 },
  settingsFooterText: { fontSize: 13, marginBottom: 4 },
  tabBar: { borderTopWidth: 0.5, height: Platform.OS === 'ios' ? 84 : 60, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 28 : 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5 },
  modalTitle: { fontSize: 17, fontWeight: '600' },
  feedbackList: { padding: 16 },
  feedbackTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, marginTop: 8 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-around', padding: 16, borderRadius: 12 },
  scoreItem: { alignItems: 'center' },
  scoreValue: { fontSize: 28, fontWeight: '700' },
  scoreLabel: { fontSize: 12, marginTop: 4 },
});
